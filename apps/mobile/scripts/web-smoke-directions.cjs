const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || 'dist/pages-shell');
const base = '/app.student-agency';
const origin = 'http://localhost:8772';
const mime = { '.html':'text/html', '.js':'text/javascript', '.ttf':'font/ttf', '.png':'image/png', '.ico':'image/x-icon', '.json':'application/json' };
const srv = http.createServer((req,res)=>{
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, origin).pathname); } catch { res.writeHead(400); return res.end(); }
  if (!pathname.startsWith(base+'/') && pathname !== base) {res.writeHead(404);return res.end();}
  let f = path.resolve(root, '.' + pathname.slice(base.length));
  if(f !== root && !f.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404,{'content-type':'text/html'});return res.end(fs.readFileSync(path.join(root,'404.html')));}
  res.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);
});
(async()=>{
  await new Promise(r=>srv.listen(8772,r));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    for(const viewport of [{width:360,height:800},{width:1280,height:900}]){
      const p=await b.newPage({viewport});await p.route('https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-app-catalog',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify({version:1,fetchedAt:'2026-12-31T02:00:00Z',programs:[]})}));await p.goto(origin+base+'/');const main=p.getByRole('tab',{name:'Главная',exact:true});const list=p.getByTestId('shell-catalog-filters');
      await p.getByRole('tab',{name:'Подбор',exact:true}).click();await list.waitFor();
      const selected=async(label)=>{const chip=list.getByRole('button',{name:label,exact:true});await p.waitForFunction(label=>Array.from(document.querySelectorAll('[data-testid="shell-catalog-filters"] [role="button"]')).some(e=>e.getAttribute('aria-label')===label&&e.style.borderWidth==='1.5px'),label,{timeout:4000});assert.equal(await chip.evaluate(e=>e.style.borderWidth),'1.5px',label+' selected');};
      for(const [label,slug] of [['Учителя','teach'],['Летняя работа','summer'],['Отели и курорты','hotel'],['Лагеря','camp'],['Стажировки','intern']]){
        await main.click();await p.getByTestId('home-directions-row').getByRole('button',{name:label,exact:true}).click();await p.waitForURL(u=>u.searchParams.get('direction')===slug);await list.waitFor();await selected(label);assert.equal(await list.getByRole('button',{name:'Все',exact:true}).evaluate(e=>e.style.borderWidth),'1px');
      }
      await list.getByRole('button',{name:'Учителя',exact:true}).click();await p.waitForURL(u=>u.searchParams.get('direction')==='teach');await selected('Учителя');await p.reload();await list.waitFor();await selected('Учителя');await p.getByTestId('shell-catalog-search').fill('математика');await p.waitForURL(u=>u.searchParams.get('q')==='математика');await list.getByRole('button',{name:'Для студентов',exact:true}).click();await p.waitForURL(u=>u.searchParams.get('student')==='1');await p.reload();await list.waitFor();await selected('Учителя');assert.equal(await p.getByTestId('shell-catalog-search').inputValue(),'математика');await selected('Для студентов');
      await p.getByRole('button',{name:'Сбросить фильтры',exact:true}).click();await p.waitForURL(u=>!u.searchParams.get('direction')&&!u.searchParams.get('q')&&!u.searchParams.get('student'));await selected('Все');assert.equal(await p.getByTestId('shell-catalog-search').inputValue(),'');
      await main.click();await p.getByTestId('shell-home-programs').click();await list.waitFor();await selected('Все');console.log('PASS',viewport.width,'5 directions, manual filters, reload and reset');await p.close();
    }
  }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
