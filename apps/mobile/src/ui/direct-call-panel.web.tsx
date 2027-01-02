import {useCallback,useEffect,useRef,useState} from 'react';
import {Pressable,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {useTheme} from '@/theme';
import {Button,Card,Text,Badge,Icon} from '@/ui';
import {useDirectCall} from '@/services/useDirectCall';
import {directCallEnabled,validGuestInvite,directCallApi,createGuestCapability,consumeHomeDial,consumeIncomingAccept} from '@/services/direct-call-api';
import {silenceIncomingTone} from '@/services/incoming-ringtone';
import {consumeNotificationAction} from '@/services/call-notification-action';
import {IncomingToneControl} from '@/ui/direct-call-shell';
import {CallClient} from '@/services/consultation-call.mjs';
import type {MediaSession,MediaState,MediaControlState,RemoteVideoState} from '@/services/consultation-call.mjs';
const terminal=['ended','declined','missed','failed'];
const labels:Record<string,string>={ringing:'Ожидание ответа',accepted:'Соединяемся…',connected:'На связи',ended:'Звонок завершён',missed:'Нет ответа',declined:'Вызов отклонён',failed:'Соединение не установлено'};
const emptyMediaState:MediaState={microphone:'unavailable',camera:'unavailable',speaker:'unavailable'};
const controlLabels={microphone:'Микрофон',camera:'Камера',speaker:'Звук'};
const controlStateLabels:Record<MediaControlState,string>={on:'Включено',off:'Выключено',unavailable:'Недоступно'};
const controlIcons={
 microphone:['M9 10V5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0Z','M5 10a7 7 0 0 0 14 0M12 17v4M8 21h8'],
 camera:['M3 6h13v12H3z','M16 10l5-3v10l-5-3'],
 speaker:['M3 9h4l5-4v14l-5-4H3z','M16 9a4 4 0 0 1 0 6M19 5a9 9 0 0 1 0 14'],
};
function MediaControl({name,state,onPress,waiting=false}:{name:keyof MediaState;state:MediaControlState;onPress:()=>void;waiting?:boolean}){
 const t=useTheme(),enabled=state==='on',unavailable=state==='unavailable';
 const caption=waiting&&unavailable?'Ожидание звука':controlStateLabels[state];
 const ink=enabled?'success':unavailable?'text-disabled':'danger';
 const background=enabled?'success-soft':unavailable?'surface-sunken':'danger-soft';
 return <Pressable testID={'call-control-'+name} accessibilityRole="button" accessibilityLabel={controlLabels[name]+': '+caption} accessibilityState={{selected:enabled,disabled:unavailable}} disabled={unavailable} onPress={onPress} style={({pressed})=>({flex:1,minWidth:92,minHeight:72,gap:3,alignItems:'center',justifyContent:'center',paddingHorizontal:6,paddingVertical:8,borderRadius:t.radius.md,borderWidth:1,borderColor:t.color[enabled?'success':unavailable?'border':'danger'],backgroundColor:t.color[background],opacity:pressed?0.76:1})}>
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={t.color[ink]} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no">{controlIcons[name].map(d=><Path key={d} d={d}/>)}{!enabled?<Path d="M3 3L21 21" strokeWidth={2.2}/>:null}</Svg>
  <Text variant="label" color={ink} style={{textAlign:'center'}}>{controlLabels[name]}</Text>
  <Text variant="caption" color={ink} style={{textAlign:'center'}}>{caption}</Text>
 </Pressable>;
}
function RemoteAvatar({state,ringing}:{state:RemoteVideoState;ringing:boolean}){
 const t=useTheme();
 const status=ringing?'Ожидание ответа…':state==='off'?'Камера собеседника выключена':state==='unavailable'?'Камера собеседника недоступна':'Подключение видео…';
 return <View testID="remote-video-placeholder" style={{position:'absolute',top:0,bottom:0,left:0,right:0,alignItems:'center',justifyContent:'center',gap:12,padding:16,backgroundColor:t.color['surface-sunken']}}>
  <View style={{width:88,height:88,borderRadius:44,backgroundColor:t.color['primary-soft'],alignItems:'center',justifyContent:'center'}}>
   <Icon name="user" size={48} color={t.color.primary}/>
  </View>
  <Text variant="label" color="text" style={{textAlign:'center'}}>Собеседник</Text>
  <Text variant="body-s" color="text-secondary" style={{textAlign:'center'}}>{status}</Text>
 </View>;
}
export default function DirectCallPanel(){
 const t=useTheme();
 const [invite]=useState<string|null>(()=>{const h=globalThis.location?.hash??'';const token=h.startsWith('#invite=')?h.slice(8):null;return validGuestInvite(token)?token:null;});
 useEffect(()=>{if(globalThis.location?.hash?.startsWith('#invite=')){globalThis.history.replaceState(globalThis.history.state,'',globalThis.location.pathname+globalThis.location.search);}},[]);
 const a=useDirectCall(true,invite);
 const publicGuest=!a.auth.state.session&&!a.guest;
 const publicToken=useRef<string|null>(null);
 const explicitHomeDial=useRef(false);
 const [mediaState,setMediaState]=useState<MediaState>(emptyMediaState);
 const [remoteVideoState,setRemoteVideoState]=useState<RemoteVideoState>('waiting');
 const [localVideoReady,setLocalVideoReady]=useState(false);
 const localVisible=mediaState.camera==='on'&&localVideoReady;
 const [active,setActive]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const local=useRef<HTMLVideoElement>(null),remote=useRef<HTMLVideoElement>(null),client=useRef<CallClient|null>(null),alive=useRef(true),operation=useRef(false);
 const guestHasAccess=a.hasAccess;
 const hasAccess=useCallback(()=>publicGuest?!!publicToken.current:guestHasAccess(),[publicGuest,guestHasAccess]),api=a.api,userKey=a.auth.state.session?.userId??(a.guest?'guest':'public');
 const note=useCallback((state:string)=>{if(!alive.current)return;setMessage(labels[state]??state);if(terminal.includes(state)){setActive(false);}},[]);
 const fail=useCallback((e:unknown)=>{if(alive.current)setError(e instanceof Error?e.message:'Сбой соединения');},[]);
 useEffect(()=>{
  alive.current=true;
  const clear=()=>{const c=client.current;client.current=null;if(c){if(c.session)void c.hangup().catch(()=>undefined);c.release();}};
  globalThis.addEventListener?.('pagehide',clear);
  return()=>{globalThis.removeEventListener?.('pagehide',clear);alive.current=false;clear();};
 },[userKey]);
 useEffect(()=>{
  if(!active)return;
  const interval=setInterval(()=>{if(!hasAccess()){client.current?.release();note('ended');return;}void client.current?.step();},1000);
  return()=>clearInterval(interval);
 },[active,hasAccess,note]);
 const run=async(fn:()=>Promise<void>)=>{
  if(operation.current||(!publicGuest&&!hasAccess()))return;operation.current=true;setBusy(true);setError('');
  try{await fn();}catch(e){client.current?.release();setActive(false);fail(e);}
  finally{operation.current=false;if(alive.current)setBusy(false);}
 };
 const make=(role:'guest'|'owner',incoming?:MediaSession,listenOnly=false)=>{
  if(!local.current||!remote.current)throw Error('Видеокомната не открыта');
  const callApi=publicGuest?directCallApi(()=>null,()=>publicToken.current):api;
  setMediaState(emptyMediaState);setRemoteVideoState('waiting');setLocalVideoReady(false);
  const c:CallClient=new CallClient({role,localVideo:local.current,remoteVideo:remote.current,onState:note,onError:fail,onMediaState:state=>{if(alive.current&&client.current===c)setMediaState(state);},onRemoteVideoState:state=>{if(alive.current&&client.current===c)setRemoteVideoState(state);},iceServers:incoming?.iceServers??[],...(listenOnly?{media:async()=>new MediaStream()}:publicGuest?{media:async()=>{if(!navigator.mediaDevices?.getUserMedia)return new MediaStream();try{return await navigator.mediaDevices.getUserMedia({video:true,audio:true});}catch(e){if(e instanceof DOMException&&['NotFoundError','OverconstrainedError','NotSupportedError'].includes(e.name))return new MediaStream();throw e;}}}:{}),api:{dial:()=>publicGuest?callApi.publicDial():callApi.dial(),call:(id,action,data)=>callApi.call(id,action,data)}});
  client.current=c;return c;
 };
 const dial=(listenOnly=false)=>void run(async()=>{if(publicGuest)publicToken.current=createGuestCapability();const c=make('guest',undefined,listenOnly);await c.dial('pilot');if(alive.current)setActive(true);});
 useEffect(()=>{
  if(!publicGuest||explicitHomeDial.current)return;
  if(consumeHomeDial()){explicitHomeDial.current=true;dial();}
  // Run once for a deliberate press on the home screen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[publicGuest]);
 const accept=()=>void run(async()=>{if(!a.incoming)return;silenceIncomingTone(a.incoming.id);const c=make('owner',a.incoming);await c.accept(a.incoming);if(alive.current)setActive(true);});
 useEffect(()=>{
  if(!a.incoming||a.role!=='recipient'||active||busy)return;
  if(consumeIncomingAccept(a.incoming.id))accept();
 // One-shot intent corresponds only to this incoming session.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[a.incoming?.id,a.role,active,busy]);
 const decline=()=>void run(async()=>{if(a.incoming){silenceIncomingTone(a.incoming.id);await api.call(a.incoming.id,'decline');note('declined');}});
 useEffect(()=>{
  if(!a.incoming||a.role!=='recipient'||active||busy)return;
  const id=a.incoming.id;let alive=true,pending=false;
  const check=async()=>{if(pending||!alive)return;pending=true;try{const action=await consumeNotificationAction(id);if(alive&&action==='accept')accept();else if(alive&&action==='decline')decline();}finally{pending=false;}};
  void check();const timer=setInterval(()=>void check(),700);
  return()=>{alive=false;clearInterval(timer);};
 // Only a one-shot action stored by an explicit notification click may be consumed.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[a.incoming?.id,a.role,active,busy]);
 const hangup=()=>void run(async()=>{await client.current?.hangup();note('ended');setActive(false);});
 if(!directCallEnabled)return <Card><Text>Видеоконсультации пока подключаются.</Text></Card>;
 if(a.auth.state.session&&a.auth.state.session.role!=='administrator')return <Card><Text>Тест доступен только администраторам.</Text></Card>;
 return <Card>
  <Text variant="h3">Тестовая видеоконсультация</Text>
  <Badge tone={a.role==='recipient'?'good':'neutral'} label={(a.role==='caller'||publicGuest)?'Исходящий звонок':a.role==='recipient'?'Приём звонков':'Проверяем доступ'}/>
  {!publicGuest&&!a.role&&!a.error?<Text>Подключаем сервис звонков…</Text>:null}
  {!active&&a.role==='recipient'&&!a.incoming?<><Text>Ожидание входящего вызова. Оставьте приложение открытым.</Text><IncomingToneControl/></>:null}
  {!busy&&!active&&(a.role==='caller'||publicGuest)?<><Button label="Позвонить для консультации" onPress={()=>dial()} testID="direct-dial"/><Button kind="secondary" label="Позвонить без камеры и микрофона" onPress={()=>dial(true)} testID="direct-dial-listen-only"/></>:null}
  {!busy&&!active&&a.role==='recipient'&&a.incoming?<><Text variant="label">Входящий видеозвонок</Text><Button label="Принять" onPress={accept} testID="direct-accept"/><Button kind="secondary" label="Отклонить" onPress={decline}/></>:null}
  {message?<Text>{message}</Text>:null}{error||a.error?<Text color="warning" variant="body-s">{error||a.error}</Text>:null}
  <View style={{position:'relative',width:'100%',height:260,borderRadius:t.radius.md,overflow:'hidden',backgroundColor:t.color['surface-sunken'],display:active||busy?'flex':'none'}}>
    <video ref={remote} autoPlay playsInline aria-label="Видео собеседника" style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',objectFit:'contain',background:'#182032',pointerEvents:'none'}}/>
    {remoteVideoState!=='visible'?<RemoteAvatar state={remoteVideoState} ringing={message===labels.ringing}/>:null}
    <View style={{position:'absolute',top:10,right:10,width:100,height:105,zIndex:2,overflow:'hidden',borderRadius:t.radius.md,borderWidth:1,borderColor:t.color.border,backgroundColor:t.color['surface-sunken'],alignItems:'center',justifyContent:'center'}}>
     <video ref={local} muted autoPlay playsInline aria-label="Ваша камера" onLoadedMetadata={e=>{if(e.currentTarget.videoWidth>0)setLocalVideoReady(true);}} onLoadedData={e=>{if(e.currentTarget.videoWidth>0)setLocalVideoReady(true);}} onPlaying={e=>{if(e.currentTarget.videoWidth>0)setLocalVideoReady(true);}} style={{width:'100%',height:'100%',objectFit:'cover',display:mediaState.camera==='on'?'block':'none',visibility:localVisible?'visible':'hidden'}}/>
     {!localVisible?<View testID="local-video-placeholder" style={{alignItems:'center',justifyContent:'center',gap:4,padding:4}}><View style={{width:40,height:40,borderRadius:20,backgroundColor:t.color['primary-soft'],alignItems:'center',justifyContent:'center'}}><Icon name="user" size={23} color={t.color.primary}/></View><Text variant="caption" color="text-secondary" style={{textAlign:'center'}}>Вы</Text><Text variant="caption" color="text-secondary" style={{textAlign:'center'}}>{mediaState.camera==='off'?'Камера выкл.':mediaState.camera==='unavailable'?'Нет камеры':'Подключение'}</Text></View>:null}
    </View>
  </View>
  {active?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
   <MediaControl name="microphone" state={mediaState.microphone} onPress={()=>client.current?.toggle('audio')}/>
   <MediaControl name="camera" state={mediaState.camera} onPress={()=>client.current?.toggle('video')}/>
   <MediaControl name="speaker" waiting={message===labels.ringing||message===labels.accepted} state={mediaState.speaker} onPress={()=>{setError('');void client.current?.toggleSpeaker().catch(()=>setError('Не удалось включить звук. Попробуйте ещё раз.'));}}/>
  </View><Button label="Завершить" onPress={hangup}/></>:null}
  <Text variant="caption" color="text-secondary">Временный тестовый звонок консультанту. Камера и микрофон включаются после нажатия кнопки. Запись разговора не ведётся.</Text>
 </Card>;
}
