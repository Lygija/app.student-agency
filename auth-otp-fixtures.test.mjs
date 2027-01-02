import test from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseOtpAuth, STUDENT_SUPABASE_ORIGIN, safeAuthNext, AuthFault } from './apps/mobile/src/services/supabase-otp.ts';
import { createRoleHandler, requireStudentAgencyRole, RoleAuthError } from './supabase/functions/student-agency-auth-role/role-authority.ts';

const id='11111111-2222-4333-8444-555555555555',other='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
const email='client@example.invalid',key='sb_publishable_SYNTHETIC_0000000000';
const jwt='synthetic.header.payload';
const roleConfig={origin:STUDENT_SUPABASE_ORIGIN,publishableKey:key,allowedWebOrigins:['https://app.example.invalid']};
const config={enabled:true,origin:STUDENT_SUPABASE_ORIGIN,publishableKey:key};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
function authUser(overrides={}){return {id,email,role:'authenticated',email_confirmed_at:'2027-01-02T00:00:00Z',is_anonymous:false,app_metadata:{student_agency_role:'client'},user_metadata:{student_agency_role:'administrator'},...overrides};}
function verified(overrides={}){return {access_token:jwt,refresh_token:'NEVER_STORE_REFRESH',token_type:'bearer',expires_in:3600,user:{id,email},...overrides};}
function roleIdentity(overrides={}){return {userId:id,email,role:'client',...overrides};}
function setup(t, overrides={}){
  const calls=[];let now=1_800_000_000_000;let handler=(path,init)=>path==='/auth/v1/otp'?json({}):path==='/auth/v1/verify'?json(verified()):path==='/functions/v1/student-agency-auth-role'?json(roleIdentity()):new Response(null,{status:204});
  const auth=createSupabaseOtpAuth({config,now:()=>now,transport:async(url,init)=>{assert.ok(url.startsWith(STUDENT_SUPABASE_ORIGIN));const path=url.slice(STUDENT_SUPABASE_ORIGIN.length);calls.push({path,init});return await handler(path,init);},...overrides});
  t.after(()=>auth.dispose());
  return {auth,calls,advance:(ms)=>now+=ms,setHandler:f=>{handler=f;}};
}
const fault=code=>e=>e instanceof AuthFault&&e.code===code;
const roleFault=status=>e=>e instanceof RoleAuthError&&e.status===status;
async function signin(x){await x.auth.requestCode(email);return x.auth.verifyCode(email,'123456');}
function request(token=jwt,origin,method='GET'){const headers={};if(token)headers.Authorization='Bearer '+token;if(origin)headers.Origin=origin;return new Request('https://function.example.invalid/role?role=administrator',{method,headers});}
function roleTransport(user=authUser(),status=200){return async(url,init)=>{assert.equal(url,STUDENT_SUPABASE_ORIGIN+'/auth/v1/user');assert.equal(init.method,'GET');assert.equal(init.headers.apikey,key);assert.equal(init.headers.Authorization,'Bearer '+jwt);return json(user,status);};}

