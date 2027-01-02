import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { isPublicShell } from '@/config/public-shell';
import { Card, Text, Button, Badge } from '@/ui';
import { InfoScreen } from '@/ui/info';
import { useTheme } from '@/theme';
import { usePublicAuth } from '@/services/PublicAuthProvider';
import ConsultationMeeting from '@/ui/consultation-meeting';
import { consultationApi, consultationsConfigured, type Slot, type Appointment } from '@/services/consultation-api';
const labels={pending:'Ожидает подтверждения',confirmed:'Подтверждена',declined:'Отклонена',cancelled:'Отменена',completed:'Завершена'} as const;
const when=(ms:number)=>new Date(ms).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'});
function Instructions(){const t=useTheme();return <Card style={{gap:t.space[3]}}><Text variant="label">Как проходит консультация</Text><Text>1. Вы входите и выбираете удобное время.</Text><Text>2. Менеджер подтверждает запись.</Text><Text>3. В назначенное время открываете видеозвонок прямо в приложении.</Text><Text variant="body-s" color="text-secondary">Устанавливать Zoom не нужно. Запись разговора не ведётся.</Text></Card>;}
function Unavailable(){const t=useTheme();return <Card style={{gap:t.space[2],borderLeftWidth:4,borderLeftColor:t.color.primary}}><Text variant="h3">Запись подключается</Text><Text variant="body-s" color="text-secondary">Пока время встречи нельзя забронировать. Мы не принимаем личные данные или заявки на этом экране.</Text></Card>;}
function PublicConsultation(){
 const auth=usePublicAuth(),session=auth.state.session;
 return <ConsultationActor key={session?session.userId+':'+session.role:'guest'}/>;
}
function ConsultationActor(){
 const t=useTheme(),router=useRouter(),auth=usePublicAuth(),s=auth.state.session;
 const [data,setData]=useState<{key:string;slots:Slot[];bookings:Appointment[]}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const key=s?`${s.userId}:${s.role}`:'',role=s?.role;
 const mounted=useRef(false);
 const token=auth.getAccessToken;
 const api=useMemo(()=>consultationApi(token),[token]);
 const reload=useCallback(async(signal?:AbortSignal)=>{
  if(!key||!consultationsConfigured)return;
  const bookings=await api.list(signal),slots=role==='client'?await api.slots(signal):[];
  if(mounted.current&&!signal?.aborted)setData({key,slots,bookings});
 },[key,role,api]);
 useEffect(()=>{
  mounted.current=true;
  const abort=new AbortController();
  if(key&&consultationsConfigured)void reload(abort.signal).catch(e=>{if(!abort.signal.aborted&&mounted.current)setError(e instanceof Error?e.message:'Список записей недоступен.');});
  return()=>{mounted.current=false;abort.abort();};
 },[key,reload]);
 const action=async(fn:()=>Promise<unknown>)=>{
  if(busy||!key)return;
  setBusy(true);setError('');
  try{await fn();if(mounted.current)await reload();}
  catch(e){if(mounted.current)setError(e instanceof Error?e.message:'Операция недоступна');}
  finally{if(mounted.current)setBusy(false);}
 };
 const visible=data?.key===key?data:null;
 return <><Instructions/>{!auth.enabled?<Unavailable/>:!s?<Card style={{gap:t.space[2]}}><Text>Войдите в кабинет, чтобы управлять консультациями.</Text><Button label="Войти" onPress={()=>router.push({pathname:'/login',params:{next:'/info/video-consultation'}})} testID="video-consultation-sign-in"/></Card>:!consultationsConfigured?<><Card><Text variant="label">Вход подтверждён</Text><Text variant="body-s" color="text-secondary">Роль: {s.role==='administrator'?'менеджер':'клиент'}</Text></Card><Unavailable/></>:<><Card style={{gap:t.space[2]}}><Text variant="label">{s.role==='administrator'?'Запросы на консультацию':'Доступное время'}</Text>{!visible?<Text>Загрузка…</Text>:s.role==='client'?(visible.slots.length?visible.slots.map(slot=><View key={slot.id} style={{gap:t.space[1]}}><Text>{when(slot.start)}</Text>{!busy?<Button kind="secondary" label="Запросить время" onPress={()=>void action(()=>api.request(slot.id))}/>:null}</View>):<Text>Пока нет доступного времени.</Text>):<Text>Подтвердите запрос клиента или отклоните его.</Text>}</Card>{visible?<Card style={{gap:t.space[3]}}><Text variant="label">{s.role==='administrator'?'Записи менеджера':'Мои консультации'}</Text>{visible.bookings.length?visible.bookings.map(b=><View key={b.id} style={{gap:t.space[2]}}><Text>{when(b.start)}</Text><Badge tone="neutral" label={labels[b.state]}/>{!busy&&s.role==='administrator'&&b.state==='pending'?<><Button label="Подтвердить" onPress={()=>void action(()=>api.decision(b.id,'confirm'))}/><Button kind="secondary" label="Отклонить" onPress={()=>void action(()=>api.decision(b.id,'decline'))}/></>:null}{!busy&&s.role==='client'&&['pending','confirmed'].includes(b.state)?<Button kind="ghost" label="Отменить запись" onPress={()=>void action(()=>api.decision(b.id,'cancel'))}/>:null}{b.state==='confirmed'&&s?<ConsultationMeeting key={b.id+':'+s.userId} id={b.id} role={s.role} getAccessToken={auth.getAccessToken} onComplete={()=>void reload()}/>:null}</View>):<Text>Записей пока нет.</Text>}</Card>:null}{error?<Text color="warning" variant="body-s">{error}</Text>:null}<Button kind="ghost" label="Обновить" onPress={()=>void action(()=>reload())}/></>}</>;
}
export default function VideoConsultationScreen(){return <InfoScreen title="Видеоконсультация" fallback="/">{isPublicShell?<PublicConsultation/>:<><Unavailable/><Instructions/></>}</InfoScreen>;}
