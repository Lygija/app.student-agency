import test from 'node:test';
import assert from 'node:assert/strict';
import {createSupabaseOtpAuth} from './apps/mobile/src/services/supabase-otp.ts';
const id='11111111-2222-4333-8444-555555555555',email='fixture@example.invalid',token='test.jwt.token';
const config={enabled:true,passwordPilot:true,origin:'https://nnqigzmahdxvbsnvopug.supabase.co',publishableKey:'sb_publishable_SYNTHETIC_0000000000'};
const stored=new Map();const storage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)};
let role='administrator',clock=Date.now(),requests=[];
const transport=async(url)=>{requests.push(url);return new Response(JSON.stringify(url.includes('grant_type=password')?{access_token:token,token_type:'bearer',expires_in:3600,user:{id,email}}:{id,email,role:'authenticated',email_confirmed_at:'2027-01-02T00:00:00Z',app_metadata:{student_agency_role:role}}),{status:200})};
const make=()=>createSupabaseOtpAuth({config,transport,storage,now:()=>clock});
test('reload restores only a short-lived access token after server checks, logout clears it',async()=>{
 const a=make();await a.signInPassword(email,'synthetic-only');assert.equal(stored.size,1);const saved=Array.from(stored.values())[0];assert(!saved.includes('synthetic-only'));assert(!saved.includes('administrator'));a.dispose();
 const b=make();assert.equal(b.getSnapshot().session,null);await b.restore();assert.equal(b.getSnapshot().session.role,'administrator');assert.equal(b.getAccessToken(),token);assert(requests.at(-1).endsWith('/auth/v1/user'));await b.signOut();assert.equal(stored.size,0);b.dispose();
});
test('role revoked or token expired cannot restore',async()=>{
 const a=make();await a.signInPassword(email,'synthetic-only');a.dispose();role='client';const b=make();assert.equal(await b.restore(),null);assert.equal(stored.size,0);b.dispose();
 role='administrator';const c=make();await c.signInPassword(email,'synthetic-only');c.dispose();clock+=3600001;const d=make();assert.equal(await d.restore(),null);assert.equal(stored.size,0);d.dispose();
});
