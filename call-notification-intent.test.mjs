import test from 'node:test';
import assert from 'node:assert/strict';
import {consumeNotificationAction} from './apps/mobile/src/services/call-notification-action.ts';
const id='11111111-2222-4333-8444-555555555555',other='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
function fakeIntent(value){
 const map=new Map(value?[['pending',value]]:[]);
 globalThis.indexedDB={open(){
  const req={};const db={objectStoreNames:{contains:()=>true},close(){},transaction(){const tx={objectStore(){return {get(key){const q={result:map.get(key)};setTimeout(()=>{q.onsuccess?.();tx.oncomplete?.()},0);return q},delete(key){map.delete(key);return {}}}}};return tx;}};
  setTimeout(()=>{req.result=db;req.onsuccess?.()},0);return req;
 }};
 return map;
}
test('notification action only matches its call, is atomically consumed once',async()=>{const map=fakeIntent({action:'accept',callId:id,expiresAt:Date.now()+10000});assert.equal(await consumeNotificationAction(other),null);assert.equal(map.size,1);assert.equal(await consumeNotificationAction(id),'accept');assert.equal(await consumeNotificationAction(id),null);assert.equal(map.size,0);});
test('expired action is removed and unknown action is not executed',async()=>{const map=fakeIntent({action:'decline',callId:id,expiresAt:Date.now()-1});assert.equal(await consumeNotificationAction(id),null);assert.equal(map.size,0);fakeIntent({action:'execute',callId:id,expiresAt:Date.now()+10000});assert.equal(await consumeNotificationAction(id),null);});
