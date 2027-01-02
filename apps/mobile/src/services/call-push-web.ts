import {directCallApi} from './direct-call-api';
const ROOT='/app.student-agency/';
export const callPushSupported=()=>typeof window!=='undefined'&&window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const VAPID=process.env.EXPO_PUBLIC_STUDENT_CALL_PUSH_VAPID??'';
function publicKey(){if(!/^[A-Za-z0-9_-]{87}$/.test(VAPID))throw Error('Уведомления пока не подключены');const s=VAPID.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));}
export async function setupCallPushWorker(){
 if(!callPushSupported())throw Error('Этот браузер не поддерживает фоновые звонки');
 return navigator.serviceWorker.register(ROOT+'call-sw.js?v=20270102-actions',{scope:ROOT,updateViaCache:'none'});
}
export async function enableCallPush(getToken:()=>string|null){
 if(!callPushSupported())throw Error('Этот браузер не поддерживает фоновые звонки');
 if(!getToken())throw Error('Войдите как администратор');
 const permission=await Notification.requestPermission();
 if(permission!=='granted')throw Error('Разрешите уведомления в настройках браузера');
 await setupCallPushWorker();
 const reg=await navigator.serviceWorker.ready;
 let subscription=await reg.pushManager.getSubscription();
 if(!subscription){
  try{subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey()});}
  catch(e){if(e instanceof Error&&/push service|registration failed/i.test(e.message))throw Error('Телефон не смог подключиться к службе Google Push. Попробуйте другую сеть и повторите.');throw e;}
 }
 const json=subscription.toJSON(),keys=json.keys;
 if(!json.endpoint||!keys?.p256dh||!keys?.auth)throw Error('Не удалось создать подписку');
 try{
  if(!await directCallApi(getToken).pushRegister({endpoint:json.endpoint,p256dh:keys.p256dh,auth:keys.auth}))throw Error('Сервер не подтвердил уведомления');
 }catch{throw Error('Подписка телефона получена, но сервер недоступен. Переключите сеть и повторите подключение.');}
}
export async function callPushActive(getToken:()=>string|null){
 if(!callPushSupported()||Notification.permission!=='granted'||!getToken())return false;
 const reg=await navigator.serviceWorker.getRegistration(ROOT);
 if(!reg||!await reg.pushManager.getSubscription())return false;
 return directCallApi(getToken).pushStatus();
}
export async function disableCallPush(getToken:()=>string|null){
 if(!callPushSupported())return;
 const reg=await navigator.serviceWorker.getRegistration(ROOT);
 const subscription=await reg?.pushManager.getSubscription();if(subscription)await subscription.unsubscribe();
 if(getToken())await directCallApi(getToken).pushRemove();
}
