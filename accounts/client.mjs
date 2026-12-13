import {browserSupportsWebAuthn,startRegistration,startAuthentication} from '@simplewebauthn/browser';
const by=id=>document.getElementById(id);
const status=s=>{by('status').textContent=s;};
function render(player){
  by('guest').hidden=!!player;by('profile').hidden=!player;
  by('hello').textContent=player?'Welcome, '+player.name+'.':'';
}
async function json(path,body){
  const get=body===undefined;
  const res=await fetch('/api/'+path,get?{cache:'no-store'}:{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  let data;try{data=await res.json();}catch{throw Error('Account service unavailable. Please try again.');}
  if(!res.ok)throw Error(data.error||'Account service unavailable. Please try again.');
  return data;
}
let busy=false;
async function task(callback){
  if(busy)return;busy=true; document.querySelectorAll('button').forEach(b=>b.disabled=true);
  status('Follow the prompt on your device…');
  try{await callback();}
  catch(e){status(e.name==='NotAllowedError'?'Passkey prompt canceled or unavailable. You can try again.':e.message);}
  finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
by('create').addEventListener('submit',event=>{event.preventDefault();task(async()=>{
  if(!browserSupportsWebAuthn())throw Error('This browser can’t use a passkey. Try a current version of Chrome, Safari or Edge.');
  const {options}=await json('register/start',{name:by('name').value});
  const response=await startRegistration({optionsJSON:options});
  const {player}=await json('register/finish',{response});render(player);status('Your account is ready.');
});});
by('login').addEventListener('click',()=>task(async()=>{
  if(!browserSupportsWebAuthn())throw Error('This browser can’t use a passkey. Try a current version of Chrome, Safari or Edge.');
  const {options}=await json('login/start',{});
  const response=await startAuthentication({optionsJSON:options});
  const {player}=await json('login/finish',{response});render(player);status('You’re signed in.');
}));
by('logout').addEventListener('click',()=>task(async()=>{await json('logout',{});render(null);status('You’re signed out.');}));
by('delete').addEventListener('click',()=>{const input=window.prompt('This permanently deletes your TwoDogs account. Type DELETE to confirm.');if(input!=='DELETE')return;task(async()=>{await json('delete',{confirm:input});render(null);status('Your account was deleted.');});});
json('me').then(({player})=>{render(player);status('');},()=>{status('Couldn’t reach the account service. Refresh to try again.');});
