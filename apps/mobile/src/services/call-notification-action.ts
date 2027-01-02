// One-shot action written by the notification worker, never inferred from an external URL.
export type CallNotificationAction='accept'|'decline';
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const open=()=>new Promise<IDBDatabase>((resolve,reject)=>{
 if(typeof indexedDB==='undefined'){reject(Error('storage unavailable'));return;}
 const req=indexedDB.open('student-agency-call-notification-action',1);
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('actions'))req.result.createObjectStore('actions');};
 req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('storage blocked'));
});
export async function consumeNotificationAction(callId:string):Promise<CallNotificationAction|null>{
 if(!idPattern.test(callId))return null;
 let db:IDBDatabase|undefined;
 try{db=await open();const database=db;return await new Promise((resolve,reject)=>{
  const tx=database.transaction('actions','readwrite'),store=tx.objectStore('actions'),req=store.get('pending');
  let action:CallNotificationAction|null=null;
  req.onsuccess=()=>{
   const value=req.result;
   if(!value||typeof value.expiresAt!=='number'||value.expiresAt<=Date.now()){if(value)store.delete('pending');return;}
   if(value.callId===callId&&(value.action==='accept'||value.action==='decline')){action=value.action;store.delete('pending');}
  };
  tx.oncomplete=()=>resolve(action);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });}catch{return null;}finally{db?.close();}
}