test('disabled by default; wrong origin and secret keys fail closed',async t=>{
  for(const cfg of [{...config,enabled:false},{...config,origin:'https://evil.example.invalid'},{...config,publishableKey:'sb_secret_SYNTHETIC_00000000'},{...config,publishableKey:undefined},{...config,origin:STUDENT_SUPABASE_ORIGIN+'/evil'}]){
    let calls=0;const a=createSupabaseOtpAuth({config:cfg,transport:async()=>{calls++;return json({});}});t.after(()=>a.dispose());
    assert.equal(a.enabled,false);assert.equal(a.getSnapshot().status,'disabled');await assert.rejects(a.requestCode(email),fault('disabled'));assert.equal(calls,0);
  }
});
test('post-login route is exact allowlist only',()=>{for(const bad of ['//evil.invalid','https://evil.invalid','/admin','/info/video-consultation?role=administrator','/info/video-consultation#x','/info/video-consultation/','/\\evil','/link',['/cabinet'],null])assert.equal(safeAuthNext(bad),'/cabinet');assert.equal(safeAuthNext('/info/video-consultation'),'/info/video-consultation');assert.equal(safeAuthNext('/cabinet'),'/cabinet');});
test('invalid email or unrequested code does not contact network',async t=>{const x=setup(t);await assert.rejects(x.auth.requestCode('not an email'),fault('invalid_email'));await assert.rejects(x.auth.verifyCode(email,'123456'),fault('expired'));assert.equal(x.calls.length,0);});
test('OTP call is real GoTrue route, normalized and create_user false',async t=>{const x=setup(t);assert.deepEqual(await x.auth.requestCode('  CLIENT@EXAMPLE.INVALID '),{email,resendInSec:60});const c=x.calls[0];assert.equal(c.path,'/auth/v1/otp');assert.equal(c.init.method,'POST');assert.deepEqual(JSON.parse(c.init.body),{email,create_user:false});assert.equal(c.init.headers.apikey,key);assert.equal(c.init.headers.Authorization,undefined);assert.equal(c.init.redirect,'error');assert.equal(x.auth.getSnapshot().session,null);});
test('cooldown blocks resend before 60s and is not reset by signout',async t=>{const x=setup(t);await x.auth.requestCode(email);await x.auth.signOut();await assert.rejects(x.auth.requestCode(email),fault('too_soon'));x.advance(60000);await x.auth.requestCode(email);assert.equal(x.calls.length,2);});
test('network uncertainty keeps cooldown and never retries email',async t=>{const x=setup(t);x.setHandler(()=>{throw Error('network');});await assert.rejects(x.auth.requestCode(email),fault('unavailable'));await assert.rejects(x.auth.requestCode(email),fault('too_soon'));assert.equal(x.calls.length,1);});
test('unprovisioned account does not disclose membership in app flow',async t=>{const x=setup(t);x.setHandler(p=>p==='/auth/v1/otp'?json({error_code:'user_not_found'},422):json({error_code:'otp_expired'},403));assert.deepEqual(await x.auth.requestCode(email),{email,resendInSec:60});await assert.rejects(x.auth.verifyCode(email,'123456'),fault('wrong_code'));assert.equal(x.auth.getSnapshot().session,null);});
test('server rate limit blocks sending',async t=>{const x=setup(t);x.setHandler(()=>json({error_code:'over_email_send_rate_limit'},429));await assert.rejects(x.auth.requestCode(email),fault('too_soon'));assert.equal(x.auth.getSnapshot().session,null);});
test('valid OTP plus server identity creates client session without token in state',async t=>{const x=setup(t);const s=await signin(x);assert.deepEqual(s,{userId:id,email,role:'client',expiresAt:1_800_003_595_000});assert.equal(x.auth.getAccessToken(),jwt);assert.equal(x.auth.getSnapshot().status,'authenticated');assert.equal(Object.isFrozen(s),true);assert.ok(!JSON.stringify(x.auth.getSnapshot()).includes(jwt));assert.ok(!JSON.stringify(x.auth.getSnapshot()).includes('NEVER_STORE_REFRESH'));assert.deepEqual(x.calls.map(c=>c.path),['/auth/v1/otp','/auth/v1/verify','/functions/v1/student-agency-auth-role']);assert.deepEqual(JSON.parse(x.calls[1].init.body),{email,token:'123456',type:'email'});assert.equal(x.calls[2].init.headers.Authorization,'Bearer '+jwt);});
test('challenge is bound to original email and six digits',async t=>{const x=setup(t);await x.auth.requestCode(email);await assert.rejects(x.auth.verifyCode('other@example.invalid','123456'),fault('expired'));await assert.rejects(x.auth.verifyCode(email,'12345'),fault('invalid_code'));assert.equal(x.calls.length,1);});
test('local challenge expires after ten minutes, no verify sent',async t=>{const x=setup(t);await x.auth.requestCode(email);x.advance(600000);await assert.rejects(x.auth.verifyCode(email,'123456'),fault('expired'));assert.equal(x.calls.length,1);});
test('five invalid attempts lock locally and sixth is not sent',async t=>{const x=setup(t);x.setHandler(p=>p==='/auth/v1/otp'?json({}):json({error_code:'otp_expired'},403));await x.auth.requestCode(email);for(let i=0;i<4;i++)await assert.rejects(x.auth.verifyCode(email,'123456'),fault('wrong_code'));await assert.rejects(x.auth.verifyCode(email,'123456'),fault('locked'));await assert.rejects(x.auth.verifyCode(email,'123456'),fault('locked'));assert.equal(x.calls.filter(c=>c.path==='/auth/v1/verify').length,5);});
test('malformed verify token or mismatched email does not establish session',async t=>{for(const invalid of [{...verified(),access_token:'not-a-jwt'},{...verified(),expires_in:0},{...verified(),user:{id,email:'other@example.invalid'}},{...verified(),token_type:'unknown'}]){const x=setup(t);x.setHandler(p=>p==='/auth/v1/otp'?json({}):json(invalid));await assert.rejects(signin(x),fault('forbidden'));assert.equal(x.auth.getAccessToken(),null);assert.equal(x.calls.length,2);}});
test('role endpoint error or wrong subject or unknown role fails closed and never exposes JWT',async t=>{for(const response of [()=>json({},503),()=>json({},403),()=>json(roleIdentity({userId:other})),()=>json(roleIdentity({email:'other@example.invalid'})),()=>json(roleIdentity({role:'superadmin'})),()=>json({role:'administrator'})]){const x=setup(t);x.setHandler(p=>p==='/auth/v1/otp'?json({}):p==='/auth/v1/verify'?json(verified()):p==='/functions/v1/student-agency-auth-role'?response():new Response(null,{status:204}));await assert.rejects(signin(x));assert.equal(x.auth.getAccessToken(),null);assert.equal(x.auth.getSnapshot().session,null);assert.ok(x.calls.some(c=>c.path==='/auth/v1/logout?scope=local'));}});
test('fresh server administrator role is accepted only from authority response',async t=>{const x=setup(t);x.setHandler(p=>p==='/auth/v1/otp'?json({}):p==='/auth/v1/verify'?json(verified()):json(roleIdentity({role:'administrator'})));assert.equal((await signin(x)).role,'administrator');});
test('OTP verify is not re-sent after successful redemption',async t=>{const x=setup(t);await signin(x);await assert.rejects(x.auth.verifyCode(email,'123456'),fault('busy'));assert.equal(x.calls.filter(c=>c.path==='/auth/v1/verify').length,1);});
test('duplicate in-flight request blocked before second email',async t=>{const x=setup(t);let release;const block=new Promise(resolve=>{release=resolve;});x.setHandler(()=>block);const first=x.auth.requestCode(email);await assert.rejects(x.auth.requestCode(email),fault('busy'));release(json({}));await first;assert.equal(x.calls.length,1);});
test('signout during role lookup cannot resurrect session',async t=>{const x=setup(t);let release;const wait=new Promise(resolve=>{release=resolve;});let entered;const seen=new Promise(resolve=>{entered=resolve;});x.setHandler(p=>p==='/auth/v1/otp'?json({}):p==='/auth/v1/verify'?json(verified()):p==='/functions/v1/student-agency-auth-role'?(entered(),wait):new Response(null,{status:204}));await x.auth.requestCode(email);const pending=x.auth.verifyCode(email,'123456');await seen;await x.auth.signOut();release(json(roleIdentity()));await assert.rejects(pending,fault('interrupted'));assert.equal(x.auth.getAccessToken(),null);});
test('expiry and explicit signout clear token, including when logout fails',async t=>{const x=setup(t);await signin(x);x.advance(3_600_000);assert.equal(x.auth.getAccessToken(),null);assert.equal(x.auth.getSnapshot().status,'guest');const y=setup(t);await signin(y);y.setHandler(()=>{throw Error('offline');});await y.auth.signOut();assert.equal(y.auth.getSnapshot().session,null);assert.equal(y.auth.getAccessToken(),null);assert.ok(y.calls.some(c=>c.path==='/auth/v1/logout?scope=local'));});
test('revalidate checks server again, role change/denial removes old session',async t=>{for(const r of [()=>json(roleIdentity({role:'administrator'})),()=>json({},403),()=>json(roleIdentity({userId:other})),()=>json({},503)]){const x=setup(t);await signin(x);x.setHandler(()=>r());assert.equal(await x.auth.revalidate(),null);assert.equal(x.auth.getAccessToken(),null);}});
test('revalidate same server actor retains identity, no stale client role assumption',async t=>{const x=setup(t);const original=await signin(x);assert.deepEqual(await x.auth.revalidate(),original);assert.equal(x.calls.filter(c=>c.path==='/functions/v1/student-agency-auth-role').length,2);});

