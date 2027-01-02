// Device-local storage for session credentials only; never persist passwords or role decisions.
type MaybePromise<T>=T|Promise<T>;
export type SessionStorage={getItem:(key:string)=>MaybePromise<string|null>;setItem:(key:string,value:string)=>MaybePromise<void>;removeItem:(key:string)=>MaybePromise<void>;withLock?<T>(fn:()=>Promise<T>):Promise<T>};
export function createPersistentSessionStorage(local?:SessionStorage,durable?:SessionStorage):SessionStorage{
 const tryGet=async(store:SessionStorage|undefined,key:string)=>{try{return await store?.getItem(key)??null;}catch{return null;}};
 const savedAt=(value:string|null):number=>{try{return Number(JSON.parse(value??'null')?.savedAt??0);}catch{return 0;}};
 return {
  async getItem(key){const [a,b]=await Promise.all([tryGet(local,key),tryGet(durable,key)]);return a&&b?(savedAt(a)>=savedAt(b)?a:b):a??b;},
  async setItem(key,value){const results=await Promise.allSettled([local?Promise.resolve().then(()=>local.setItem(key,value)):Promise.reject(Error('no local storage')),durable?Promise.resolve().then(()=>durable.setItem(key,value)):Promise.reject(Error('no persistent storage'))]);if(results.every(r=>r.status==='rejected'))throw Error('Session storage unavailable');},
  async removeItem(key){await Promise.allSettled([Promise.resolve().then(()=>local?.removeItem(key)),Promise.resolve().then(()=>durable?.removeItem(key))]);}
 };
}
function indexedDbStore():SessionStorage|undefined{
 if(typeof indexedDB==='undefined')return undefined;
 let opening:Promise<IDBDatabase>|null=null;
 const open=()=>opening??=new Promise((resolve,reject)=>{const req=indexedDB.open('student-agency-auth-session',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('session'))req.result.createObjectStore('session');};req.onsuccess=()=>resolve(req.result);req.onerror=()=>{opening=null;reject(req.error);};req.onblocked=()=>{opening=null;reject(Error('Storage blocked'));};});
 const tx=async<T>(mode:IDBTransactionMode,run:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>=>{
  const db=await open();
  return new Promise((resolve,reject)=>{const transaction=db.transaction('session',mode),request=run(transaction.objectStore('session'));transaction.oncomplete=()=>resolve(request.result);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error);});
 };
 return {getItem:async key=>(await tx('readonly',s=>s.get(key)))??null,setItem:async(key,value)=>{await tx('readwrite',s=>s.put(value,key));},removeItem:async key=>{await tx('readwrite',s=>s.delete(key));}};
}
export function browserSessionStorage():SessionStorage|undefined{
 if(typeof window==='undefined')return undefined;
 let local:Storage|undefined;try{local=window.localStorage;}catch{/* fallback to IndexedDB */}
 const store=createPersistentSessionStorage(local,indexedDbStore());
 return {...store,withLock:async <T>(fn:()=>Promise<T>)=>typeof navigator.locks?.request==='function'?navigator.locks.request('student-agency-auth-session',fn):fn()};
}
