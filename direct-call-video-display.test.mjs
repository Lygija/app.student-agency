import test from 'node:test';
import assert from 'node:assert/strict';
import {CallClient} from './apps/mobile/src/services/consultation-call.mjs';
function track(kind){
 const t=new EventTarget();
 Object.assign(t,{kind,enabled:true,muted:false,readyState:'live',stop(){this.readyState='ended';this.dispatchEvent(new Event('ended'));}});
 return t;
}
function video(){
 const v=new EventTarget(),frames=new Map();let seq=0;
 Object.assign(v,{srcObject:null,muted:false,volume:1,paused:true,videoWidth:0,videoHeight:0,readyState:0,play:async function(){this.paused=false;this.dispatchEvent(new Event('play'));},requestVideoFrameCallback:fn=>{frames.set(++seq,fn);return seq;},cancelVideoFrameCallback:id=>frames.delete(id),frame(){this.videoWidth=640;this.videoHeight=480;this.readyState=2;const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(0,{}));}});
 return v;
}
async function fixture(localTracks=[]){
 const states=[],localVideo=video(),remoteVideo=video(),sent=[];
 const channel={label:'media-state',readyState:'open',send:s=>sent.push(s),close(){}};
 const peer={addTrack(){},addTransceiver(){},createDataChannel(){return channel;},close(){}};
 const c=new CallClient({api:{dial:async()=>({id:'s',state:'ringing'}),call:async()=>({})},role:'guest',localVideo,remoteVideo,media:async()=>({getTracks:()=>localTracks}),peer:()=>peer,onRemoteVideoState:s=>states.push(s)});
 await c.dial('pilot');
 return {c,states,remoteVideo,peer,channel,sent};
}
test('remote avatar remains until real video frame, and returns after track ends',async()=>{
 const {c,states,remoteVideo,peer}=await fixture();
 assert.equal(states.at(-1),'waiting');
 const v=track('video');peer.ontrack({streams:[{getTracks:()=>[v]}]}); await Promise.resolve();
 assert.equal(states.at(-1),'waiting');
 remoteVideo.frame();assert.equal(states.at(-1),'visible');
 v.muted=true;v.dispatchEvent(new Event('mute'));assert.equal(states.at(-1),'unavailable');
 v.muted=false;v.dispatchEvent(new Event('unmute'));assert.equal(states.at(-1),'waiting');
 remoteVideo.frame();assert.equal(states.at(-1),'visible');
 v.stop();assert.equal(states.at(-1),'unavailable');
 c.release();assert.equal(states.at(-1),'waiting');
});
test('remote explicit camera state handles black-frame behavior when camera is switched off',async()=>{
 const local=track('video');
 const {c,states,remoteVideo,peer,channel,sent}=await fixture([local]);
 const remote=track('video');peer.ontrack({streams:[{getTracks:()=>[remote]}]});remoteVideo.frame();
 assert.equal(states.at(-1),'visible');
 assert(sent.includes('camera:on'));
 c.toggle('video');assert.equal(sent.at(-1),'camera:off');
 channel.onmessage({data:'camera:off'});assert.equal(states.at(-1),'off');
 remoteVideo.frame();assert.equal(states.at(-1),'off');
 channel.onmessage({data:'untrusted'});assert.equal(states.at(-1),'off');
 channel.onmessage({data:'camera:on'});assert.equal(states.at(-1),'waiting');
 remoteVideo.frame();assert.equal(states.at(-1),'visible');
 c.release();
});
test('audio-only connection keeps a neutral avatar and does not lose speaker playback',async()=>{
 const {c,states,remoteVideo,peer}=await fixture();
 peer.ontrack({streams:[{getTracks:()=>[track('audio')]}]});
 await Promise.resolve();
 assert.equal(states.at(-1),'unavailable');
 assert.equal(c.getMediaState().speaker,'on');
 assert.equal(remoteVideo.srcObject.getTracks()[0].kind,'audio');
 c.release();
});
test('older peer without data channel and browser without frame API still show video on loaded data',async()=>{
 const states=[],localVideo=video(),remoteVideo=video();
 delete remoteVideo.requestVideoFrameCallback;delete remoteVideo.cancelVideoFrameCallback;
 const peer={addTrack(){},addTransceiver(){},close(){}};
 const c=new CallClient({api:{dial:async()=>({id:'s',state:'ringing'}),call:async()=>({})},role:'guest',localVideo,remoteVideo,media:async()=>({getTracks:()=>[]}),peer:()=>peer,onRemoteVideoState:s=>states.push(s)});
 await c.dial('pilot');
 peer.ontrack({streams:[{getTracks:()=>[track('video')]}]});
 assert.equal(states.at(-1),'waiting');
 remoteVideo.videoWidth=640;remoteVideo.videoHeight=480;remoteVideo.readyState=2;remoteVideo.dispatchEvent(new Event('loadeddata'));
 assert.equal(states.at(-1),'visible');
 c.release();
});
test('receiving peer accepts optional camera state channel without changing call signaling',async()=>{
 const states=[],localVideo=video(),remoteVideo=video(),sent=[],calls=[];
 const peer={addTrack(){},close(){}};
 const local=track('video'),c=new CallClient({api:{call:async(_id,action)=>calls.push(action)},role:'owner',localVideo,remoteVideo,media:async()=>({getTracks:()=>[local]}),peer:()=>peer,onRemoteVideoState:s=>states.push(s)});
 await c.accept({id:'s',state:'ringing'});
 peer.ondatachannel({channel:{label:'unexpected',readyState:'open',send(){throw Error('not ours');}}});
 const channel={label:'media-state',readyState:'open',send:s=>sent.push(s),close(){}};
 peer.ondatachannel({channel});assert.deepEqual(sent,['camera:on']);assert.deepEqual(calls,['accept']);
 const remote=track('video');peer.ontrack({streams:[{getTracks:()=>[remote]}]});remoteVideo.frame();assert.equal(states.at(-1),'visible');
 channel.onmessage({data:'camera:off'});assert.equal(states.at(-1),'off');
 c.release();
});
