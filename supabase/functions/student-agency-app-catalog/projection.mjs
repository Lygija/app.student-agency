const STATUSES=new Set(['recruiting','coming_soon','paused','closed']);
const CODE=/^[a-z0-9_-]{2,64}$/;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const isText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;
export function programDirections(row){
  const d=[];
  if(row.program_group==='work_and_travel'||row.code==='greenhouse_norway') d.push('summer');
  if(row.code.startsWith('hotel_')||row.code==='gulf_hospitality'||row.code==='internship_hotels_asia')d.push('hotel');
  if(row.code==='camp_usa')d.push('camp');
  if(row.code.startsWith('teacher_'))d.push('teach');
  if(row.program_group==='internship')d.push('intern');
  return d;
}
export function projectPrograms(rows){
  if(!Array.isArray(rows)||rows.length>=1000)throw Error('catalog unavailable');
  const active=rows.filter(r=>r?.is_active===true);const parents=new Set(active.map(r=>r.parent_program_id).filter(v=>v!=null));const seen=new Set();
  return active.filter(r=>!parents.has(r.id)).map(r=>{
    if(!CODE.test(r.code)||!isText(r.name,120)||!STATUSES.has(r.recruitment_status)||typeof r.suggest_only_on_request!=='boolean'||!Array.isArray(r.program_countries))throw Error('invalid catalog row');
    const slug=r.code.replace(/_/g,'-');if(seen.has(slug))throw Error('duplicate catalog slug');seen.add(slug);
    const countries=[...new Set(r.program_countries.map(c=>c.countries?.name).filter(v=>isText(v,60)))].sort((a,b)=>a.localeCompare(b,'ru'));
    const checked=r.recruitment_status_checked_at==null?null:String(r.recruitment_status_checked_at).slice(0,10);
    if(checked!==null&&!DATE.test(checked))throw Error('invalid catalog date');
    return {code:r.code,slug,title:r.name.trim(),countries,directions:programDirections(r),status:r.recruitment_status,lastChecked:checked,forStudents:Array.isArray(r.picker_audience)&&r.picker_audience.includes('student'),requestOnly:r.suggest_only_on_request,featured:r.recruitment_status==='recruiting'&&!r.suggest_only_on_request};
  });
}
