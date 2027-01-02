/* Student Agency: notification-only worker. No app cache, no fetch interception. */
const API_KEY = 'sb_publishable_6DSjkSLtKlDUIM5-xBhGXQ_buP6tZ3P';
const API_URL = 'https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-direct-call';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACTION_DB='student-agency-call-notification-action';
const CALL_URL = new URL('/app.student-agency/info/video-call/', self.location.origin).href;
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('push', event => {
 let data;
 try { data = event.data?.json(); } catch { return; }
 if (data?.type !== 'incoming-call' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.callId || '')) return;
 event.waitUntil(self.registration.showNotification('Входящий видеозвонок', {
   body: 'Student Agency. Нажмите, чтобы открыть вызов.',
   icon: '/app.student-agency/pwa/icon-192.png',
   tag: 'student-agency-call-' + data.callId,
   vibrate: [200, 150, 200],
   requireInteraction: true,
   silent: false,
   actions: [{action:'accept',title:'Принять'},{action:'decline',title:'Отклонить'}],
   data: { type: 'incoming-call', callId: data.callId, receivedAt: Date.now() },
 }));
});
function openDb(name,store){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(Error('storage unavailable'));return;}
  const req=indexedDB.open(name,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(store))req.result.createObjectStore(store);};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('storage blocked'));
 });
}
async function storeIntent(action,callId){
 const db=await openDb(ACTION_DB,'actions');
 try{await new Promise((resolve,reject)=>{
  const tx=db.transaction('actions','readwrite');tx.objectStore('actions').put({action,callId,expiresAt:Date.now()+30000},'pending');
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}finally{db.close();}
}
async function readAccess(){
 const db=await openDb('student-agency-auth-session','session');
 try{
  const raw=await new Promise((resolve,reject)=>{
   const tx=db.transaction('session','readonly'),req=tx.objectStore('session').get('sa-closed-admin-session-v1');
   tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  const session=JSON.parse(raw??'null');const access=session?.access;
  return typeof access==='string'&&access.length<=8192&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(access)&&typeof session.expiresAt==='number'&&session.expiresAt>Date.now()+5000?access:null;
 }finally{db.close();}
}
async function declineInBackground(callId){
 try{
  if(!API_KEY.startsWith('sb_publishable_'))return false;
  const access=await readAccess();if(!access)return false;
  const response=await fetch(API_URL,{method:'POST',headers:{apikey:API_KEY,Authorization:'Bearer '+access,'Content-Type':'application/json'},body:JSON.stringify({p_action:'decline',p_call_id:callId,p_payload:{}}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
  // Already accepted or ended elsewhere: close notification without interfering.
  if(response.status===404||response.status===409)return true;
  if(!response.ok)return false;
  const result=await response.json();return result.id===callId&&result.state==='declined';
 }catch{return false;}
}
async function openCall(){
 const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
 const app=windows.find(client=>{try{const u=new URL(client.url);return u.origin===self.location.origin&&u.pathname.startsWith('/app.student-agency/');}catch{return false;}});
 if(app){if(app.url!==CALL_URL){try{await app.navigate(CALL_URL);}catch{await self.clients.openWindow(CALL_URL);return;}}await app.focus();}
 else await self.clients.openWindow(CALL_URL);
}
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const data=event.notification.data;
 if(data?.type!=='incoming-call')return;
 event.waitUntil((async()=>{
  const action=event.action,callId=data.callId;
  // Default notification tap only opens the app; never auto-accepts.
  if(!ID.test(callId||'')||(action!=='accept'&&action!=='decline')||(data.receivedAt&&Date.now()-data.receivedAt>60000)){await openCall();return;}
  if(action==='decline'&&await declineInBackground(callId))return;
  try{await storeIntent(action,callId);}catch{/* App opens normally; user can still decide. */}
  await openCall();
 })());
});
