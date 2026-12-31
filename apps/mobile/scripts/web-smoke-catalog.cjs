const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || 'dist/pages-shell');
const base = '/app.student-agency';
const origin = 'http://localhost:8774';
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
  const projection=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
  await new Promise(r=>srv.listen(8774,r));const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{for(const viewport of [{width:360,height:800},{width:1280,height:900}]){
    const ctx=await b.newContext({viewport});let fail=false;await ctx.route('https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-app-catalog',async route=>{assert.equal(route.request().method(),'GET');await route.fulfill({status:fail?503:200,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify(fail?{error:'catalog_unavailable'}:projection)});});
    const p=await ctx.newPage();p.setDefaultTimeout(10000);await p.goto(origin+base+'/');const main=p.getByRole('tab',{name:'Главная',exact:true});await p.getByText('Из каталога',{exact:true}).waitFor();
    await p.getByTestId('home-directions-row').getByRole('button',{name:'Учителя',exact:true}).click();await p.getByText('Программы: 3',{exact:true}).waitFor();assert.equal(await p.getByRole('button',{name:'Работа учителем в Китае',exact:true}).count(),1);
    await p.getByRole('button',{name:'Работа учителем в Китае',exact:true}).click();await p.getByRole('heading',{name:'Работа учителем в Китае',exact:true}).waitFor();assert.equal(await p.getByText('Набор уточняется',{exact:true}).filter({visible:true}).count(),1);
    await p.getByRole('button',{name:'Назад',exact:true}).click();await p.getByRole('button',{name:'Сбросить фильтры',exact:true}).click();await p.getByText('Программы: 30',{exact:true}).waitFor();
    await p.getByTestId('shell-catalog-search').fill('бульдозер');await p.getByText('По этим фильтрам программ нет.',{exact:true}).waitFor();await p.getByRole('button',{name:'Сбросить фильтры',exact:true}).click();await p.getByText('Программы: 30',{exact:true}).waitFor();
    await main.click();await p.getByTestId('home-directions-row').getByRole('button',{name:'Лагеря',exact:true}).click();await p.getByText('Программы: 1',{exact:true}).waitFor();await p.getByTestId('shell-catalog-results').getByRole('button',{name:'Camp USA',exact:true}).waitFor();
    fail=true;await p.reload();await p.getByText('Каталог временно недоступен.',{exact:true}).waitFor();assert.equal(await p.getByTestId('shell-catalog-results').getByRole('button',{name:'Camp USA',exact:true}).count(),0);fail=false;await p.getByRole('button',{name:'Повторить',exact:true}).click();await p.getByText('Программы: 1',{exact:true}).waitFor();console.log('PASS',viewport.width,'30 real projection rows, teachers/camp, detail, no matches, failure and retry');await ctx.close();
  }}finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
