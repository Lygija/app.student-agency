import {useEffect,useSyncExternalStore,type ReactNode} from 'react';
import {View,Platform} from 'react-native';
import {usePathname,useRouter} from 'expo-router';
import {Button,Card,Text,Icon,Badge} from '@/ui';
import {useTheme} from '@/theme';
import {directCallEnabled,requestHomeDial,requestIncomingAccept} from '@/services/direct-call-api';
import {usePublicAuth} from '@/services/PublicAuthProvider';
import {useDirectCall} from '@/services/useDirectCall';
import {setIncomingTone,unlockIncomingTone,incomingToneEnabled,subscribeIncomingTone,enableIncomingTone,disableIncomingTone} from '@/services/incoming-ringtone';
export function IncomingToneControl(){
 const enabled=useSyncExternalStore(subscribeIncomingTone,incomingToneEnabled,()=>false);
 return <><BadgeForTone enabled={enabled}/><Button kind="secondary" label={enabled?'Выключить звук звонка':'Включить звук звонка'} onPress={()=>{if(enabled)disableIncomingTone();else void enableIncomingTone();}}/></>;
}
function BadgeForTone({enabled}:{enabled:boolean}){return <Badge tone={enabled?'good':'neutral'} label={enabled?'Звук звонка включён':'Звук звонка выключен'}/>;}
export function DirectCallHomeCard(){
 const router=useRouter(),t=useTheme(),auth=usePublicAuth();
 if(!directCallEnabled)return null;
 return <Card style={{gap:t.space[2]}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:t.space[3]}}>
   <View style={{width:44,height:44,borderRadius:t.radius.md,alignItems:'center',justifyContent:'center',backgroundColor:t.color['primary-soft']}}><Icon name="user" size={24} color={t.color.primary}/></View>
   <View style={{flex:1}}><Text variant="label">Видеоконсультация</Text><Text variant="body-s" color="text-secondary">Свяжитесь с консультантом прямо в приложении.</Text></View>
  </View>
  <Button kind="secondary" label="Позвонить для консультации" onPress={()=>{if(auth.state.busy)return;if(!auth.state.session)requestHomeDial();router.push('/info/video-call' as never);}} testID="direct-call-home"/>
  <Text variant="caption" color="text-secondary">Временный тестовый режим.</Text>
 </Card>;
}
function IncomingCallBanner(){
 const pathname=usePathname(),router=useRouter(),t=useTheme();
 const call=useDirectCall(true);
 useEffect(()=>{
  if(Platform.OS!=='web'||!directCallEnabled)return;
  const unlock=()=>{void unlockIncomingTone();};
  window.addEventListener('pointerup',unlock,true);window.addEventListener('touchend',unlock,true);window.addEventListener('keydown',unlock,true);
  return()=>{window.removeEventListener('pointerup',unlock,true);window.removeEventListener('touchend',unlock,true);window.removeEventListener('keydown',unlock,true);};
 },[]);
 const incomingId=call.incoming?.id??null;
 useEffect(()=>{setIncomingTone(incomingId);return()=>setIncomingTone(null);},[incomingId]);
 if(!directCallEnabled||Platform.OS!=='web'||pathname==='/info/video-call'||!call.incoming)return null;
 return <View style={{position:'absolute',top:20,left:12,right:12,zIndex:1000,alignItems:'center'}} pointerEvents="box-none">
  <View style={{width:'100%',maxWidth:460}} accessibilityRole="alert">
   <Card style={{gap:t.space[2],borderWidth:1,borderColor:t.color.primary}}>
    <Text variant="h3">Входящий видеозвонок</Text><Text variant="body-s" color="text-secondary">Нажмите «Принять», чтобы сразу подключиться.</Text>
    <IncomingToneControl/><Button label="Принять" onPress={()=>{if(!call.incoming)return;requestIncomingAccept(call.incoming.id);router.push('/info/video-call' as never);}} testID="incoming-direct-call"/>
   </Card>
  </View>
 </View>;
}
export function DirectCallShell({children}:{children:ReactNode}){
 return <View style={{flex:1}}>{children}<IncomingCallBanner/></View>;
}
