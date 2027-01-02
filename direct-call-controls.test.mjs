import test from 'node:test';
import assert from 'node:assert/strict';
import {CallClient} from './apps/mobile/src/services/consultation-call.mjs';
function track(kind,enabled=true) {
 const t=new EventTarget();
 Object.assign(t,{kind,enabled,readyState:'live',stop(){this.readyState='ended';this.dispatchEvent(new Event('ended'));}});
 return t;
}
function video(){
 const v=new EventTarget();
 Object.assign(v,{srcObject:null,muted:false,volume:1,paused:true,play:async function(){this.paused=false;this.dispatchEvent(new Event('play'));}});
 return v;
}
async function fixture(tracks){
 const states=[],localVideo=video(),remoteVideo=video();
 const peer={addTrack(){},addTransceiver(){},close(){}};
 const c=new CallClient({api:{dial:async()=>({id:'s',state:'ringing'}),call:async()=>({})},role:'guest',localVideo,remoteVideo,media:async()=>({getTracks:()=>tracks}),peer:()=>peer,onMediaState:s=>states.push(s)});
 await c.dial('pilot');
 return {c,states,remoteVideo,peer};
}
test('local mic and camera reflect tracks independently and reset after release',async()=>{
 const a=track('audio'),v=track('video');
 const {c,states}=await fixture([a,v]);
 assert.deepEqual(states.at(-1),{microphone:'on',camera:'on',speaker:'unavailable'});
 c.toggle('audio'); assert.equal(a.enabled,false); assert.equal(v.enabled,true); assert.equal(states.at(-1).microphone,'off');
 c.toggle('audio'); assert.equal(states.at(-1).microphone,'on');
 c.toggle('video'); assert.equal(states.at(-1).camera,'off');
 v.stop(); assert.equal(states.at(-1).camera,'unavailable');
 c.release(); assert.deepEqual(states.at(-1),{microphone:'unavailable',camera:'unavailable',speaker:'unavailable'});
});
test('listen only: unavailable local controls but speaker toggles actual remote playback',async()=>{
 const {c,states,remoteVideo,peer}=await fixture([]);
 assert.deepEqual(states.at(-1),{microphone:'unavailable',camera:'unavailable',speaker:'unavailable'});
 c.toggle('video'); assert.equal(states.at(-1).camera,'unavailable');
 const r=track('audio');peer.ontrack({streams:[{getTracks:()=>[r]}]}); await Promise.resolve();
 assert.equal(states.at(-1).speaker,'on');
 await c.toggleSpeaker(); assert.equal(remoteVideo.muted,true); assert.equal(states.at(-1).speaker,'off');
 await c.toggleSpeaker(); assert.equal(remoteVideo.muted,false); assert.equal(states.at(-1).speaker,'on');
 remoteVideo.volume=0;remoteVideo.dispatchEvent(new Event('volumechange'));assert.equal(states.at(-1).speaker,'off');
 await c.toggleSpeaker();assert.equal(remoteVideo.volume,1);assert.equal(states.at(-1).speaker,'on');
 r.stop();assert.equal(states.at(-1).speaker,'unavailable');
 c.release();assert.equal(states.at(-1).speaker,'unavailable');
});
test('autoplay rejection stays off until a successful explicit tap',async()=>{
 const {c,states,remoteVideo,peer}=await fixture([]);
 remoteVideo.play=async()=>{throw Error('autoplay');};
 peer.ontrack({streams:[{getTracks:()=>[track('audio')]}]});await Promise.resolve();
 assert.equal(states.at(-1).speaker,'off');
 await assert.rejects(c.toggleSpeaker());assert.equal(states.at(-1).speaker,'off');
 remoteVideo.play=async()=>{remoteVideo.paused=false;remoteVideo.dispatchEvent(new Event('play'));};
 await c.toggleSpeaker();assert.equal(states.at(-1).speaker,'on');c.release();
});
