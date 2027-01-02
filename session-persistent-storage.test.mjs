import test from 'node:test';
import assert from 'node:assert/strict';
import {createPersistentSessionStorage} from './apps/mobile/src/services/browser-session-storage.ts';
import {createSupabaseOtpAuth} from './apps/mobile/src/services/supabase-otp.ts';
function memory(){const m=new Map();return {async getItem(k){return m.get(k)??null},async setItem(k,v){m.set(k,v)},async removeItem(k){m.delete(k)}}}
test('fallback survives a failed local storage write and process recreation',async()=>{const durable=memory(),broken={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};await createPersistentSessionStorage(broken,durable).setItem('k','v');assert.equal(await createPersistentSessionStorage(broken,durable).getItem('k'),'v');await createPersistentSessionStorage(broken,durable).removeItem('k');assert.equal(await durable.getItem('k'),null)});
test('temporary failed revalidation keeps valid session; next process restores with authority',async()=>{
 const store=memory();let offline=false;const id='11111111-2222-4333-8444-555555555555',email='fixture@example.invalid',token='test.jwt.token';
 const config={enabled:true,passwordPilot:true,origin:'https://nnqigzmahdxvbsnvopug.supabase.co',publishableKey:'sb_publishable_SYNTHETIC_0000000000'};
 const make=()=>createSupabaseOtpAuth({config,storage:store,transport:async(url)=>{if(offline)throw Error('network');return new Response(JSON.stringify(url.includes('grant_type=password')?{access_token:token,token_type:'bearer',expires_in:3600,user:{id,email}}:{id,email,role:'authenticated',email_confirmed_at:'2027-01-02T00:00:00Z',app_metadata:{student_agency_role:'administrator'}}),{status:200})}});
 const a=make();try{await a.signInPassword(email,'synthetic');offline=true;await a.revalidate();assert.equal(a.getAccessToken(),token);}finally{a.dispose();}
 offline=false;const b=make();try{await b.restore();assert.equal(b.getSnapshot().session.role,'administrator');await b.signOut();assert.equal(await store.getItem('sa-closed-admin-session-v1'),null);}finally{b.dispose();}
});
test('expired access restores by rotating refresh credential and checks server authority',async()=>{
 const store=memory();let clock=Date.now(),refreshes=0;const id='11111111-2222-4333-8444-555555555555',email='fixture@example.invalid';
 const config={enabled:true,passwordPilot:true,origin:'https://nnqigzmahdxvbsnvopug.supabase.co',publishableKey:'sb_publishable_SYNTHETIC_0000000000'};
 const make=()=>createSupabaseOtpAuth({config,storage:store,now:()=>clock,transport:async(url,init)=>{if(url.includes('grant_type=refresh_token')){assert.equal(JSON.parse(init.body).refresh_token,'refresh-fixture-first');refreshes++;return new Response(JSON.stringify({access_token:'new.jwt.token',refresh_token:'refresh-fixture-next',token_type:'bearer',expires_in:3600,user:{id,email}}));}return new Response(JSON.stringify(url.includes('grant_type=password')?{access_token:'old.jwt.token',refresh_token:'refresh-fixture-first',token_type:'bearer',expires_in:60,user:{id,email}}:{id,email,role:'authenticated',email_confirmed_at:'2027-01-02T00:00:00Z',app_metadata:{student_agency_role:'administrator'}}));}});
 const a=make();try{await a.signInPassword(email,'synthetic')}finally{a.dispose()}
 clock+=70000;const b=make();try{await b.restore();assert.equal(b.getAccessToken(),'new.jwt.token');assert.equal(refreshes,1);assert((await store.getItem('sa-closed-admin-session-v1')).includes('refresh-fixture-next'));await b.signOut();}finally{b.dispose()}
});
