// Shared WebRTC controller. Media acquisition only on explicit dial/accept click.
export class CallClient {
 constructor({api,role,localVideo,remoteVideo,onState=()=>{},onError=()=>{},onMediaState=()=>{},onRemoteVideoState=()=>{},media=()=>navigator.mediaDevices.getUserMedia({video:true,audio:true}),peer=cfg=>new RTCPeerConnection(cfg),iceServers=[]}){Object.assign(this,{api,role,localVideo,remoteVideo,onState,onError,onMediaState,onRemoteVideoState,media,peer,iceServers});this.reset();}
 reset(){this.session=null;this.stream=null;this.pc=null;this.after=0;this.queued=[];this.remoteSet=false;this.offerStarted=false;this.connectedSent=false;this.busy=false;this.generation=(this.generation||0)+1;this.mediaCleanups=[];this.remoteCleanups=[];this.lastMediaState=null;this.lastRemoteVideoState=null;this.remoteCameraHint=null;this.frameSeen=false;this.frameRequest=null;this.frameEpoch=0;this.frameApiUnavailable=false;this.mediaChannel=null;this.lastCameraSent=null;}
 bind(session){if(this.session)throw Error('call_busy');this.session=session;this.onState(session.state);}
 async start(){if(this.pc)return;const generation=this.generation;const stream=await this.media();if(generation!==this.generation||!this.session){for(let t of stream.getTracks())t.stop();throw Error('call_cancelled');}this.stream=stream;this.localVideo.srcObject=stream;this.remoteVideo.muted=false;if(this.remoteVideo.volume===0)this.remoteVideo.volume=1;for(const event of ['play','playing','pause','volumechange','ended','emptied'])this.watch(this.remoteVideo,event,this.mediaCleanups);for(const t of stream.getTracks())this.watchTrack(t,this.mediaCleanups);this.notifyMediaState();this.notifyRemoteVideoState();for(const event of ['loadeddata','playing','timeupdate','resize'])this.watch(this.remoteVideo,event,this.mediaCleanups,()=>this.fallbackRemoteFrame());const p=this.pc=this.peer({iceServers:this.iceServers});p.ondatachannel=e=>{if(generation===this.generation)this.setupMediaChannel(e.channel);};if(this.role==='guest'&&typeof p.createDataChannel==='function'){try{this.setupMediaChannel(p.createDataChannel('media-state'));}catch{/* Data channel optional; do not interrupt media. */}}const tracks=stream.getTracks();for(let t of tracks)p.addTrack(t,stream);if(this.role==='guest')for(const kind of ['audio','video'])if(!tracks.some(t=>t.kind===kind))p.addTransceiver(kind,{direction:'recvonly'});p.ontrack=e=>{if(generation!==this.generation)return;if(e.streams[0]){const changed=this.remoteVideo.srcObject!==e.streams[0];if(changed){this.remoteVideo.srcObject=e.streams[0];this.invalidateRemoteFrame();}this.watchRemote(e.streams[0]);this.notifyMediaState();this.notifyRemoteVideoState();this.armRemoteFrame();this.remoteVideo.play().then(()=>{if(generation===this.generation)this.notifyMediaState();}).catch(()=>{if(generation===this.generation){this.notifyMediaState();this.onState('Нажмите «Звук» для включения аудио');}});}};p.onicecandidate=e=>{if(generation===this.generation&&e.candidate)this.send('signal',{type:'ice',data:e.candidate.toJSON()}).catch(this.onError)};p.onconnectionstatechange=()=>{if(generation===this.generation&&p.connectionState==='connected'&&!this.connectedSent){this.connectedSent=true;this.send('connected',{}).catch(this.onError);}};}
 send(action,data){if(!this.session)throw Error('no_call');return this.api.call(this.session.id,action,data,this.session.token);}
 async dial(slug){let s=await this.api.dial(slug);if(Array.isArray(s.iceServers))this.iceServers=s.iceServers;this.bind(s);try{await this.start();return s}catch(e){await this.hangup();throw e;}}
 async accept(s){this.bind(s);try{await this.start();await this.send('accept',{});}catch(e){this.release();throw e;}}
 async offer(){if(this.offerStarted)return;this.offerStarted=true;await this.start();await this.pc.setLocalDescription(await this.pc.createOffer());await this.send('signal',{type:'offer',data:{type:this.pc.localDescription.type,sdp:this.pc.localDescription.sdp}});}
 async drain(){if(!this.remoteSet)return;while(this.queued.length)await this.pc.addIceCandidate(this.queued.shift());}
 async message(m){if(m.type==='ice'){this.queued.push(m.data);if(this.pc)await this.drain();}else if(m.type==='offer'&&this.role==='owner'){await this.start();await this.pc.setRemoteDescription(m.data);this.remoteSet=true;await this.drain();await this.pc.setLocalDescription(await this.pc.createAnswer());await this.send('signal',{type:'answer',data:{type:this.pc.localDescription.type,sdp:this.pc.localDescription.sdp}});}else if(m.type==='answer'&&this.role==='guest'){await this.pc.setRemoteDescription(m.data);this.remoteSet=true;await this.drain();}}
 async step(){if(!this.session||this.busy)return;this.busy=true;const generation=this.generation;try{let state=await this.send('read');if(generation!==this.generation)return;this.onState(state.state);if(['ended','declined','missed','failed'].includes(state.state)){this.release();return;}if(['accepted','connected'].includes(state.state)){if(this.role==='guest')await this.offer();const msgs=await this.send('poll',{after:this.after});for(const m of msgs){if(generation!==this.generation)return;await this.message(m);this.after=Math.max(this.after,m.seq);}}}catch(e){this.onError(e);}finally{if(generation===this.generation)this.busy=false;}}
 // Controls are derived from real local track state and remote playback, never from optimistic UI flags.
 liveTracks(stream,kind){return (stream?.getTracks?.()||[]).filter(t=>t.kind===kind&&t.readyState!=='ended');}
 getMediaState(){
  const local=kind=>{const tracks=this.liveTracks(this.stream,kind);return !tracks.length?'unavailable':tracks.some(t=>t.enabled)?'on':'off';};
  const speaker=!this.liveTracks(this.remoteVideo.srcObject,'audio').length?'unavailable':(this.remoteVideo.muted||this.remoteVideo.volume===0||this.remoteVideo.paused)?'off':'on';
  return {microphone:local('audio'),camera:local('video'),speaker};
 }
 notifyMediaState(){const state=this.getMediaState();if(!this.lastMediaState||Object.keys(state).some(k=>state[k]!==this.lastMediaState[k])){this.lastMediaState=state;this.onMediaState(state);}this.sendCameraState(state.camera);}
 watch(target,event,cleanups,handler=()=>this.notifyMediaState()){if(!target?.addEventListener)return;target.addEventListener(event,handler);cleanups.push(()=>target.removeEventListener(event,handler));}
 watchTrack(track,cleanups){for(const event of ['ended','mute','unmute'])this.watch(track,event,cleanups);}
 watchRemote(stream){
  for(const cleanup of this.remoteCleanups)cleanup();this.remoteCleanups=[];
  const watchRemoteTrack=t=>{
   this.watchTrack(t,this.remoteCleanups);
   if(t.kind==='video')for(const event of ['ended','mute','unmute'])this.watch(t,event,this.remoteCleanups,()=>this.refreshRemoteVideo());
  };
  for(const t of stream.getTracks())watchRemoteTrack(t);
  this.watch(stream,'addtrack',this.remoteCleanups,e=>{if(e.track)watchRemoteTrack(e.track);this.notifyMediaState();this.refreshRemoteVideo();});
  this.watch(stream,'removetrack',this.remoteCleanups,()=>{this.notifyMediaState();this.refreshRemoteVideo();});
 }
 // Optional peer-to-peer camera state only; no new API calls or credentials.
 // Without a channel (older browser/peer), fall back to actual receive-track and frame events.
 setupMediaChannel(channel){
  if(channel?.label!=='media-state'||this.mediaChannel)return;
  this.mediaChannel=channel;const generation=this.generation;
  channel.onopen=()=>{if(generation===this.generation){this.lastCameraSent=null;this.sendCameraState(this.getMediaState().camera);}};
  channel.onmessage=e=>{if(generation!==this.generation)return;if(typeof e.data!=='string')return;const state=({'camera:on':'on','camera:off':'off','camera:unavailable':'unavailable'})[e.data];if(!['on','off','unavailable'].includes(state)||state===this.remoteCameraHint)return;this.remoteCameraHint=state;this.refreshRemoteVideo();};
  channel.onclose=()=>{if(generation===this.generation){this.mediaChannel=null;this.lastCameraSent=null;this.remoteCameraHint=null;this.refreshRemoteVideo();}};
  this.sendCameraState(this.getMediaState().camera);
 }
 sendCameraState(state){if(this.mediaChannel?.readyState!=='open'||this.lastCameraSent===state)return;try{this.mediaChannel.send('camera:'+state);this.lastCameraSent=state;}catch{/* Optional signal; media continues. */}}
 videoCanRender(){return this.remoteCameraHint!=='off'&&this.remoteCameraHint!=='unavailable'&&this.liveTracks(this.remoteVideo.srcObject,'video').some(t=>t.enabled!==false&&!t.muted);}
 getRemoteVideoState(){
  if(this.remoteCameraHint==='off')return 'off';
  if(this.remoteCameraHint==='unavailable')return 'unavailable';
  if(!this.remoteVideo.srcObject)return 'waiting';
  if(!this.videoCanRender())return 'unavailable';
  return this.frameSeen?'visible':'waiting';
 }
 notifyRemoteVideoState(){const state=this.getRemoteVideoState();if(state!==this.lastRemoteVideoState){this.lastRemoteVideoState=state;this.onRemoteVideoState(state);}}
 invalidateRemoteFrame(){this.frameSeen=false;this.frameEpoch++;if(this.frameRequest!==null){try{this.remoteVideo.cancelVideoFrameCallback?.(this.frameRequest);}catch{/* Optional API */}this.frameRequest=null;}}
 refreshRemoteVideo(){this.invalidateRemoteFrame();this.notifyRemoteVideoState();this.armRemoteFrame();}
 armRemoteFrame(){
  if(!this.videoCanRender()||this.frameSeen||this.frameRequest!==null||this.frameApiUnavailable||typeof this.remoteVideo.requestVideoFrameCallback!=='function')return;
  const generation=this.generation,epoch=this.frameEpoch;
  try{this.frameRequest=this.remoteVideo.requestVideoFrameCallback(()=>{if(generation!==this.generation||epoch!==this.frameEpoch)return;this.frameRequest=null;if(this.videoCanRender()){this.frameSeen=true;this.notifyRemoteVideoState();}});}catch{this.frameApiUnavailable=true;/* Older browser: media events below can confirm data. */}
 }
 fallbackRemoteFrame(){if(!this.frameApiUnavailable&&typeof this.remoteVideo.requestVideoFrameCallback==='function'){this.armRemoteFrame();return;}if(this.videoCanRender()&&this.remoteVideo.readyState>=2&&this.remoteVideo.videoWidth>0&&this.remoteVideo.videoHeight>0){this.frameSeen=true;this.notifyRemoteVideoState();}}

