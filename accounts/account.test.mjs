import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const base=process.env.TWODOGS_ACCOUNT_TEST_ORIGIN||'http://localhost:8979';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('account page and session endpoints are fail-closed',async()=>{
 const page=await fetch(base);assert.equal(page.status,200);assert.match(await page.text(),/Create my account/);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
 let r=await fetch(base+'/api/me');assert.deepEqual(await r.json(),{player:null});
 const post=(route,data,origin=base)=>fetch(base+'/api/'+route,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(data)});
 r=await post('register/start',{name:'Test'},'https://example.invalid');assert.equal(r.status,403);
 r=await post('register/start',{name:'  '});assert.equal(r.status,400);
 r=await post('register/finish',{});assert.equal(r.status,400);
 r=await post('login/start',{});assert.equal(r.status,200);assert.ok((await r.json()).options.challenge);
 const flow=r.headers.get('set-cookie');assert.match(flow,/HttpOnly; SameSite=Strict/);
 const finish=()=>fetch(base+'/api/login/finish',{method:'POST',headers:{origin:base,'content-type':'application/json',cookie:flow.split(';')[0]},body:'{}'});
 r=await finish();assert.equal(r.status,400);
 r=await finish();assert.match((await r.json()).error,/expired/);
});

test('Chrome creates a passkey account, reloads, signs out and signs back in', {timeout:40000}, async()=>{
 const profile=await mkdtemp(join(tmpdir(),'twodogs-accounts-chrome-'));
 const browser=spawn(process.env.CHROME_EXE||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws;
 try{
  let port;for(let i=0;i<100&&!port;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0];}catch{await wait(75);}}
  assert.ok(port,'Chrome debugger ready');
  const tab=(await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');
  ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const p=JSON.parse(e.data),job=pending.get(p.id);if(!job)return;pending.delete(p.id);p.error?job[1](Error(p.error.message)):job[0](p.result);};
  const cdp=(method,params={})=>new Promise((res,rej)=>{const key=++id;pending.set(key,[res,rej]);ws.send(JSON.stringify({id:key,method,params}));});
  const run=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  const until=async expression=>{for(let i=0;i<130;i++){if(await run(expression))return;await wait(75);}throw Error('Browser timed out: '+await run("document.querySelector('#status')?.textContent"));};
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cdp('WebAuthn.enable');
  await cdp('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
  await cdp('Page.navigate',{url:base});
  await until("document.querySelector('#guest')?.hidden === false");
  await run("document.querySelector('#name').value='Browser Test'; document.querySelector('#create').requestSubmit()");
  await until("document.querySelector('#hello')?.textContent === 'Welcome, Browser Test.'");
  assert.equal(await run("document.documentElement.scrollWidth === window.innerWidth"),true);
  await cdp('Page.reload');await until("document.querySelector('#profile')?.hidden===false");
  await run("document.querySelector('#logout').click()");
  await until("document.querySelector('#guest')?.hidden===false");
  assert.equal(await run("fetch('/api/me').then(r=>r.json()).then(r=>r.player)"),null);
  await run("document.querySelector('#login').click()");
  await until("document.querySelector('#hello')?.textContent === 'Welcome, Browser Test.'");
  await run("fetch('/api/delete',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirm:'DELETE'})}).then(r=>{if(!r.ok)throw Error('Delete refused');return r.json();})");
  assert.equal(await run("fetch('/api/me').then(r=>r.json()).then(r=>r.player)"),null);
  await cdp('Page.reload');await until("document.querySelector('#guest')?.hidden===false");
  await run("document.querySelector('#login').click()");
  await until("document.querySelector('#status')?.textContent.includes('Could not sign in')");
 }finally{ws?.close();browser.kill();}
});
