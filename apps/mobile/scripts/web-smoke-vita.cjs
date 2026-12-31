const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || 'dist/pages-shell');
const base = '/app.student-agency';
const origin = 'http://localhost:8770';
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
  await new Promise(r=>srv.listen(8770,r));
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE || undefined,headless:true,args:['--no-sandbox']});
  try{
    for(const viewport of [{width:360,height:800},{width:1280,height:900}]){
      const ctx=await b.newContext({viewport}); let p=await ctx.newPage(); const calls=[]; let fail=false;
      await ctx.route(url=>url.protocol==='https:'&&url.pathname.startsWith('/webhook/')&&url.pathname.endsWith('/chat'),async route=>{
        const req=route.request();const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
        if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
        assert.equal(req.method(),'POST');calls.push(req.postDataJSON());
        return route.fulfill({status:fail?503:200,headers,contentType:'application/json',body:JSON.stringify({output:'Тестовый ответ API'})});
      });
      await p.goto(origin+base+'/');assert.match(await p.locator('meta[name=viewport]').getAttribute('content'),/interactive-widget=resizes-content/);const button=p.getByRole('button',{name:'Спросить Виту',exact:true});await button.click();
      const input=p.getByTestId('shell-vita-input'),send=p.getByTestId('shell-vita-send'); await input.waitFor();
      const info=p.getByRole('button',{name:'Информация о чате',exact:true});
      assert.equal(await p.getByText('Версия в разработке. Переписка сохраняется в этом браузере. Не отправляйте документы и контакты.',{exact:true}).count(),0);
      await info.waitFor();const before=await p.getByTestId('shell-vita-header').boundingBox();
      await info.click();await p.getByTestId('shell-vita-privacy').waitFor();
      assert.match(await p.getByTestId('shell-vita-privacy').innerText(),/Переписка сохраняется в этом браузере/);
      const expanded=await p.getByTestId('shell-vita-header').boundingBox();assert.ok(expanded.height>before.height);
      await info.click();assert.equal(await p.getByTestId('shell-vita-privacy').count(),0);
      assert.equal(await input.getAttribute('autocomplete'),'off');assert.equal(await input.evaluate(el=>el.tagName),'TEXTAREA');await input.fill('Общий вопрос');await send.click();await p.getByTestId('shell-vita-reply').waitFor();
      assert.equal(calls.length,1);assert.equal(calls[0].chatInput,'Общий вопрос');assert.equal(calls[0].action,'sendMessage');assert.ok(calls[0].sessionId.startsWith('sa-app-'));assert.deepEqual(Object.keys(calls[0]).sort(),['action','chatInput','messageId','sessionId']);
      await p.reload();await p.getByTestId('shell-vita-reply').waitFor();assert.equal(calls.length,1);assert.equal(await p.getByTestId('shell-vita-user').count(),1);
      fail=true;await input.fill('Ещё вопрос');await send.click();await p.getByTestId('shell-vita-retry').waitFor();assert.equal(calls.length,2);assert.equal(calls[1].sessionId,calls[0].sessionId);
      fail=false;await p.getByTestId('shell-vita-retry').click();await p.getByTestId('shell-vita-reply').nth(1).waitFor();assert.equal(calls.length,3);assert.equal(calls[2].messageId,calls[1].messageId);assert.equal(await p.getByTestId('shell-vita-user').count(),2);
      assert.equal(await p.getByRole('button',{name:'Новый чат',exact:true}).count(),0);await p.close();p=await ctx.newPage();await p.goto(origin+base+'/vita/');await p.getByTestId('shell-vita-reply').nth(1).waitFor();assert.equal(calls.length,3);assert.equal(await p.getByTestId('shell-vita-user').count(),2);await p.getByTestId('shell-vita-input').fill('Продолжение разговора');await p.getByTestId('shell-vita-send').click();await p.getByTestId('shell-vita-reply').nth(2).waitFor();assert.equal(calls.length,4);assert.equal(calls[3].sessionId,calls[0].sessionId);console.log('PASS',viewport.width,'chat, reload, retry, close/reopen same session');await ctx.close();
    }
  }finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close();});