 toggle(kind){const tracks=this.liveTracks(this.stream,kind);const next=!tracks.some(t=>t.enabled);for(const t of tracks)t.enabled=next;this.notifyMediaState();}
 async toggleSpeaker(){
  const state=this.getMediaState().speaker;if(state==='unavailable')return;
  if(state==='on'){this.remoteVideo.muted=true;this.notifyMediaState();return;}
  const generation=this.generation;
  this.remoteVideo.muted=false;if(this.remoteVideo.volume===0)this.remoteVideo.volume=1;
  try{await this.remoteVideo.play();}catch(e){if(generation===this.generation){this.remoteVideo.muted=true;this.notifyMediaState();}throw e;}
  if(generation===this.generation)this.notifyMediaState();
 }
 async hangup(){try{if(this.session)await this.send('hangup',{});}finally{this.release();}}
 release(){this.invalidateRemoteFrame();if(this.mediaChannel){this.mediaChannel.onopen=null;this.mediaChannel.onmessage=null;this.mediaChannel.onclose=null;try{this.mediaChannel.close?.();}catch{/* optional */}}for(const cleanup of [...this.mediaCleanups,...this.remoteCleanups])cleanup();if(this.pc){this.pc.ondatachannel=null;this.pc.ontrack=null;this.pc.onicecandidate=null;this.pc.onconnectionstatechange=null;this.pc.close();}for(let t of this.stream?.getTracks()||[])t.stop();this.localVideo.srcObject=null;this.remoteVideo.srcObject=null;this.reset();this.notifyMediaState();this.notifyRemoteVideoState();}
}
