import type {MediaSession} from './consultation-call.mjs';
const SUPABASE_ORIGIN='https://nnqigzmahdxvbsnvopug.supabase.co';
const states=['ringing','accepted','connected','ended','declined','missed','failed'] as const;
const actions=['push_register','push_remove','push_status','public_dial','dial','incoming','status','create_invite','read','accept','decline','poll','signal','connected','hangup'] as const;
type Action=typeof actions[number];
type JsonObj=Record<string,unknown>;
const obj=(x:unknown):JsonObj|null=>x!==null&&typeof x==='object'&&!Array.isArray(x)?x as JsonObj:null;
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
function ice(value:unknown):RTCIceServer[]|undefined {
 if(value===undefined)return undefined;
 if(!Array.isArray(value)||value.length>8)throw Error('Некорректная конфигурация связи');
 return value.map(v=>{
  const x=obj(v),urls=typeof x?.urls==='string'?[x.urls]:x?.urls;
  if(!x||!Array.isArray(urls)||!urls.length||urls.length>4||!urls.every(u=>typeof u==='string'&&u.length<=500&&/^(stun|stuns|turn|turns):[^\s]+$/i.test(u)))throw Error('Некорректная конфигурация связи');
  if(x.username!==undefined&&(typeof x.username!=='string'||x.username.length>500))throw Error('Некорректная конфигурация связи');
  if(x.credential!==undefined&&(typeof x.credential!=='string'||x.credential.length>1000))throw Error('Некорректная конфигурация связи');
  return {urls:urls as string[],...(typeof x.username==='string'?{username:x.username}:{}),...(typeof x.credential==='string'?{credential:x.credential}:{})};
 });
}
const session=(v:unknown,expectedId?:string):MediaSession=>{
 const s=obj(v);if(!s||!uuid(s.id)||typeof s.state!=='string'||!(states as readonly string[]).includes(s.state)||expectedId&&s.id!==expectedId)throw Error('Вызов не подтверждён сервером');
 const iceServers=ice(s.iceServers);return {id:s.id,state:s.state,...(iceServers?{iceServers}:{})};
};
export type DirectRole='caller'|'recipient';
export const validGuestInvite=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
type Config={enabled:boolean;origin?:string;publishableKey?:string;getToken:()=>string|null;getInvite?:()=>string|null;transport?:(url:string,init:RequestInit)=>Promise<Response>};
export function createDirectCallApi(cfg:Config){
 const enabled=cfg.enabled===true&&cfg.origin===SUPABASE_ORIGIN&&/^sb_publishable_[A-Za-z0-9_-]{10,250}$/.test(cfg.publishableKey??'');
 let transport=cfg.transport??((u,i)=>fetch(u,i));
 async function req(action:Action,id:string|null,payload:JsonObj={},signal?:AbortSignal):Promise<unknown>{
  if(!enabled)throw Error('Видеозвонки пока подключаются');
  const token=cfg.getToken(),invite=cfg.getInvite?.()??null;
  if(token&&invite)throw Error('Выберите один способ доступа');
  if(invite&&!validGuestInvite(invite))throw Error('Некорректное приглашение');
  if(!invite&&(!token||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token)||token.length>8192))throw Error('Войдите в кабинет или откройте приглашение');
  if(invite&&['create_invite','accept','decline','incoming','push_register','push_remove','push_status'].includes(action))throw Error('Доступно только консультанту');
  if(!(actions as readonly string[]).includes(action)||id!==null&&!uuid(id))throw Error('Некорректный вызов');
  const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,10000);
  signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
  try{
   const body=JSON.stringify({p_action:action,p_call_id:id,p_payload:payload});
   if(body.length>70000)throw Error('Слишком большое сообщение');
   const r=await transport(SUPABASE_ORIGIN+'/functions/v1/student-agency-direct-call',{method:'POST',headers:{...(invite?{'X-Direct-Call-Invite':invite}:{Authorization:'Bearer '+token}),apikey:cfg.publishableKey!,'Content-Type':'application/json',Accept:'application/json'},body,cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
   if(!r.ok||r.redirected)throw Error(r.status===401||r.status===403?'Видеозвонок доступен только участникам теста':r.status===409?'Уже есть активный вызов':r.status===429?'Слишком много попыток. Попробуйте чуть позже.':'Сервис звонков пока недоступен');
   const text=await r.text();if(text.length>1000000)throw Error('Некорректный ответ сервера');return JSON.parse(text);
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 return {
  enabled,
  async status(signal?:AbortSignal):Promise<{role:DirectRole}>{const x=obj(await req('status',null,{},signal));if(x?.role!=='caller'&&x?.role!=='recipient')throw Error('Роль звонка не подтверждена');return {role:x.role};},
  async createInvite():Promise<{token:string;expiresAt:string|number}>{const v=obj(await req('create_invite',null));if(!validGuestInvite(v?.token)||!(typeof v?.expiresAt==='string'&&Number.isFinite(Date.parse(v.expiresAt))||typeof v?.expiresAt==='number'&&Number.isFinite(v.expiresAt)))throw Error('Приглашение не подтверждено');return {token:v.token,expiresAt:v.expiresAt};},
  async pushRegister(sub:{endpoint:string;p256dh:string;auth:string}):Promise<boolean>{const r=obj(await req('push_register',null,sub));return r?.enabled===true;},
  async pushRemove():Promise<boolean>{const r=obj(await req('push_remove',null));return r?.enabled===false;},
  async pushStatus():Promise<boolean>{const r=obj(await req('push_status',null));return r?.enabled===true;},
  async publicDial():Promise<MediaSession>{if(!cfg.getInvite?.()||cfg.getToken())throw Error('Требуется гостевой доступ');const s=session(await req('public_dial',null));if(s.state!=='ringing')throw Error('Вызов не подтверждён');return s;},
  async dial():Promise<MediaSession>{const s=session(await req('dial',null));if(s.state!=='ringing')throw Error('Вызов не подтверждён');return s;},
  async incoming(signal?:AbortSignal):Promise<MediaSession[]>{const result=await req('incoming',null,{},signal);if(!Array.isArray(result)||result.length>1)throw Error('Некорректные входящие');return result.map(v=>{const s=session(v);if(s.state!=='ringing')throw Error('Некорректный входящий');return s;});},
  async call(id:string,action:string,data?:unknown):Promise<any>{
   if(!uuid(id)||!['read','accept','decline','poll','signal','connected','hangup'].includes(action))throw Error('Некорректный вызов');
   const payload=obj(data??{})??{};
   if(action==='poll'&&(!Number.isSafeInteger(payload.after)||Number(payload.after)<0))throw Error('Некорректная позиция');
   if(action==='signal'&&(!['ice','offer','answer'].includes(String(payload.type))||!obj(payload.data)))throw Error('Некорректный сигнал');
   const r=await req(action as Action,id,payload);
   if(action==='poll'){
    let last=Number(payload.after);
    if(!Array.isArray(r)||r.length>32||!r.every(v=>{const x=obj(v);if(!x||!Number.isSafeInteger(x.seq)||Number(x.seq)<=last||!['ice','offer','answer'].includes(String(x.type))||!obj(x.data))return false;last=Number(x.seq);return true;}))throw Error('Некорректные сигналы');
    return r;
   }
   if(action==='signal'){const x=obj(r);if(x?.ok!==true||!Number.isSafeInteger(x.seq))throw Error('Сигнал не подтверждён');return x;}
   return session(r,id);
  }
 };
}
const cfg={enabled:process.env.EXPO_PUBLIC_STUDENT_DIRECT_CALL_PILOT==='1',origin:process.env.EXPO_PUBLIC_STUDENT_SUPABASE_URL,publishableKey:process.env.EXPO_PUBLIC_STUDENT_SUPABASE_PUBLISHABLE_KEY};
export const directCallEnabled=cfg.enabled&&cfg.origin===SUPABASE_ORIGIN&&/^sb_publishable_[A-Za-z0-9_-]{10,250}$/.test(cfg.publishableKey??'');
export const directCallApi=(getToken:()=>string|null,getInvite?:()=>string|null)=>createDirectCallApi({...cfg,getToken,getInvite});

// Only an actual home-button press can request auto-dial. URLs cannot arm it.
let pendingHomeDial=false;
export function requestHomeDial(){pendingHomeDial=true;}
export function consumeHomeDial(){const pending=pendingHomeDial;pendingHomeDial=false;return pending;}
export function createGuestCapability(){return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');}

// A real click on the foreground banner may accept exactly one known call.
// Never read this intent from URLs, notifications, or storage.
let incomingAcceptIntent:{id:string;expires:number}|null=null;
export function requestIncomingAccept(id:string,now=Date.now()){incomingAcceptIntent=uuid(id)?{id,expires:now+30000}:null;}
export function consumeIncomingAccept(id:string,now=Date.now()){if(incomingAcceptIntent&&incomingAcceptIntent.expires<=now)incomingAcceptIntent=null;if(incomingAcceptIntent?.id!==id)return false;incomingAcceptIntent=null;return true;}
