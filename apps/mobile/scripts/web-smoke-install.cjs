const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2]);
const base = '/app.student-agency/';
const origin = 'http://localhost:8773';
const server = http.createServer((req,res)=>{
  let p = new URL(req.url,origin).pathname;
  if (!p.startsWith(base)) {res.writeHead(404);return res.end();}
  let f=path.join(root,p.slice(base.length));
  if(fs.existsSync(f)&&fs.statSync(f).isDirectory()) f=path.join(f,'index.html');
  if(!fs.existsSync(f)){res.writeHead(404);return res.end();}
  let type={'.html':'text/html','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png','.ttf':'font/ttf','.ico':'image/x-icon'}[path.extname(f)]||'application/octet-stream';
  res.writeHead(200,{'content-type':type});fs.createReadStream(f).pipe(res);
});
const android='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.0.0 Mobile Safari/537.36';
const ios='Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
(async()=>{
 await new Promise(r=>server.listen(8773,r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:android});
  await c.addInitScript(()=>window.addEventListener('beforeinstallprompt',e=>{if(e.isTrusted){e.preventDefault();e.stopImmediatePropagation()}},true));
  const p=await c.newPage(); await p.clock.install(); await p.goto(origin+base);
  const a=p.locator('#sa-install-offer');
  assert.equal(await a.count(),0,'Chrome waits for its install event');
  const manifest=await p.evaluate(async()=>await(await fetch(document.querySelector('link[rel=manifest]').href)).json());
  assert.equal(manifest.start_url,base);assert.equal(manifest.scope,base);assert.equal(manifest.display,'standalone');assert.deepEqual(manifest.icons.map(x=>x.sizes),['192x192','512x512']);
  for(const i of manifest.icons){assert.equal((await p.request.get(origin+i.src)).status(),200);}
  await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.__installCalled=true};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)});
  await p.clock.fastForward(1);await a.waitFor();await a.getByRole('button',{name:'Установить'}).click();await p.waitForFunction(()=>window.__installCalled===true);assert.equal(await a.count(),0);
  await p.reload();await p.clock.fastForward(17000);assert.equal(await a.count(),0,'accepted suppresses next visit');await c.close();
  const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:ios});
  const p2=await c2.newPage();await p2.clock.install();await p2.goto(origin+base);await p2.clock.fastForward(16000);
  await p2.locator('#sa-install-offer').getByRole('button',{name:'Как установить'}).click();await p2.getByText('На экран «Домой»',{exact:false}).waitFor();await p2.locator('#sa-install-offer').getByRole('button',{name:'Не сейчас'}).click();
  await p2.reload();await p2.clock.fastForward(1000);assert.equal(await p2.locator('#sa-install-offer').count(),0,'dismissed suppresses next visit');await p2.evaluate(()=>localStorage.setItem('sa.pwa.install.v1',JSON.stringify({dismissedAt:Date.now()-86400000})));await p2.reload();await p2.locator('#sa-install-offer').waitFor();await c2.close();
  const c3=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:android});
  const p3=await c3.newPage();await p3.clock.install();await p3.goto(origin+base+'vita/');await p3.clock.fastForward(18000);assert.equal(await p3.locator('#sa-install-offer').count(),0,'do not interrupt chat');await c3.close();
  const c5=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:android});
  await c5.addInitScript(()=>window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();e.stopImmediatePropagation()},true));const p5=await c5.newPage();await p5.clock.install();await p5.goto(origin+base);await p5.clock.fastForward(18000);assert.equal(await p5.locator('#sa-install-offer').count(),0,'Chrome without install eligibility stays quiet');await c5.close();
  const c4=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:android});await c4.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{value:true})});const p4=await c4.newPage();await p4.clock.install();await p4.goto(origin+base);await p4.clock.fastForward(18000);assert.equal(await p4.locator('#sa-install-offer').count(),0,'standalone suppresses');await c4.close();
  console.log('PASS manifest, immediate eligible Android prompt, 24-hour cooldown, iOS instructions, persistence, chat exclusion, standalone suppression');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
