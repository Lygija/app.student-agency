import {projectPrograms} from './projection.mjs';
const ORIGIN='https://lygija.github.io';
const SELECT='id,code,name,program_group,parent_program_id,recruitment_status,recruitment_status_checked_at,is_active,suggest_only_on_request,picker_audience,priority,program_countries(countries(name))';
let cache: {expires:number;data:string}|null=null;
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'content-type','Vary':'Origin'};
const headers={...cors,'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=120','X-Content-Type-Options':'nosniff'};
const error=(status:number)=>new Response(JSON.stringify({error:'catalog_unavailable'}),{status,headers:{...headers,'Cache-Control':'no-store'}});
Deno.serve(async req=>{
  const origin=req.headers.get('origin');if(origin&&origin!==ORIGIN)return error(403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='GET'||new URL(req.url).search)return error(405);
  if(cache&&cache.expires>Date.now())return new Response(cache.data,{headers});
  try{
    const api=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!api||!key)return error(503);
    // Fixed projection only; no client-supplied table, SQL, filter, path or credentials.
    const u=new URL('/rest/v1/programs',api);u.searchParams.set('select',SELECT);u.searchParams.set('is_active','eq.true');u.searchParams.set('order','priority.asc.nullslast,code.asc');u.searchParams.set('limit','1000');
    const response=await fetch(u,{method:'GET',headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(10000),redirect:'error'});
    if(!response.ok)return error(503);
    const programs=projectPrograms(await response.json());
    // Vacancy partner source visibility has not been approved; do not expose those records.
    const data=JSON.stringify({version:1,fetchedAt:new Date().toISOString(),programs});cache={data,expires:Date.now()+120000};return new Response(data,{headers});
  }catch{return error(503);}
});
