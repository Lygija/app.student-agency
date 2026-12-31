import { createVitaHistoryStore, VITA_HISTORY_KEY, type VitaHistory } from '../vita-history';
const memory=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},removeItem:(k:string)=>{m.delete(k);}}};
const id='sa-app-3c88beb7-a1d4-47a2-a6b8-da6d88c21922';
const old:VitaHistory={sessionId:id,turns:[{id:'one',from:'me',text:'Вопрос'},{id:'one-reply',from:'vita',text:'Ответ'}],pending:null};
const newId='sa-app-3c88beb7-a1d4-47a2-a6b8-da6d88c21923';
describe('persistent Vita conversation',()=>{
  it('migrates the same existing session and messages to durable browser storage',()=>{
    const local=memory(),tab=memory();tab.setItem(VITA_HISTORY_KEY,JSON.stringify(old));
    const first=createVitaHistoryStore(local,tab,()=>newId);expect(first.restore()).toEqual(old);
    expect(createVitaHistoryStore(local,memory(),()=>newId).restore()).toEqual(old);
  });
  it('persists fresh session even before first message',()=>{
    const local=memory();const first=createVitaHistoryStore(local,memory(),()=>newId).restore();
    expect(createVitaHistoryStore(local,memory(),()=>id).restore().sessionId).toBe(first.sessionId);
  });
  it('keeps existing persistent history instead of mixing a different prior tab',()=>{
    const local=memory(),tab=memory();local.setItem(VITA_HISTORY_KEY,JSON.stringify(old));tab.setItem(VITA_HISTORY_KEY,JSON.stringify({...old,sessionId:newId}));
    expect(createVitaHistoryStore(local,tab,()=>newId).restore()).toEqual(old);
  });
  it('keeps more than sixty turns',()=>{
    const local=memory(),store=createVitaHistoryStore(local,memory(),()=>id);const h={...store.restore(),turns:Array.from({length:75},(_,n)=>({id:String(n),from:'me' as const,text:'Вопрос '+n}))};expect(store.save(h)).toBe(true);expect(store.restore().turns).toHaveLength(75);
  });
  it('falls back to existing tab history if persistent storage is blocked',()=>{
    const local={...memory(),setItem:()=>{throw Error('blocked');}};const tab=memory();tab.setItem(VITA_HISTORY_KEY,JSON.stringify(old));const store=createVitaHistoryStore(local,tab,()=>newId);expect(store.restore()).toEqual(old);expect(store.save(old)).toBe(false);expect(store.restore()).toEqual(old);
  });
});
