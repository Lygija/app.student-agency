import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync('apps/mobile/scripts/call-sw.js','utf8');
test('valid incoming call displays one audible system notification; invalid payload ignored',async()=>{
 const handlers={},notices=[];const self={location:{origin:'https://lygija.github.io'},addEventListener:(k,fn)=>handlers[k]=fn,registration:{showNotification:async(...a)=>notices.push(a)},clients:{}};
 vm.runInNewContext(source,{self,URL});
 let work;const event=data=>({data:{json:()=>data},waitUntil:p=>work=p});handlers.push(event({type:'incoming-call',callId:'bad'}));assert.equal(notices.length,0);
 handlers.push(event({type:'incoming-call',callId:'11111111-2222-4333-8444-555555555555'}));await work;assert.equal(notices.length,1);assert.equal(notices[0][1].silent,false);assert.equal(notices[0][1].tag,'student-agency-call-11111111-2222-4333-8444-555555555555');
});
test('click opens only the application call route and never trusts a payload URL',async()=>{
 const handlers={},opened=[];const self={location:{origin:'https://lygija.github.io'},addEventListener:(k,fn)=>handlers[k]=fn,clients:{matchAll:async()=>[{url:'https://lygija.github.io/other-project/'}],openWindow:async url=>opened.push(url)}};
 vm.runInNewContext(source,{self,URL});let work;handlers.notificationclick({notification:{close(){},data:{type:'incoming-call',url:'https://evil.invalid'}},waitUntil:p=>work=p});await work;assert.deepEqual(opened,['https://lygija.github.io/app.student-agency/info/video-call/']);
});
