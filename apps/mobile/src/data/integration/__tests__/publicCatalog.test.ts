import { parsePublicCatalog, filterPublicPrograms, programStatusText } from '../publicCatalog';
const p={code:'teacher_china',slug:'teacher-china',title:'Учитель в Китае',countries:['Китай'],directions:['teach'],status:'recruiting',lastChecked:'2026-09-13',forStudents:false,requestOnly:false,featured:true};
const other={...p,code:'camp_usa',slug:'camp-usa',title:'Camp USA',countries:['США'],directions:['camp','summer'],forStudents:true};
const fixture={version:1,fetchedAt:'2026-12-31T02:00:00Z',programs:[p,other]};
describe('public catalog',()=>{
  it('accepts versioned strictly allowlisted response',()=>expect(parsePublicCatalog(fixture).programs).toHaveLength(2));
  it('rejects internal keys and duplicate slugs',()=>{expect(()=>parsePublicCatalog({...fixture,programs:[{...p,secret:'internal'}]})).toThrow();expect(()=>parsePublicCatalog({...fixture,programs:[p,p]})).toThrow();});
  it('filters by real directions, title, country, student eligibility',()=>{const v=parsePublicCatalog(fixture).programs;expect(filterPublicPrograms(v,{direction:'teach'}).map(x=>x.code)).toEqual(['teacher_china']);expect(filterPublicPrograms(v,{query:'сша',studentsOnly:true}).map(x=>x.code)).toEqual(['camp_usa']);expect(filterPublicPrograms(v,{query:'бульдозер'})).toHaveLength(0);});
  it('does not present old or unknown recruitment dates as current openings',()=>{const [a]=parsePublicCatalog(fixture).programs;expect(programStatusText(a!,new Date('2026-12-31'))).toBe('Набор уточняется');expect(programStatusText({...a!,status:'closed'},new Date('2026-12-31'))).toBe('Набор закрыт');expect(programStatusText({...a!,lastChecked:null},new Date('2026-12-31'))).toBe('Набор уточняется');});
});
