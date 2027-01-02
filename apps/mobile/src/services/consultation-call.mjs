// Shared WebRTC controller. Media acquisition only on explicit dial/accept click.
export class CallClient {
 constructor({api,role,localVideo,remoteVideo,onState=()=>{},onError=()=>{},onMediaState=()=>{},media=()=>navigator.mediaDevices.getUserMedia({video:true,audio:true}),peer=cfg=>new RTCPeerConnection(cfg),iceServers=[]}){Object.assign(this,{api,role,localVideo,remoteVideo,onState,onError,onMediaState,media,peer,iceServers});this.reset();}
 reset(){this.session=null;this.stream=null;this.pc=null;this.after=0;this.queued=[];this.remoteSet=false;this.offerStarted=false;this.connectedSent=false;this.busy=false;this.generation=(this.generation||0)+1;this.mediaCleanups=[];this.remoteCleanups=[];this.lastMediaState=null;}
 bind(session){if(this.session)throw Error('call_busy');this.session=session;this.onState(session.state);}
 async start(){if(this.pc)return;const generation=this.generation;const stream=await this.media();if(generation!==this.generation||!this.session){for(let t of stream.getTracks())t.stop();throw Error('call_cancelled');}this.stream=stream;this.localVideo.srcObject=stream;this.remoteVideo.muted=false;if(this.remoteVideo.volume===0)this.remoteVideo.volume=1;for(const event of ['play','playing','pause','volumechange','ended','emptied'])this.watch(this.remoteVideo,event,this.mediaCleanups);for(const t of stream.getTracks())this.watchTrack(t,this.mediaCleanups);this.notifyMediaState();const p=this.pc=this.peer({iceServers:this.iceServers});const tracks=stream.getTracks();for(let t of tracks)p.addTrack(t,stream);if(this.role==='guest')for(const kind of ['audio','video'])if(!tracks.some(t=>t.kind===kind))p.addTransceiver(kind,{direction:'recvonly'});p.ontrack=e=>{if(generation!==this.generation)return;if(e.streams[0]){this.remoteVideo.srcObject=e.streams[0];this.watchRemote(e.streams[0]);this.notifyMediaState();this.remoteVideo.play().then(()=>{if(generation===this.generation)this.notifyMediaState();}).catch(()=>{if(generation===this.generation){this.notifyMediaState();this.onState('Для звука коснитесь видео');}});}};p.onicecandidate=e=>{if(generation===this.generation&&e.candidate)this.send('signal',{type:'ice',data:e.candidate.toJSON()}).catch(this.onError)};p.onconnectionstatechange=()=>{if(generation===this.generation&&p.connectionState==='connected'&&!this.connectedSent){this.connectedSent=true;this.send('connected',{}).catch(this.onError);}};}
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
 notifyMediaState(){const state=this.getMediaState();if(!this.lastMediaState||Object.keys(state).some(k=>state[k]!==this.lastMediaState[k])){this.lastMediaState=state;this.onMediaState(state);}}
 watch(target,event,cleanups,handler=()=>this.notifyMediaState()){if(!target?.addEventListener)return;target.addEventListener(event,handler);cleanups.push(()=>target.removeEventListener(event,handler));}
 watchTrack(track,cleanups){for(const event of ['ended','mute','unmute'])this.watch(track,event,cleanups);}
 watchRemote(stream){
  for(const cleanup of this.remoteCleanups)cleanup();this.remoteCleanups=[];
  for(const t of stream.getTracks())this.watchTrack(t,this.remoteCleanups);
  this.watch(stream,'addtrack',this.remoteCleanups,e=>{if(e.track)this.watchTrack(e.track,this.remoteCleanups);this.notifyMediaState();});
  this.watch(stream,'removetrack',this.remoteCleanups);
 }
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
 release(){for(const cleanup of [...this.mediaCleanups,...this.remoteCleanups])cleanup();if(this.pc){this.pc.ontrack=null;this.pc.onicecandidate=null;this.pc.onconnectionstatechange=null;this.pc.close();}for(let t of this.stream?.getTracks()||[])t.stop();this.localVideo.srcObject=null;this.remoteVideo.srcObject=null;this.reset();this.notifyMediaState();}
}
