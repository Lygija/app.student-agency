import type {SessionStorage} from "./browser-session-storage";
/**
 * Real Supabase Auth email OTP for the public shell. Auth only: no mock account,
 * CRM, Vita, booking or application calls. Closed browser pilot persists
 * a short-lived access token and rotating renewal credential for the closed pilot.
 * Authority is verified on reload/renewal. Passwords are never stored.
 */
export const STUDENT_SUPABASE_ORIGIN = 'https://nnqigzmahdxvbsnvopug.supabase.co';
export type StudentRole = 'client' | 'administrator';
export type PublicSession = Readonly<{ userId: string; email: string; role: StudentRole; expiresAt: number }>;
export type AuthState = Readonly<{ status: 'disabled' | 'guest' | 'authenticated'; session: PublicSession | null; busy: boolean; persisted?: boolean }>;
export type AuthFaultCode = 'disabled'|'busy'|'invalid_email'|'invalid_code'|'too_soon'|'expired'|'locked'|'wrong_code'|'wrong_password'|'unavailable'|'forbidden'|'not_authenticated'|'interrupted';
export class AuthFault extends Error {
  readonly code: AuthFaultCode; readonly retryInSec?: number;
  constructor(code: AuthFaultCode, retryInSec?: number) {
    super(code); this.name = 'AuthFault'; this.code=code; this.retryInSec=retryInSec;
  }
}
export type OtpConfig = Readonly<{ enabled: boolean; signupEnabled?: boolean; passwordPilot?: boolean; origin?: string; publishableKey?: string }>;
type Transport = (url: string, init?: RequestInit) => Promise<Response>;
type Challenge = { email: string; expiresAt: number; attempts: number };
const SESSION_KEY="sa-closed-admin-session-v1";
type Options = { storage?:SessionStorage; config: OtpConfig; transport?: Transport; now?: () => number; timeoutMs?: number };
const COOLDOWN = 60_000, LOCAL_CODE_TTL = 600_000, MAX_ATTEMPTS = 5;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwtPattern = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const publishablePattern = /^sb_publishable_[A-Za-z0-9_-]{10,250}$/;
type JsonObject = Record<string, unknown>;
function obj(value: unknown): JsonObject | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : null;
}
export function normalizeAuthEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= 120 && emailPattern.test(email) ? email : null;
}
export function isPublicAuthConfigured(config: OtpConfig): boolean {
  return config.enabled === true && config.origin === STUDENT_SUPABASE_ORIGIN &&
    typeof config.publishableKey === 'string' && publishablePattern.test(config.publishableKey);
}
/** Only explicit approved routes, not arbitrary paths/query/hash/deep links. */
export function safeAuthNext(value: unknown): '/cabinet'|'/info/video-consultation'|'/info/video-call' {
  return value === '/info/video-consultation' || value === '/info/video-call' ? value : '/cabinet';
}
function parseAuthority(value: unknown): {userId:string;email:string;role:StudentRole}|null {
  const x = obj(value);
  if (!x || typeof x.userId !== 'string' || !uuidPattern.test(x.userId) || typeof x.email !== 'string' ||
      (x.role !== 'client' && x.role !== 'administrator')) return null;
  const email = normalizeAuthEmail(x.email);
  return email ? {userId:x.userId,email,role:x.role} : null;
}
function parseToken(value: unknown, now: number): { token:string; userId:string; email:string; expiresAt:number } | null {
  const x = obj(value), user = obj(x?.user);
  if (!x || !user || typeof x.access_token !== 'string' || x.access_token.length > 8192 || !jwtPattern.test(x.access_token) ||
      typeof x.token_type !== 'string' || x.token_type.toLowerCase() !== 'bearer' ||
      typeof x.expires_in !== 'number' || !Number.isSafeInteger(x.expires_in) || x.expires_in <= 5 || x.expires_in > 86400 ||
      typeof user.id !== 'string' || !uuidPattern.test(user.id) || typeof user.email !== 'string') return null;
  const email = normalizeAuthEmail(user.email);
  if (!email) return null;
  let expiresAt = now + x.expires_in * 1000;
  if (typeof x.expires_at === 'number' && Number.isSafeInteger(x.expires_at)) expiresAt = Math.min(expiresAt, x.expires_at*1000);
  expiresAt -= 5000; // conservative clock/transport skew; do not extend the JWT
  return expiresAt > now ? {token:x.access_token,userId:user.id,email,expiresAt} : null;
}
export function createSupabaseOtpAuth(options: Options) {
  const enabled = isPublicAuthConfigured(options.config);
  const passwordPilot = enabled && options.config.passwordPilot === true;
  const signupEnabled = enabled && !passwordPilot && options.config.signupEnabled === true;
  const transport: Transport = options.transport ?? ((url, init) => fetch(url, init));
  const now = options.now ?? Date.now;
  const timeoutMs = options.timeoutMs ?? 15000;
  let state: AuthState = Object.freeze({status:enabled?'guest':'disabled',session:null,busy:false});
  let token: string|null = null;
  const validRefresh=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{10,512}$/.test(x);
  const maxRemember=24*60*60*1000;
  let challenge: Challenge|null = null;
  let lastRequestAt: number|null = null;
  let generation = 0;
  let expiry: ReturnType<typeof setTimeout>|null = null;
  const listeners = new Set<() => void>();
  function publish(patch: Partial<AuthState>) {
    state = Object.freeze({...state,...patch});
    for (const listener of listeners) listener();
  }
  function clearTimer() { if (expiry !== null) clearTimeout(expiry); expiry=null; }
  async function removeSaved(){try{await options.storage?.removeItem(SESSION_KEY);}catch{/* storage unavailable */}}
  async function persist(session:{expiresAt:number},access:string,refresh:unknown,until:number){if(!passwordPilot||!options.storage)return false;try{await options.storage.setItem(SESSION_KEY,JSON.stringify({access,expiresAt:session.expiresAt,savedAt:now(),...(validRefresh(refresh)?{refresh,until}:{})}));return true;}catch{return false;}}
  function expireMemory(){generation++;token=null;clearTimer();publish({status:'guest',session:null,busy:false});void restore();}
  function scheduleSession(session:PublicSession){clearTimer();expiry=setTimeout(()=>{if(state.session===session){if(passwordPilot)expireMemory();else clearLocal();}},Math.max(0,session.expiresAt-now()));}
  function clearLocal() {
    void removeSaved();
    generation++;
    token=null; challenge=null; clearTimer();
    publish({status:enabled?'guest':'disabled',session:null,busy:false,persisted:false});
  }
  function current(): string|null {
    if (!token || !state.session) return null;
    if (now() >= state.session.expiresAt) { if(passwordPilot)expireMemory();else clearLocal(); return null; }
    return token;
  }
  function start(): number {
    if (!enabled) throw new AuthFault('disabled');
    if (state.busy) throw new AuthFault('busy');
    const g=++generation; publish({busy:true}); return g;
  }
  function assertCurrent(g:number) { if (g!==generation) throw new AuthFault('interrupted'); }
  function finish(g:number) { if (g===generation) publish({busy:false}); }
  async function call(path: '/auth/v1/token?grant_type=password'|'/auth/v1/token?grant_type=refresh_token'|'/auth/v1/user'|'/auth/v1/otp'|'/auth/v1/verify'|'/auth/v1/logout?scope=local'|'/functions/v1/student-agency-auth-role', method:'POST'|'GET', body?: JsonObject, authToken?:string): Promise<{ok:boolean;status:number;payload:unknown}> {
    if (!enabled) throw new AuthFault('disabled');
    const controller = new AbortController();
    const timer=setTimeout(()=>controller.abort(),timeoutMs);
    try {
      const headers:Record<string,string> = { apikey: options.config.publishableKey!, Accept:'application/json' };
      if (body !== undefined) headers['Content-Type']='application/json';
      if (authToken) headers.Authorization='Bearer '+authToken;
      const response=await transport(STUDENT_SUPABASE_ORIGIN+path,{
        method,headers,body:body===undefined?undefined:JSON.stringify(body),
        credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
      });
      if (response.redirected) throw new AuthFault('unavailable');
      const text=await response.text();
      if (text.length>131072) throw new AuthFault('unavailable');
      let payload:unknown=null;
      try { payload=text?JSON.parse(text):null; } catch { /* malformed responses fail at caller validation */ }
      return {ok:response.ok,status:response.status,payload};
    } catch (e) {
      if (e instanceof AuthFault) throw e;
      throw new AuthFault('unavailable');
    } finally { clearTimeout(timer); }
  }
  async function getAuthority(authToken:string) {
    const response=await call(passwordPilot?'/auth/v1/user':'/functions/v1/student-agency-auth-role','GET',undefined,authToken);
    if(passwordPilot) {
      if(!response.ok) throw new AuthFault(response.status===401||response.status===403?'forbidden':'unavailable');
      const u=obj(response.payload), metadata=obj(u?.app_metadata);
      if(!u||u.role!=='authenticated'||u.is_anonymous===true||u.deleted_at!=null||
         (typeof u.banned_until==='string'&&Date.parse(u.banned_until)>now())||
         typeof u.email_confirmed_at!=='string'||!Number.isFinite(Date.parse(u.email_confirmed_at))||
         metadata?.student_agency_role!=='administrator') throw new AuthFault('forbidden');
      const actor=parseAuthority({userId:u.id,email:u.email,role:metadata.student_agency_role});
      if(!actor) throw new AuthFault('forbidden');
      return actor;
    }
    if (!response.ok) throw new AuthFault(response.status===401||response.status===403?'forbidden':'unavailable');
    const identity=parseAuthority(response.payload);
    if (!identity) throw new AuthFault('forbidden');
    return identity;
  }
  async function requestOtp(input:string, mode:'login'|'register'):Promise<{resendInSec:number;email:string}> {
    const email=normalizeAuthEmail(input);
    if (!email) throw new AuthFault('invalid_email');
    if (!enabled || passwordPilot || (mode==='register'&&!signupEnabled)) throw new AuthFault('disabled');
    if (state.session) throw new AuthFault('busy');
    if (state.busy) throw new AuthFault('busy');
    const remaining=lastRequestAt===null?0:Math.ceil((lastRequestAt+COOLDOWN-now())/1000);
    if (remaining>0) throw new AuthFault('too_soon',remaining);
    const g=start(); lastRequestAt=now(); challenge=null;
    try {
      const response=await call('/auth/v1/otp','POST',{email,create_user:mode==='register'});
      assertCurrent(g);
      if (!response.ok) {
        const err=obj(response.payload); assertCurrent(g);
        const reason=typeof err?.error_code==='string'?err.error_code:typeof err?.code==='string'?err.code:'';
        if (response.status===429 || reason==='over_email_send_rate_limit') throw new AuthFault('too_soon',60);
        // Keep the screen intentionally generic for pre-provisioned/unknown accounts;
        // never claim that a message was actually delivered.
        if (!['user_not_found','signup_disabled','otp_disabled'].includes(reason)) throw new AuthFault('unavailable');
      }
      challenge={email,expiresAt:now()+LOCAL_CODE_TTL,attempts:0};
      return {resendInSec:60,email};
    } finally { finish(g); }
  }
  async function verifyCode(input:string,code:string):Promise<PublicSession> {
    const email=normalizeAuthEmail(input);
    if (!email || !/^\d{6}$/.test(code)) throw new AuthFault('invalid_code');
    if (!enabled || passwordPilot) throw new AuthFault('disabled');
    if (state.session || state.busy) throw new AuthFault('busy');
    if (!challenge || challenge.email!==email || now()>=challenge.expiresAt) throw new AuthFault('expired');
    if (challenge.attempts>=MAX_ATTEMPTS) throw new AuthFault('locked');
    const g=start(); challenge.attempts++;
    let returnedToken:string|null=null;
    try {
      const response=await call('/auth/v1/verify','POST',{email,token:code,type:'email'});
      assertCurrent(g);
      if (!response.ok) {
        const err=obj(response.payload); assertCurrent(g);
        const reason=typeof err?.error_code==='string'?err.error_code:typeof err?.code==='string'?err.code:'';
        if (response.status===429) throw new AuthFault('locked');
        // Supabase's otp_expired can mean invalid or expired; do not invent detail.
        if (response.status===400||response.status===401||response.status===403||response.status===422||reason==='otp_expired') {
          throw new AuthFault(challenge.attempts>=MAX_ATTEMPTS?'locked':'wrong_code');
        }
        throw new AuthFault('unavailable');
      }
      const verified=parseToken(response.payload,now()); assertCurrent(g);
      if (!verified || verified.email!==email) throw new AuthFault('forbidden');
      returnedToken=verified.token;
      const identity=await getAuthority(verified.token);
      assertCurrent(g);
      if (identity.userId!==verified.userId || identity.email!==email || now()>=verified.expiresAt) throw new AuthFault('forbidden');
      const session=Object.freeze({...identity,expiresAt:verified.expiresAt});
      token=verified.token; returnedToken=null; challenge=null; clearTimer();
      expiry=setTimeout(()=>{if(state.session===session) clearLocal();},Math.max(0,session.expiresAt-now()));
      publish({status:'authenticated',session});
      return session;
    } catch(e) {
      // If OTP was redeemed but the independent authority failed, never expose a
      // token or establish a session. Revoke that token locally if possible.
      if (returnedToken) {
        void call('/auth/v1/logout?scope=local','POST',undefined,returnedToken).catch(()=>undefined);
        if (g===generation) challenge=null;
      }
      throw e;
    } finally { finish(g); }
  }
  async function signInPassword(input:string,password:string):Promise<PublicSession> {
    if(!passwordPilot) throw new AuthFault('disabled');
    const email=normalizeAuthEmail(input);
    if(!email) throw new AuthFault('invalid_email');
    if(!password||password.length>256) throw new AuthFault('wrong_password');
    if(state.session||state.busy) throw new AuthFault('busy');
    const g=start(); let returnedToken:string|null=null;
    try {
      const response=await call('/auth/v1/token?grant_type=password','POST',{email,password});
      assertCurrent(g);
      if(!response.ok){
        if(response.status===429) throw new AuthFault('too_soon',60);
        if([400,401,403,422].includes(response.status)) throw new AuthFault('wrong_password');
        throw new AuthFault('unavailable');
      }
      const verified=parseToken(response.payload,now());
      if(!verified || verified.email!==email) throw new AuthFault('forbidden');
      returnedToken=verified.token;
      const identity=await getAuthority(verified.token);
      assertCurrent(g);
      if(identity.userId!==verified.userId||identity.email!==email||identity.role!=='administrator'||now()>=verified.expiresAt) throw new AuthFault('forbidden');
      const session=Object.freeze({...identity,expiresAt:verified.expiresAt});
      token=verified.token; returnedToken=null; clearTimer();
      const persisted=await persist(session,verified.token,obj(response.payload)?.refresh_token,now()+maxRemember);assertCurrent(g);
      scheduleSession(session);
      publish({status:'authenticated',session,persisted});
      return session;
    }catch(e){
      if(returnedToken) void call('/auth/v1/logout?scope=local','POST',undefined,returnedToken).catch(()=>undefined);
      throw e;
    }finally{finish(g);}
  }
  async function restore():Promise<PublicSession|null>{
    if(!passwordPilot||!options.storage||state.session||state.busy)return null;
    const g=start();
    const recover=async()=>{
      let saved:JsonObject|null=null;
      try{saved=obj(JSON.parse(await options.storage!.getItem(SESSION_KEY)??'null'));}catch{return null;}
      assertCurrent(g);if(!saved)return null;
      let access=saved.access, expiresAt=saved.expiresAt;
      const until=typeof saved.until==='number'&&Number.isSafeInteger(saved.until)?saved.until:0;
      if(typeof access!=='string'||access.length>8192||!jwtPattern.test(access)||typeof expiresAt!=='number'||!Number.isSafeInteger(expiresAt)||expiresAt>now()+86400000){await removeSaved();return null;}
      if(expiresAt<=now()){
        if(!validRefresh(saved.refresh)||until<=now()||until>now()+maxRemember){await removeSaved();return null;}
        const response=await call('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:saved.refresh});
        assertCurrent(g);
        if(!response.ok){if([400,401,403,422].includes(response.status))await removeSaved();return null;}
        const verified=parseToken(response.payload,now());
        if(!verified){await removeSaved();return null;}
        // Persist the rotated credential before checking authority. A transient
        // network failure must not lose the only valid renewal credential.
        const persisted=await persist(verified,verified.token,obj(response.payload)?.refresh_token,until);assertCurrent(g);
        const identity=await getAuthority(verified.token);assertCurrent(g);
        if(identity.role!=='administrator'||identity.userId!==verified.userId||identity.email!==verified.email){await removeSaved();return null;}
        const session=Object.freeze({...identity,expiresAt:verified.expiresAt});
        token=verified.token;scheduleSession(session);publish({status:'authenticated',session,persisted});return session;
      }
      const identity=await getAuthority(access);assertCurrent(g);
      if(identity.role!=='administrator'||expiresAt<=now()){clearLocal();return null;}
      const session=Object.freeze({...identity,expiresAt});
      token=access;scheduleSession(session);publish({status:'authenticated',session,persisted:true});return session;
    };
    try{return await (options.storage.withLock?options.storage.withLock(recover):recover());}
    catch(e){if(g===generation&&e instanceof AuthFault&&e.code==='forbidden')clearLocal();return null;}
    finally{finish(g);}
  }
  async function revalidate():Promise<PublicSession|null> {
    const currentToken=current(), existing=state.session;
    if (!currentToken || !existing) return null;
    if (state.busy) return null;
    const g=start();
    try {
      const identity=await getAuthority(currentToken);
      assertCurrent(g);
      if (identity.userId!==existing.userId || identity.email!==existing.email || identity.role!==existing.role || now()>=existing.expiresAt) {
        clearLocal(); return null;
      }
      return existing;
    } catch(e) {
      if(g===generation&&e instanceof AuthFault&&e.code==='forbidden')clearLocal();
      return null;
    } finally { finish(g); }
  }
  async function signOut():Promise<void> {
    const old=token; clearLocal(); await removeSaved(); // immediate even if offline or server times out
    if (old) { try { await call('/auth/v1/logout?scope=local','POST',undefined,old); } catch { /* local access already removed */ } }
  }
  return {
    enabled, signupEnabled, passwordPilot, signInPassword, requestCode:(email:string)=>requestOtp(email,'login'),
    registerCode:(email:string)=>requestOtp(email,'register'), verifyCode, signOut, revalidate, restore,
    getAccessToken:current,
    getSnapshot:()=>state,
    subscribe(listener:()=>void) { listeners.add(listener); return ()=>{listeners.delete(listener);}; },
    dispose() { clearTimer(); token=null; challenge=null; generation++; state=Object.freeze({status:enabled?'guest':'disabled',session:null,busy:false}); listeners.clear(); },
  };
}
export type PublicAuth = ReturnType<typeof createSupabaseOtpAuth>;
