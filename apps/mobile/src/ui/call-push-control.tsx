import {useEffect,useState} from 'react';
import {Button,Card,Text} from '@/ui';
import {usePublicAuth} from '@/services/PublicAuthProvider';
import {callPushSupported,setupCallPushWorker,callPushActive,enableCallPush,disableCallPush} from '@/services/call-push-web';
export function CallPushControl(){
 const auth=usePublicAuth(),getToken=auth.getAccessToken;
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const supported=callPushSupported();
 useEffect(()=>{
  if(!supported)return;let alive=true;
  void setupCallPushWorker().then(()=>callPushActive(getToken)).then(v=>{if(alive)setEnabled(v);}).catch(()=>undefined);
  return()=>{alive=false;};
 },[supported,getToken]);
 const change=async()=>{
  if(busy)return;setBusy(true);setError('');
  try{if(enabled){await disableCallPush(getToken);setEnabled(false);}else{await enableCallPush(getToken);setEnabled(true);}}
  catch(e){setError(e instanceof Error?e.message:'Не удалось настроить уведомления');}
  finally{setBusy(false);}
 };
 return <Card><Text variant="label">Уведомления о звонках</Text><Text variant="body-s" color="text-secondary">{enabled?'Включены на этом устройстве.':'Получайте входящие вызовы при свёрнутом приложении.'}</Text>
  {supported?<Button kind="secondary" label={busy?'Подключаем…':enabled?'Отключить уведомления':'Включить уведомления'} onPress={()=>void change()} testID="direct-call-push-toggle"/>:<Text color="warning" variant="caption">Этот браузер не поддерживает фоновые уведомления.</Text>}
  {error?<Text color="warning" variant="caption">{error}</Text>:null}</Card>;
}
