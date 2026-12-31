const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || 'dist/pages-shell');
const base = '/app.student-agency';
const origin = 'http://localhost:8771';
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
  await new Promise(r=>srv.listen(8771,r));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    for(const viewport of [{width:360,height:640},{width:390,height:844},{width:430,height:932},{width:1280,height:900}]){
      const p=await b.newPage({viewport});await p.goto(origin+base+'/more/');
      const last=p.getByTestId('more-settings');await last.waitFor();
      const rows=p.locator('[data-testid^="more-"]');assert.equal(await rows.count(),8);const first=await rows.first().boundingBox();assert.ok(first.height>=56);
      if(viewport.height>=800){
        const lastBox=await last.boundingBox();const tab=await p.getByRole('tab',{name:'Ещё',exact:true}).boundingBox();
        const lower=viewport.width<900?tab.y:viewport.height;
        const gap=lower-(lastBox.y+lastBox.height);assert.ok(gap>=-3&&gap<=35,`More bottom gap ${gap}`);console.log('PASS',viewport.width,viewport.height,'bottom gap',Math.round(gap),'row height',Math.round(first.height));
      } else {
        await last.scrollIntoViewIfNeeded();assert.ok(await last.isVisible());console.log('PASS compact viewport scroll');
      }
      await last.click();await p.getByRole('heading',{name:'Настройки',exact:true}).waitFor();await p.close();
    }
  }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
