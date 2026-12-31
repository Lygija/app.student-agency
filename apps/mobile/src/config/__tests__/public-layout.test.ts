const {readFileSync} = jest.requireActual<{ readFileSync(p:string,enc:'utf8'):string }>('fs');
const {join} = jest.requireActual<{ join(...p:string[]):string }>('path');
declare const __dirname: string;
const src = (p:string)=>readFileSync(join(__dirname,'../../',p),'utf8');
describe('public layout keeps approved widgets without mock data', ()=>{
  const ui=src('ui/public-shell.tsx');
  it.each(['home-directions-row','home-popular-row','home-popular-grid','shell-catalog-search','shell-catalog-filters','shell-vita-composer','shell-cabinet-guest','shell-faq-search','shell-faq-categories'])('%s exists', id=>expect(ui).toContain(id));
  it.each([['(tabs)/programs.tsx','PublicPrograms'],['(tabs)/cabinet.tsx','PublicCabinet'],['(tabs)/vita.tsx','PublicVita'],['info/faq.tsx','PublicFaq'],['info/directions.tsx','PublicDirections']])('%s mounts approved empty layout', (f,c)=>expect(src('app/'+f)).toMatch(new RegExp('export default withPublicShell\\([^,]+, '+c+'\\)')));
  it('home invites users to ask Vita',()=>expect(ui).toContain('label="Спросить Виту"'));
  it('More grows into available height without disabling scroll',()=>expect(ui).toMatch(/export function PublicMore\(\)[\s\S]*?return <Screen fill>[\s\S]*?<ListGroup fill>[\s\S]*?<ListRow fill/));
  it('no mock fixture, no mock service in public shell',()=>expect(ui).not.toMatch(/data\/mock|createMock|services\.vita\.send/));
});
