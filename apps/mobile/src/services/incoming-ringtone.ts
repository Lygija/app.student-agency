// A short original functional call alert. No audio files, microphone, or network.
type AudioFactory=()=>AudioContext|null;
type StartTimer=(fn:()=>void,delay:number)=>ReturnType<typeof setInterval>;
type StopTimer=(timer:ReturnType<typeof setInterval>)=>void;
export function createIncomingRinger(factory:AudioFactory,startTimer:StartTimer=setInterval,stopTimer:StopTimer=clearInterval){
 let ctx:AudioContext|null=null, incoming:string|null=null, silenced:string|null=null;
 let timer:ReturnType<typeof setInterval>|null=null;
 let nodes:OscillatorNode[]=[];
 let wanted=true;const listeners=new Set<()=>void>();
 const isEnabled=()=>wanted&&ctx?.state==='running';
 const publish=()=>{for(const listener of listeners)listener();};
 function stop(){if(timer!==null){stopTimer(timer);timer=null;}for(const node of nodes){try{node.stop();node.disconnect();}catch{/* already stopped */}}nodes=[];}
 function ring(){
  if(!wanted||!ctx||ctx.state!=='running'||!incoming||incoming===silenced)return;
  try{
   const now=ctx.currentTime;
   // Two brief soft dual-frequency pulses, followed by a pause.
   for(const offset of [0,0.42])for(const frequency of [440,480]){
    const node=ctx.createOscillator(),gain=ctx.createGain();
    node.type='sine';node.frequency.value=frequency;
    node.connect(gain);gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0,now+offset);gain.gain.linearRampToValueAtTime(0.12,now+offset+0.025);gain.gain.setValueAtTime(0.12,now+offset+0.27);gain.gain.linearRampToValueAtTime(0,now+offset+0.31);
    nodes.push(node);node.onended=()=>{nodes=nodes.filter(n=>n!==node);try{node.disconnect();gain.disconnect();}catch{/* disposed */}};
    node.start(now+offset);node.stop(now+offset+0.32);
   }
  }catch{/* no sound on unsupported device; keep visual notification */}
 }
 function reconcile(){if(!wanted||!incoming||incoming===silenced||!ctx||ctx.state!=='running'){stop();return;}if(timer!==null)return;ring();timer=startTimer(ring,2600);}
 async function unlock(){if(!wanted)return false;try{if(!ctx){ctx=factory();if(ctx)ctx.onstatechange=()=>{reconcile();publish();};}if(!ctx)return false;if(ctx.state!=='running')await ctx.resume();reconcile();return isEnabled();}catch{return false;}finally{publish();}}
 return {
  unlock,isEnabled,
  subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener);};},
  enable(){wanted=true;return unlock();},
  disable(){wanted=false;reconcile();publish();},
  setIncoming(id:string|null){if(incoming!==id){stop();incoming=id;}reconcile();},
  silence(id:string){silenced=id;reconcile();},
 };
}
const ringer=createIncomingRinger(()=>typeof window!=='undefined'&&typeof window.AudioContext==='function'?new window.AudioContext():null);
export const unlockIncomingTone=()=>ringer.unlock();
export const setIncomingTone=(id:string|null)=>ringer.setIncoming(id);
export const silenceIncomingTone=(id:string)=>ringer.silence(id);

export const incomingToneEnabled=ringer.isEnabled;
export const subscribeIncomingTone=ringer.subscribe;
export const enableIncomingTone=()=>ringer.enable();
export const disableIncomingTone=()=>ringer.disable();
