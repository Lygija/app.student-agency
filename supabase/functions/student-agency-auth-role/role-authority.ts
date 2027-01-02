// Shared role authority. A token must be verified by the project's Auth server.
// No service-role key, no trust in user_metadata or client claims/role parameters.
export const PROJECT_ORIGIN='https://nnqigzmahdxvbsnvopug.supabase.co';
export type StudentRole='client'|'administrator';
export type VerifiedActor=Readonly<{userId:string;email:string;role:StudentRole}>;
export type RoleConfig={origin:string;publishableKey:string;allowedWebOrigins:readonly string[];selfRegistrationEnabled?:boolean};
type Transport=(url:string,init?:RequestInit)=>Promise<Response>;
type JsonObject=Record<string,unknown>;
const obj=(x:unknown):JsonObject|null=>x!==null&&typeof x==='object'&&!Array.isArray(x)?x as JsonObject:null;
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwtPattern=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const publishablePattern=/^sb_publishable_[A-Za-z0-9_-]{10,250}$/;
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export class RoleAuthError extends Error {
  readonly status:401|403|503;
  constructor(status:401|403|503){super('role_authority_failed');this.name='RoleAuthError';this.status=status;}
}
function validOrigin(value:string):boolean {
  try {const u=new URL(value); return u.protocol==='https:'&&u.origin===value&&!u.username&&!u.password;} catch {return false;}
}
export function configReady(config:RoleConfig):boolean {
  return config.origin===PROJECT_ORIGIN&&publishablePattern.test(config.publishableKey)&&config.allowedWebOrigins.every(validOrigin);
}
/** Call on EVERY protected operation on the server. Compare ownership from
 * returned userId; role display in app is not authorization. */
export async function requireStudentAgencyRole(request:Request,config:RoleConfig,
  allowedRoles:readonly StudentRole[],transport:Transport=fetch):Promise<VerifiedActor>{
  if(!configReady(config)) throw new RoleAuthError(503);
  const authorization=request.headers.get('authorization')??'';
  const m=authorization.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i);
  const token=m?.[1];
  if(!token||token.length>8192||!jwtPattern.test(token)) throw new RoleAuthError(401);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  let u:JsonObject|null=null;
  try {
    const response=await transport(PROJECT_ORIGIN+'/auth/v1/user',{
      method:'GET',headers:{apikey:config.publishableKey,Authorization:'Bearer '+token,Accept:'application/json'},
      signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',
    });
    if(response.redirected) throw new RoleAuthError(503);
    if(!response.ok) throw new RoleAuthError(response.status===401||response.status===403?401:503);
    const text=await response.text();
    if(text.length>131072) throw new RoleAuthError(503);
    u=obj(JSON.parse(text));
  } catch(e) {if(e instanceof RoleAuthError) throw e; throw new RoleAuthError(503);}
  finally{clearTimeout(timer);}
  // Supabase's verified user object is authoritative. Never decode a client
  // token or use user_metadata/email to elevate role.
  if(!u||typeof u.id!=='string'||!uuidPattern.test(u.id)||u.role!=='authenticated'||
    u.is_anonymous===true||u.deleted_at!=null||(typeof u.banned_until==='string'&&Date.parse(u.banned_until)>Date.now())||typeof u.email!=='string'||typeof u.email_confirmed_at!=='string'||!Number.isFinite(Date.parse(u.email_confirmed_at)))
    throw new RoleAuthError(403);
  const email=u.email.trim().toLowerCase();
  if(email.length>120||!emailPattern.test(email)) throw new RoleAuthError(403);
  const metadata=obj(u.app_metadata);
  // Public signup is an explicitly approved separate server setting. If enabled,
  // only an email-provider account with confirmed email and no explicit role
  // may default to client. Unknown explicit roles remain denied, never elevated.
  const hasRole=metadata!==null&&Object.prototype.hasOwnProperty.call(metadata,'student_agency_role');
  const emailProvider=metadata?.provider==='email'&&Array.isArray(metadata.providers)&&metadata.providers.length===1&&metadata.providers[0]==='email';
  const role=hasRole?metadata!.student_agency_role:config.selfRegistrationEnabled===true&&emailProvider?'client':undefined;
  if((role!=='client'&&role!=='administrator')||!allowedRoles.includes(role)) throw new RoleAuthError(403);
  return Object.freeze({userId:u.id,email,role});
}
function responseHeaders(origin:string|null,config:RoleConfig):Headers {
  const h=new Headers({'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Vary':'Origin'});
  if(origin&&config.allowedWebOrigins.includes(origin)&&validOrigin(origin)){
    h.set('Access-Control-Allow-Origin',origin);
    h.set('Access-Control-Allow-Methods','GET, OPTIONS');
    h.set('Access-Control-Allow-Headers','authorization, apikey, content-type');
    h.set('Access-Control-Max-Age','600');
  }
  return h;
}
/** Read-only endpoint solely to establish the client's displayed identity. No
 * administrative actions or account/session writes are implemented here. */
export function createRoleHandler(config:RoleConfig,transport:Transport=fetch){
  return async(request:Request):Promise<Response>=>{
    const origin=request.headers.get('origin');
    const headers=responseHeaders(origin,config);
    const send=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
    if(!configReady(config)) return send(503,{error:'unavailable'});
    if(origin&&!headers.has('Access-Control-Allow-Origin')) return send(403,{error:'forbidden'});
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
    if(request.method!=='GET') {headers.set('Allow','GET, OPTIONS');return send(405,{error:'method_not_allowed'});}
    try {
      const actor=await requireStudentAgencyRole(request,config,['client','administrator'],transport);
      return send(200,actor);
    }catch(e){const status=e instanceof RoleAuthError?e.status:503;return send(status,{error:status===401?'unauthenticated':status===403?'forbidden':'unavailable'});}
  };
}
