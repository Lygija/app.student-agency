const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || 'dist/pages-shell');
const base = '/app.student-agency';
const origin = 'http://localhost:8769';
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
  await new Promise(r=>srv.listen(8769,r));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  let passes=0;
  try{
    for(const viewport of [{width:360,height:800},{width:1280,height:900}]){
      for(const scheme of ['light','dark']){
        let p=await b.newPage({viewport,colorScheme:scheme});await p.route('https://nnqigzmahdxvbsnvopug.supabase.co/functions/v1/student-agency-app-catalog',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify({version:1,fetchedAt:'2026-12-31T02:00:00Z',programs:[]})}));
        let errs=[],requests=[];
        p.on('pageerror', e=>errs.push(e.message));
        p.on('response', r=>{if(r.status()>=400 && !r.request().isNavigationRequest())errs.push(r.status()+' '+r.url());});
        p.on('request', r=>{if((!r.url().startsWith(origin)&&!r.url().endsWith('/functions/v1/student-agency-app-catalog'))||r.method()!=='GET')requests.push(r.method()+' '+r.url());});
        const navigate=async route=>{const r=await p.goto(origin+base+route);assert.equal(r.status(),200);};
        await navigate('/');
        const visibleText = text=>p.getByText(text,{exact:true}).filter({visible:true}).first();
        await visibleText('Куда поедем?').waitFor();
        await p.getByTestId('home-directions-row').waitFor();
        await p.getByRole('button',{name:'Спросить Виту',exact:true}).waitFor();
        await visibleText('Сейчас нет программ для подборки.').waitFor();
        await p.getByTestId('shell-home-programs').click();
        await visibleText('Программы: 0').waitFor();
        await p.getByTestId('shell-catalog-search').waitFor(); await p.getByTestId('shell-catalog-filters').waitFor();
        const tabs=p.getByRole('tab');assert.equal(await tabs.count(),5);
        for(const [name,title] of [['Кабинет','Личный кабинет'],['Вита','Вита'],['Ещё','Ещё']]){
          await p.getByRole('tab',{name,exact:true}).click();await p.getByRole('heading',{name:title,exact:true}).waitFor();
        }
        await p.getByTestId('more-settings').click();await p.getByRole('heading',{name:'Настройки',exact:true}).waitFor();
        await p.getByRole('radio',{name:'Тёмная',exact:true}).click();
        await navigate('/login/');await visibleText('Раздел подключается').waitFor();
        assert.equal(await p.getByRole('textbox').count(),0);
        await navigate('/programs/');await visibleText('Программы: 0').waitFor();
        assert.equal(await p.getByText('Сезон в отеле на море',{exact:true}).count(),0);
        assert.equal(await p.getByText('Летняя работа в США для студентов',{exact:true}).count(),0);
        await navigate('/');await visibleText('Куда поедем?').waitFor();
        assert.equal(await p.locator('meta[name=robots]').count()>0,true);
        assert.deepEqual(errs,[]);assert.deepEqual(requests,[]);
        passes++;console.log('PASS',viewport.width,scheme,'navigation, direct routes, no mock data, no network side effects');
        await p.close();
      }
    }
    console.log(passes+'/4 PASS');
  } finally {await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
