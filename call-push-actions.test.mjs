import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync('apps/mobile/scripts/call-sw.js','utf8');
const id='11111111-2222-4333-8444-555555555555';
function fixture({access='fixture.jwt.token',expiry=Date.now()+60000,serverStatus=200}={}){
 const handlers={},notices=[],opened=[],requests=[];const intent=new Map();
 function indexedOpen(name){const req={};const auth=name==='student-agency-auth-session';const data=auth?new Map([['sa-closed-admin-session-v1',JSON.stringify({access,expiresAt:expiry})]]):intent;
  const db={objectStoreNames:{contains:()=>true},close(){},transaction(){const tx={objectStore(){return {get(key){const q={result:data.get(key)};setTimeout(()=>tx.oncomplete?.(),0);return q},put(value,key){data.set(key,value);setTimeout(()=>tx.oncomplete?.(),0);return {}},delete(key){data.delete(key);setTimeout(()=>tx.oncomplete?.(),0);return {}}}}};return tx;}};
  setTimeout(()=>{req.result=db;req.onsuccess?.()},0);return req;
 }
 const self={location:{origin:'https://lygija.github.io'},addEventListener:(k,fn)=>handlers[k]=fn,registration:{showNotification:async(...a)=>notices.push(a)},clients:{matchAll:async()=>[],openWindow:async url=>opened.push(url)}};
 const fetch=async(url,init)=>{requests.push({url,init});return {status:serverStatus,ok:serverStatus===200,json:async()=>({id,state:'declined'})}};
 vm.runInNewContext(source.replace('__SA_CALL_PUSH_PUBLISHABLE_KEY__','sb_publishable_fixture'),{self,URL,Date,JSON,indexedDB:{open:indexedOpen},fetch,AbortSignal,setTimeout,clearTimeout});
 async function click(action,data={type:'incoming-call',callId:id}){let work;handlers.notificationclick({action,notification:{close(){},data},waitUntil:p=>work=p});await work;}
 return {handlers,notices,opened,requests,intent,click};
}
test('push contains accept and decline actions and exact call id',async()=>{
 const x=fixture();let work;x.handlers.push({data:{json:()=>({type:'incoming-call',callId:id})},waitUntil:p=>work=p});await work;
 assert.deepEqual(Array.from(x.notices[0][1].actions.map(a=>a.action)),['accept','decline']);assert.equal(x.notices[0][1].data.callId,id);
});
test('accept out of notification stores only one short-lived call intent, opens app, never calls privileged media endpoint',async()=>{
 const x=fixture();await x.click('accept');assert.equal(x.requests.length,0);assert.equal(x.opened.length,1);const record=x.intent.get('pending');assert.equal(record.callId,id);assert.equal(record.action,'accept');assert(record.expiresAt>Date.now());assert(!JSON.stringify(record).includes('fixture.jwt.token'));
});
test('decline uses confirmed session only, exact call, does not open app on success',async()=>{
 const x=fixture();await x.click('decline');assert.equal(x.opened.length,0);assert.equal(x.requests.length,1);assert.equal(x.requests[0].url,'https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-direct-call');assert.equal(x.requests[0].init.headers.Authorization,'Bearer fixture.jwt.token');assert.equal(JSON.parse(x.requests[0].init.body).p_action,'decline');assert.equal(JSON.parse(x.requests[0].init.body).p_call_id,id);
});
test('expired session falls back to one-shot authenticated decline intent, and default click only opens',async()=>{
 const x=fixture({expiry:Date.now()-1});await x.click('decline');assert.equal(x.requests.length,0);assert.equal(x.opened.length,1);assert.equal(x.intent.get('pending').action,'decline');const y=fixture();await y.click('');assert.equal(y.intent.size,0);assert.equal(y.opened.length,1);
});
