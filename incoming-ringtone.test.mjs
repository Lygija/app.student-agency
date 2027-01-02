import test from 'node:test';
import assert from 'node:assert/strict';
import {createIncomingRinger} from './apps/mobile/src/services/incoming-ringtone.ts';
function fixture(){
 let tones=0,stops=0,timer=null;
 const ctx={state:'suspended',currentTime:0,destination:{},resume:async()=>{ctx.state='running'},createOscillator(){return {type:'',frequency:{value:0},connect(){},disconnect(){},start(){tones++},stop(){stops++}}},createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},value:0},connect(){},disconnect(){}}}};
 const r=createIncomingRinger(()=>ctx,(fn)=>{timer=fn;return 1},()=>{timer=null});
 return {r,ctx,get tones(){return tones},get timer(){return timer},get stops(){return stops}};
}
test('rings only after intentional unlock and stops on accept/decline',async()=>{
 const x=fixture();x.r.setIncoming('a');assert.equal(x.tones,0);await x.r.unlock();assert(x.tones>0);assert(x.timer);x.r.silence('a');assert.equal(x.timer,null);const count=x.tones;x.r.setIncoming('a');assert.equal(x.tones,count);x.r.setIncoming(null);x.r.setIncoming('b');assert(x.tones>count);x.r.setIncoming(null);assert.equal(x.timer,null);
});
test('no incoming means no sound; unsupported browser is harmless',async()=>{const x=fixture();await x.r.unlock();assert.equal(x.tones,0);const r=createIncomingRinger(()=>null);r.setIncoming('a');assert.equal(await r.unlock(),false);r.setIncoming(null)});
test('ring preference visibly toggles and background gesture cannot re-enable it',async()=>{
 const x=fixture();assert.equal(x.r.isEnabled(),false);await x.r.unlock();assert.equal(x.r.isEnabled(),true);x.r.setIncoming('a');assert.ok(x.timer);x.r.disable();assert.equal(x.r.isEnabled(),false);assert.equal(x.timer,null);
 await x.r.unlock();assert.equal(x.r.isEnabled(),false);assert.equal(x.timer,null);
 await x.r.enable();assert.equal(x.r.isEnabled(),true);assert.ok(x.timer);x.r.setIncoming(null);
});
