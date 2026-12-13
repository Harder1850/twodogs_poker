import { generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse } from '@simplewebauthn/server';
import { Buffer } from 'node:buffer';

const CHALLENGE_AGE = 300, SESSION_AGE = 60 * 60 * 24 * 14;
const token = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
const hash = async s => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).toString('hex');
const timestamp = () => Math.floor(Date.now() / 1000);
const nameOf = name => typeof name === 'string' ? name.trim().normalize('NFC') : '';
const security = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const reply = (data,status=200,cookies=[]) => {
  const headers = new Headers({...security,'Content-Type':'application/json; charset=utf-8'});
  cookies.forEach(c=>headers.append('Set-Cookie',c));
  return new Response(JSON.stringify(data),{status,headers});
};
const cookie = (name,value,age,secure) => name+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':'');
const getCookie = (request,name) => request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);
const validToken = x => typeof x==='string' && /^[A-Za-z0-9_-]{43}$/.test(x);
const requestJSON = async request => {
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')) throw Error('type');
  const reader=request.body?.getReader(); if(!reader) throw Error('body');
  const chunks=[]; let size=0;
  while(true){const {value,done}=await reader.read(); if(done)break; size+=value.length;if(size>16384){await reader.cancel();throw Error('size');}chunks.push(value);}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

export default {async fetch(req,env) {
  const url=new URL(req.url), expected=new URL(env.ACCOUNT_ORIGIN);
  const secure=expected.protocol==='https:';
  if(url.origin!==expected.origin || (!secure && expected.hostname!=='localhost')) return reply({error:'Account service is not available here.'},404);
  if(!url.pathname.startsWith('/api/')){
    const response=await env.ASSETS.fetch(req);
    const headers=new Headers(response.headers); for(const [k,v] of Object.entries(security)) headers.set(k,v);
    return new Response(response.body,{status:response.status,headers});
  }

  const challengeName=secure?'__Host-td-flow':'td-flow', sessionName=secure?'__Host-td-seat':'td-seat';
  const db=env.DB, now=timestamp();
  const rpid=expected.hostname;
  const digest=async n=>{const v=getCookie(req,n);return validToken(v)?await hash(v):null;};
  const authenticated=async()=>{const h=await digest(sessionName);return h?db.prepare('SELECT players.id, players.name FROM sessions JOIN players ON players.id=sessions.player_id WHERE token_hash=? AND expires>?').bind(h,now).first():null;};
  const session=async id=>{const s=token();return [db.prepare('INSERT INTO sessions VALUES (?,?,?)').bind(await hash(s),id,now+SESSION_AGE),cookie(sessionName,s,SESSION_AGE,secure)];};
  if(req.method==='GET'&&url.pathname==='/api/me'){
    const user=await authenticated();return reply({player:user?{name:user.name}:null});
  }
  if(req.method!=='POST'||req.headers.get('origin')!==expected.origin)return reply({error:'Use the TwoDogs account page to continue.'},403);
  let body;try{body=await requestJSON(req);}catch{return reply({error:'Invalid request.'},400);}
  try{
    if(url.pathname==='/api/delete'){
      const h=await digest(sessionName);
      if(body?.confirm!=='DELETE' || !h)return reply({error:'Sign in and confirm deletion first.'},403);
      const me=await db.prepare('SELECT player_id FROM sessions WHERE token_hash=? AND expires>?').bind(h,now+SESSION_AGE-300).first();
      if(!me)return reply({error:'For your protection, sign out and sign in again before deleting.'},403);
      await db.prepare('DELETE FROM players WHERE id=?').bind(me.player_id).run();
      return reply({ok:true},200,[cookie(sessionName,'',0,secure)]);
    }
    if(url.pathname==='/api/logout'){
      const h=await digest(sessionName);
      if(h)await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(h).run();
      return reply({ok:true},200,[cookie(sessionName,'',0,secure)]);
    }
    const parts=/^\/api\/(register|login)\/(start|finish)$/.exec(url.pathname);
    if(!parts)return reply({error:'Not found.'},404);
    const [,kind,step]=parts;
    if(step==='start'){
      const client=req.headers.get('CF-Connecting-IP');
      if(secure && (!client || !env.ACCOUNT_LIMIT))return reply({error:'Accounts are temporarily unavailable.'},503);
      if(env.ACCOUNT_LIMIT && !(await env.ACCOUNT_LIMIT.limit({key:client||'local'})).success)return reply({error:'Too many attempts. Wait a minute and try again.'},429);
      if(await authenticated())return reply({error:'You’re already signed in.'},409);
      const f=token(); let name=null,id=null,options;
      if(kind==='register'){
        name=nameOf(body?.name);
        if(!name||[...name].length>24||/[\p{C}]/u.test(name))return reply({error:'Choose a display name from 1 to 24 characters.'},400);
        id=crypto.randomUUID();
        options=await generateRegistrationOptions({rpName:'TwoDogs Poker',rpID:rpid,userName:name,userDisplayName:name,userID:new TextEncoder().encode(id),timeout:60000,attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});
      }else options=await generateAuthenticationOptions({rpID:rpid,userVerification:'required',timeout:60000});
      await db.batch([
        db.prepare('DELETE FROM challenges WHERE expires<=?').bind(now),
        db.prepare('DELETE FROM sessions WHERE expires<=?').bind(now),
        db.prepare('INSERT INTO challenges VALUES (?,?,?,?,?,?)').bind(await hash(f),kind,options.challenge,id,name,now+CHALLENGE_AGE)
      ]);
      return reply({options},200,[cookie(challengeName,f,CHALLENGE_AGE,secure)]);
    }

    const digestId=await digest(challengeName);
    const flow=digestId?await db.prepare('DELETE FROM challenges WHERE token_hash=? AND kind=? AND expires>? RETURNING challenge,player_id,name').bind(digestId,kind,now).first():null;
    const clear=cookie(challengeName,'',0,secure);
    if(!flow)return reply({error:'This sign-in attempt expired. Try again.'},400,[clear]);
    let player;
    if(kind==='register'){
      let v;try{v=await verifyRegistrationResponse({response:body?.response,expectedChallenge:flow.challenge,expectedOrigin:expected.origin,expectedRPID:rpid,requireUserVerification:true});}catch{}
      if(!v?.verified||!v.registrationInfo)return reply({error:'Could not verify that passkey. Try again.'},400,[clear]);
      const c=v.registrationInfo.credential;
      const [statement,sessionCookie]=await session(flow.player_id);
      await db.batch([db.prepare('INSERT INTO players VALUES (?,?,?)').bind(flow.player_id,flow.name,now),db.prepare('INSERT INTO credentials VALUES (?,?,?,?,?)').bind(c.id,flow.player_id,Buffer.from(c.publicKey).toString('base64url'),c.counter,JSON.stringify(c.transports||[])),statement]);
      return reply({player:{name:flow.name}},201,[clear,sessionCookie]);
    }
    const id=body?.response?.id;
    if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,1500}$/.test(id))return reply({error:'Could not sign in with that passkey.'},400,[clear]);
    player=await db.prepare('SELECT credentials.*, players.name FROM credentials JOIN players ON players.id=credentials.player_id WHERE credentials.id=?').bind(id).first();
    if(!player||body.response.response?.userHandle!==Buffer.from(player.player_id).toString('base64url'))return reply({error:'Could not sign in with that passkey.'},400,[clear]);
    let v;try{v=await verifyAuthenticationResponse({response:body.response,expectedChallenge:flow.challenge,expectedOrigin:expected.origin,expectedRPID:rpid,requireUserVerification:true,credential:{id,publicKey:new Uint8Array(Buffer.from(player.public_key,'base64url')),counter:player.counter,transports:JSON.parse(player.transports)}});}catch{}
    if(!v?.verified)return reply({error:'Could not sign in with that passkey.'},400,[clear]);
    const next=v.authenticationInfo.newCounter;
    const result=await db.prepare('UPDATE credentials SET counter=? WHERE id=? AND counter=?').bind(next,id,player.counter).run();
    if(result.meta.changes!==1)return reply({error:'Another sign-in was just completed. Try again.'},409,[clear]);
    const [statement,sessionCookie]=await session(player.player_id); await statement.run();
    return reply({player:{name:player.name}},200,[clear,sessionCookie]);
  }catch{return reply({error:'Accounts are temporarily unavailable. You can still play as a guest.'},503);}
}};