test('server denies no bearer/malformed bearer before upstream',async()=>{let calls=0;const upstream=async()=>{calls++;return json(authUser());};const h=createRoleHandler(roleConfig,upstream);assert.equal((await h(request(''))).status,401);assert.equal((await h(request('bad'))).status,401);assert.equal(calls,0);});
test('server uses app_metadata only; user_metadata administrator cannot elevate client',async()=>{const h=createRoleHandler(roleConfig,roleTransport());const r=await h(request(jwt,'https://app.example.invalid'));assert.equal(r.status,200);assert.deepEqual(await r.json(),roleIdentity());assert.equal(r.headers.get('Cache-Control'),'no-store');assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://app.example.invalid');await assert.rejects(requireStudentAgencyRole(request(),roleConfig,['administrator'],roleTransport()),roleFault(403));});
test('server accepts administrator only when trusted app_metadata says it',async()=>{const u=authUser({app_metadata:{student_agency_role:'administrator'},user_metadata:{student_agency_role:'client'}});assert.equal((await requireStudentAgencyRole(request(),roleConfig,['administrator'],roleTransport(u))).role,'administrator');await assert.rejects(requireStudentAgencyRole(request(),roleConfig,['client'],roleTransport(u)),roleFault(403));});
test('server denies missing/unknown role, fake role in user metadata, anonymous, unconfirmed and invalid user',async()=>{for(const u of [authUser({app_metadata:{}}),authUser({app_metadata:{student_agency_role:'admin'}}),authUser({app_metadata:null}),authUser({is_anonymous:true}),authUser({email_confirmed_at:null}),authUser({role:'service_role'}),authUser({id:'invalid'}),authUser({email:'invalid'})]){const r=await createRoleHandler(roleConfig,roleTransport(u))(request());assert.equal(r.status,403);assert.deepEqual(await r.json(),{error:'forbidden'});}});
test('server verifies token upstream, does not trust JWT on its own',async()=>{assert.equal((await createRoleHandler(roleConfig,roleTransport({},401))(request())).status,401);assert.equal((await createRoleHandler(roleConfig,roleTransport({},500))(request())).status,503);assert.equal((await createRoleHandler(roleConfig,async()=>{throw Error('network');})(request())).status,503);});
test('server CORS preflight exact allowlist and invalid methods do not call upstream',async()=>{let n=0;const h=createRoleHandler(roleConfig,async()=>{n++;return json(authUser());});let r=await h(request('', 'https://app.example.invalid','OPTIONS'));assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://app.example.invalid');r=await h(request('', 'https://evil.invalid','OPTIONS'));assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);r=await h(request(jwt,undefined,'POST'));assert.equal(r.status,405);assert.equal(n,0);});
test('server invalid config cannot cause forwarding of credentials to wrong project',async()=>{let n=0;for(const c of [{...roleConfig,origin:'https://evil.invalid'},{...roleConfig,publishableKey:'sb_secret_xxx'},{...roleConfig,allowedWebOrigins:['*']}])assert.equal((await createRoleHandler(c,async()=>{n++;return json(authUser());})(request())).status,503);assert.equal(n,0);});
test('full mocked OTP plus production authority composition, no mock service',async t=>{let roleCalls=0;const h=createRoleHandler(roleConfig,async(url,init)=>{roleCalls++;return await roleTransport()(url,init);});const x=setup(t);x.setHandler((p,i)=>p==='/auth/v1/otp'?json({}):p==='/auth/v1/verify'?json(verified()):h(new Request('https://function.example.invalid/role',{method:'GET',headers:i.headers})));assert.equal((await signin(x)).userId,id);assert.equal(roleCalls,1);});

test('registration is separately disabled by default; normal sign-in still works',async t=>{
  const x=setup(t);assert.equal(x.auth.signupEnabled,false);await assert.rejects(x.auth.registerCode(email),fault('disabled'));assert.equal(x.calls.length,0);
  await x.auth.requestCode(email);assert.equal(JSON.parse(x.calls[0].init.body).create_user,false);
});
test('explicit registerCode is the only client route that requests account creation; no role input',async t=>{
  const x=setup(t,{config:{...config,signupEnabled:true}});assert.equal(x.auth.signupEnabled,true);await x.auth.registerCode(email);
  assert.equal(x.calls[0].path,'/auth/v1/otp');assert.deepEqual(JSON.parse(x.calls[0].init.body),{email,create_user:true});
  const identity=await x.auth.verifyCode(email,'123456');assert.equal(identity.role,'client');
  assert.equal(x.auth.getSnapshot().session.role,'client');assert.deepEqual(JSON.parse(x.calls[1].init.body),{email,token:'123456',type:'email'});
});
test('public registration shares cooldown and cannot send a second OTP automatically',async t=>{
  const x=setup(t,{config:{...config,signupEnabled:true}});await x.auth.requestCode(email);
  await assert.rejects(x.auth.registerCode(email),fault('too_soon'));assert.equal(x.calls.length,1);
  x.advance(60000);await x.auth.registerCode(email);assert.deepEqual(x.calls.map(c=>JSON.parse(c.init.body).create_user),[false,true]);
});
test('verified email account with no role is denied until server self-registration flag approved',async()=>{
  const u=authUser({app_metadata:{provider:'email',providers:['email']},user_metadata:{student_agency_role:'administrator'}});
  await assert.rejects(requireStudentAgencyRole(request(),roleConfig,['client','administrator'],roleTransport(u)),roleFault(403));
  const signup={...roleConfig,selfRegistrationEnabled:true};
  assert.equal((await requireStudentAgencyRole(request(),signup,['client','administrator'],roleTransport(u))).role,'client');
  await assert.rejects(requireStudentAgencyRole(request(),signup,['administrator'],roleTransport(u)),roleFault(403));
});
test('signup flag never grants admin, explicit invalid role remains denied and non-email accounts cannot default',async()=>{
  const signup={...roleConfig,selfRegistrationEnabled:true};
  for(const meta of [{provider:'google',providers:['google']},{provider:'email',providers:['email','google']},{provider:'email'},{provider:'email',providers:['email'],student_agency_role:'admin'},{provider:'email',providers:['email'],student_agency_role:null},{}])await assert.rejects(requireStudentAgencyRole(request(),signup,['client','administrator'],roleTransport(authUser({app_metadata:meta}))),roleFault(403));
  const granted=authUser({app_metadata:{provider:'email',providers:['email'],student_agency_role:'administrator'}});
  assert.equal((await requireStudentAgencyRole(request(),signup,['administrator'],roleTransport(granted))).role,'administrator');
});
test('default client denies unconfirmed/banned/deleted account despite public signup flag',async()=>{
  const signup={...roleConfig,selfRegistrationEnabled:true};
  const base={app_metadata:{provider:'email',providers:['email']}};
  for(const u of [authUser({...base,email_confirmed_at:null}),authUser({...base,banned_until:'2999-01-01T00:00:00Z'}),authUser({...base,deleted_at:'2027-01-02T00:00:00Z'})])await assert.rejects(requireStudentAgencyRole(request(),signup,['client'],roleTransport(u)),roleFault(403));
});
test('new registration end-to-end fixture default client, subsequent server grant forces fresh login',async t=>{
  let role='client';
  const u=()=>authUser({app_metadata:role==='client'?{provider:'email',providers:['email']}:{provider:'email',providers:['email'],student_agency_role:'administrator'}});
  const server=createRoleHandler({...roleConfig,selfRegistrationEnabled:true},(url,init)=>roleTransport(u())(url,init));
  const x=setup(t,{config:{...config,signupEnabled:true}});
  x.setHandler((p,i)=>p==='/auth/v1/otp'?json({}):p==='/auth/v1/verify'?json(verified()):p==='/functions/v1/student-agency-auth-role'?server(new Request('https://function.example.invalid/role',{method:'GET',headers:i.headers})):new Response(null,{status:204}));
  await x.auth.registerCode(email);assert.equal((await x.auth.verifyCode(email,'123456')).role,'client');role='administrator';
  assert.equal(await x.auth.revalidate(),null);assert.equal(x.auth.getAccessToken(),null);
  x.advance(60000);assert.equal((await signin(x)).role,'administrator');
});

test('closed pilot permits password login only and trusts fresh verified administrator metadata',async t=>{
  const x=setup(t,{config:{...config,passwordPilot:true,signupEnabled:true}});
  x.setHandler((p,i)=>{
    if(p==='/auth/v1/token?grant_type=password'){
      assert.deepEqual(JSON.parse(i.body),{email,password:'synthetic-strong-password'});
      return json(verified());
    }
    if(p==='/auth/v1/user') return json(authUser({app_metadata:{student_agency_role:'administrator'}}));
    return new Response(null,{status:204});
  });
  assert.equal(x.auth.passwordPilot,true);
  assert.equal(x.auth.signupEnabled,false);
  await assert.rejects(x.auth.registerCode(email),fault('disabled'));
  await assert.rejects(x.auth.requestCode(email),fault('disabled'));
  const session=await x.auth.signInPassword(email,'synthetic-strong-password');
  assert.equal(session.role,'administrator');assert.equal(x.auth.getAccessToken(),jwt);
  assert.deepEqual(x.calls.map(c=>c.path),['/auth/v1/token?grant_type=password','/auth/v1/user']);
  assert.ok(!JSON.stringify(x.auth.getSnapshot()).includes('synthetic-strong-password'));
  assert.ok(!JSON.stringify(x.auth.getSnapshot()).includes(jwt));
});
test('closed pilot denies wrong password and non-admin, unconfirmed, spoofed, banned or mismatched identities',async t=>{
  for(const u of [authUser(),authUser({app_metadata:{},user_metadata:{student_agency_role:'administrator'}}),authUser({app_metadata:{student_agency_role:'administrator'},email_confirmed_at:null}),authUser({app_metadata:{student_agency_role:'administrator'},id:other}),authUser({app_metadata:{student_agency_role:'administrator'},banned_until:'2999-01-01T00:00:00Z'})]){
    const x=setup(t,{config:{...config,passwordPilot:true}});
    x.setHandler(p=>p==='/auth/v1/token?grant_type=password'?json(verified()):p==='/auth/v1/user'?json(u):new Response(null,{status:204}));
    await assert.rejects(x.auth.signInPassword(email,'synthetic-strong-password'),fault('forbidden'));
    assert.equal(x.auth.getAccessToken(),null);
  }
  const x=setup(t,{config:{...config,passwordPilot:true}});x.setHandler(()=>json({error_code:'invalid_credentials'},400));
  await assert.rejects(x.auth.signInPassword(email,'wrong-password'),fault('wrong_password'));assert.equal(x.auth.getAccessToken(),null);
});
test('password path disabled without explicit closed pilot flag',async t=>{
  const x=setup(t);await assert.rejects(x.auth.signInPassword(email,'synthetic-strong-password'),fault('disabled'));assert.equal(x.calls.length,0);
});
