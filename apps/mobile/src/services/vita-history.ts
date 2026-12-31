export type VitaTurn = { id:string; from:'me'|'vita'; text:string };
export type VitaHistory = { sessionId:string; turns:VitaTurn[]; pending:{id:string;text:string}|null };
export const VITA_HISTORY_KEY='student-agency/app-vita/v1';
type StoragePort=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type Envelope={history:VitaHistory;storedAt:number};
function isHistory(x:unknown):x is VitaHistory {
  if(!x||typeof x!=='object')return false;
  const h=x as VitaHistory;
  return typeof h.sessionId==='string'&&/^sa-app-[a-zA-Z0-9-]{16,80}$/.test(h.sessionId)&&Array.isArray(h.turns)&&h.turns.every(m=>m&&typeof m.id==='string'&&['me','vita'].includes(m.from)&&typeof m.text==='string'&&m.text.length<=16000)&&(h.pending===null||(!!h.pending&&typeof h.pending.id==='string'&&typeof h.pending.text==='string'&&h.pending.text.length<=2000));
}
function read(storage:StoragePort|undefined):Envelope|null {
  try{const raw=storage?.getItem(VITA_HISTORY_KEY);if(!raw)return null;const x=JSON.parse(raw);if(isHistory(x))return {history:x,storedAt:0};if(isHistory(x?.history)&&typeof x.storedAt==='number')return x;}catch{/* inaccessible or malformed browser storage */}
  return null;
}
export function browserVitaStorage(kind:'localStorage'|'sessionStorage'):StoragePort|undefined{try{return globalThis[kind];}catch{return undefined;}}
/** Guest history remains in this browser. Never combine unrelated previous session IDs. */
export function createVitaHistoryStore(local:StoragePort|undefined,tab:StoragePort|undefined,makeId:()=>string){
  let persistent=false;let memory:Envelope|null=null;
  function save(history:VitaHistory):boolean{
    const env={history,storedAt:Date.now()};memory=env;const data=JSON.stringify(env);
    try{local?.setItem(VITA_HISTORY_KEY,data);persistent=!!local;}catch{persistent=false;}
    try{tab?.setItem(VITA_HISTORY_KEY,data);}catch{/* in-memory fallback */}
    return persistent;
  }
  function restore():VitaHistory{
    const durable=read(local),temporary=read(tab);
    if(durable){
      const newer=[temporary,memory].filter((x):x is Envelope=>!!x&&x.history.sessionId===durable.history.sessionId&&x.storedAt>durable.storedAt).sort((a,b)=>b.storedAt-a.storedAt)[0];
      if(newer){save(newer.history);return newer.history;}
      persistent=true;memory=durable;try{tab?.setItem(VITA_HISTORY_KEY,JSON.stringify(durable));}catch{/* optional */}return durable.history;
    }
    const history=temporary?.history??memory?.history??{sessionId:makeId(),turns:[],pending:null};save(history);return history;
  }
  return {restore,save,isPersistent:()=>persistent};
}
