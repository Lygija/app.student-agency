import {useCallback,useEffect,useRef,useState} from 'react';
import {View} from 'react-native';
import {useRouter} from 'expo-router';
import {Button,Card,Text,Badge} from '@/ui';
import {useDirectCall} from '@/services/useDirectCall';
import {directCallEnabled,validGuestInvite} from '@/services/direct-call-api';
import {CallClient} from '@/services/consultation-call.mjs';
import type {MediaSession} from '@/services/consultation-call.mjs';
const terminal=['ended','declined','missed','failed'];
const labels:Record<string,string>={ringing:'Ожидание ответа',accepted:'Соединяемся…',connected:'На связи',ended:'Звонок завершён',missed:'Нет ответа',declined:'Вызов отклонён',failed:'Соединение не установлено'};
export default function DirectCallPanel(){
 const router=useRouter();
 const [invite]=useState<string|null>(()=>{const h=globalThis.location?.hash??'';const token=h.startsWith('#invite=')?h.slice(8):null;return validGuestInvite(token)?token:null;});
 useEffect(()=>{if(globalThis.location?.hash?.startsWith('#invite=')){globalThis.history.replaceState(globalThis.history.state,'',globalThis.location.pathname+globalThis.location.search);}},[]);
 const a=useDirectCall(true,invite);
 const [inviteLink,setInviteLink]=useState(''),[inviteInfo,setInviteInfo]=useState('');
 const [active,setActive]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const local=useRef<HTMLVideoElement>(null),remote=useRef<HTMLVideoElement>(null),client=useRef<CallClient|null>(null),alive=useRef(true),operation=useRef(false);
 const hasAccess=a.hasAccess,api=a.api,userKey=a.auth.state.session?.userId??(a.guest?'guest':undefined);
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
  if(operation.current||!hasAccess())return;operation.current=true;setBusy(true);setError('');
  try{await fn();}catch(e){client.current?.release();setActive(false);fail(e);}
  finally{operation.current=false;if(alive.current)setBusy(false);}
 };
 const make=(role:'guest'|'owner',incoming?:MediaSession,listenOnly=false)=>{
  if(!local.current||!remote.current)throw Error('Видеокомната не открыта');
  const c=new CallClient({role,localVideo:local.current,remoteVideo:remote.current,onState:note,onError:fail,iceServers:incoming?.iceServers??[],...(listenOnly?{media:async()=>new MediaStream()}:{}),api:{dial:()=>api.dial(),call:(id,action,data)=>api.call(id,action,data)}});
  client.current=c;return c;
 };
 const dial=(listenOnly=false)=>void run(async()=>{const c=make('guest',undefined,listenOnly);await c.dial('pilot');if(alive.current)setActive(true);});
 const accept=()=>void run(async()=>{if(!a.incoming)return;const c=make('owner',a.incoming);await c.accept(a.incoming);if(alive.current)setActive(true);});
 const decline=()=>void run(async()=>{if(a.incoming){await api.call(a.incoming.id,'decline');note('declined');}});
 const createInvite=()=>void run(async()=>{
  const v=await api.createInvite();
  if(!alive.current)return;
  setInviteLink(globalThis.location.origin+'/app.student-agency/info/video-call/#invite='+v.token);
  const expiry=typeof v.expiresAt==='number'?v.expiresAt:Date.parse(v.expiresAt);
  setInviteInfo('Ссылка действует до '+new Date(expiry).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}));
 });
 const hangup=()=>void run(async()=>{await client.current?.hangup();note('ended');setActive(false);});
 if(!directCallEnabled)return <Card><Text>Видеоконсультации пока подключаются.</Text></Card>;
 if(!a.auth.state.session&&!a.guest)return <Card><Text>Для тестовой консультации откройте одноразовую ссылку, которую вам выдаст консультант. Аккаунт не нужен.</Text><Button kind="secondary" label="Вход для консультанта" onPress={()=>router.push({pathname:'/login',params:{next:'/info/video-call'}})}/></Card>;
 if(a.auth.state.session&&a.auth.state.session.role!=='administrator')return <Card><Text>Тест доступен только администраторам.</Text></Card>;
 return <Card>
  <Text variant="h3">Тестовая видеоконсультация</Text>
  <Badge tone="neutral" label={a.role==='caller'?'Исходящий звонок':a.role==='recipient'?'Приём звонков':'Проверяем доступ'}/>
  {!a.role&&!a.error?<Text>Подключаем сервис звонков…</Text>:null}
  {!active&&a.role==='recipient'&&!a.incoming?<><Text>Ожидание входящего вызова. Оставьте приложение открытым.</Text>{!busy?<Button kind="secondary" label="Создать гостевую ссылку" onPress={createInvite} testID="direct-create-invite"/>:null}{inviteLink?<><Text variant="caption" color="text-secondary">{inviteInfo}. Передайте ссылку только участнику теста.</Text><input aria-label="Гостевая ссылка" readOnly value={inviteLink} style={{width:'100%',padding:8}}/><Button kind="ghost" label="Скопировать ссылку" onPress={()=>void navigator.clipboard.writeText(inviteLink).then(()=>setInviteInfo('Ссылка скопирована')).catch(()=>setError('Скопируйте ссылку из поля выше'))}/></>:null}</>:null}
  {!busy&&!active&&a.role==='caller'?<><Button label="Позвонить консультанту" onPress={()=>dial()} testID="direct-dial"/><Button kind="secondary" label="Позвонить без камеры и микрофона" onPress={()=>dial(true)} testID="direct-dial-listen-only"/></>:null}
  {!busy&&!active&&a.role==='recipient'&&a.incoming?<><Text variant="label">Входящий видеозвонок</Text><Button label="Принять" onPress={accept} testID="direct-accept"/><Button kind="secondary" label="Отклонить" onPress={decline}/></>:null}
  {message?<Text>{message}</Text>:null}{error||a.error?<Text color="warning" variant="body-s">{error||a.error}</Text>:null}
  <View style={{gap:8}}>
   <video ref={local} muted autoPlay playsInline style={{width:'100%',maxHeight:160,background:'#182032',borderRadius:8,display:active||busy?'block':'none'}}/>
   <video ref={remote} autoPlay playsInline controls style={{width:'100%',maxHeight:280,background:'#182032',borderRadius:8,display:active||busy?'block':'none'}}/>
  </View>
  {active?<><Button kind="secondary" label="Микрофон" onPress={()=>client.current?.toggle('audio')}/><Button kind="secondary" label="Камера" onPress={()=>client.current?.toggle('video')}/><Button kind="secondary" label="Включить звук" onPress={()=>void remote.current?.play().catch(()=>setError('Нажмите на видео для звука'))}/><Button label="Завершить" onPress={hangup}/></>:null}
  <Text variant="caption" color="text-secondary">Только приглашённый гость и консультант. Камера и микрофон включаются после нажатия кнопки. Запись разговора не ведётся.</Text>
 </Card>;
}
