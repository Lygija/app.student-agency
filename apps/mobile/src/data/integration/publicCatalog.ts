import {useCallback,useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {z} from 'zod';
export const CATALOG_ENDPOINT='https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-app-catalog';
const Program=z.object({code:z.string().regex(/^[a-z0-9_-]{2,64}$/),slug:z.string().regex(/^[a-z0-9-]{2,64}$/),title:z.string().min(1).max(120),countries:z.array(z.string().min(1).max(60)).max(30),directions:z.array(z.enum(['summer','hotel','camp','teach','intern'])).max(5),status:z.enum(['recruiting','coming_soon','paused','closed']),lastChecked:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),forStudents:z.boolean(),requestOnly:z.boolean(),featured:z.boolean()}).strict();
const Catalog=z.object({version:z.literal(1),fetchedAt:z.string().datetime(),programs:z.array(Program).max(500)}).strict();
export type PublicProgram=z.infer<typeof Program>;
export type PublicCatalog=z.infer<typeof Catalog>;
export function parsePublicCatalog(value:unknown):PublicCatalog {const result=Catalog.parse(value);const seen=new Set<string>();for(const p of result.programs){if(seen.has(p.slug)||p.slug!==p.code.replace(/_/g,'-'))throw Error('Invalid catalog slug');seen.add(p.slug);}return result;}
const normalize=(value:string)=>value.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
export function filterPublicPrograms(programs:PublicProgram[],filter:{direction?:string;query?:string;studentsOnly?:boolean}){
  const query=normalize(filter.query??'');return programs.filter(p=>(!filter.direction||p.directions.some(d=>d===filter.direction))&&(!filter.studentsOnly||p.forStudents)&&(!query||normalize([p.title,...p.countries].join(' ')).includes(query)));
}
export function programStatusText(p:PublicProgram,now=new Date()):string {
  if(p.status==='closed')return 'Набор закрыт';if(p.status==='paused')return 'Набор приостановлен';if(p.status==='coming_soon')return 'Набор ожидается';
  const checked=p.lastChecked?Date.parse(p.lastChecked):NaN;const age=now.getTime()-checked;return Number.isFinite(age)&&age>=0&&age<=30*86400000?'Набор по данным базы':'Набор уточняется';
}
let cache:{data:PublicCatalog;expires:number}|null=null;let pending:Promise<PublicCatalog>|null=null;
async function loadCatalog(force=false):Promise<PublicCatalog>{
  if(!force&&cache&&Date.now()<cache.expires)return cache.data;if(pending)return pending;
  pending=(async()=>{const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),12000);try{const r=await fetch(CATALOG_ENDPOINT,{method:'GET',credentials:'omit',signal:abort.signal,redirect:'error'});if(!r.ok)throw Error('Catalog unavailable');const data=parsePublicCatalog(await r.json());cache={data,expires:Date.now()+120000};return data;}finally{clearTimeout(timeout);}})();
  try{return await pending;}finally{pending=null;}
}
export function usePublicCatalog(){
  const [data,setData]=useState<PublicCatalog|null>(cache?.data??null),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
  useFocusEffect(useCallback(()=>{let active=true;void loadCatalog(attempt>0).then(result=>{if(active){setData(result);setError(false);}},()=>{if(active)setError(true);});return()=>{active=false;};},[attempt]));
  return {data,error,loading:!data&&!error,retry:()=>{setError(false);setAttempt(n=>n+1);}};
}
