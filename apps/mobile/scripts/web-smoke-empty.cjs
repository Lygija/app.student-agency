// Смоук пояснения при пустом «Подходит» (Playwright с Chromium; в проект не добавлен).
//   node scripts/web-smoke-empty.cjs dist/web [папка_для_скриншотов]
// Ответы 18–22 / очно / B1 / зима; 360 и 390 px, светлая и тёмная тема. Код выхода 1 при сбое.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || 'dist/web');
const OUT = path.resolve(process.argv[3] || 'dist/smoke-empty');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8768;
const NEW = 'Точно подходящих программ пока нет — ниже варианты, которые стоит обсудить с менеджером.';
const OLD = 'По вашим ответам подходящих программ нет. Менеджер может предложить варианты.';
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png' }[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const base = `http://localhost:${PORT}`;
  const b = await chromium.launch(); const out = {}; let failed = false;
  for (const W of [360, 390]) for (const scheme of ['light', 'dark']) {
    const key = `${W}-${scheme}`; const errors = []; const external = []; let ok = true;
    const p = await b.newPage({ viewport: { width: W, height: 800 }, deviceScaleFactor: 2, colorScheme: scheme });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') errors.push(`console.${m.type()}: ${m.text()}`); });
    p.on('request', (r) => { if (!r.url().startsWith(base)) external.push(r.url()); });
    const vis = (sel) => p.locator(`${sel} >> visible=true`).first();
    try {
      await p.goto(`${base}/fit`);
      for (const answer of ['18–22', 'Да, очно', 'B1 · могу объясниться', 'Осенью или зимой']) {
        await p.getByRole('radio', { name: answer }).click();
        await vis('[data-testid="fit-next"]').click();
      }
      const notice = vis('[data-testid="fit-result-notice"]');
      await notice.waitFor();
      const text = await notice.innerText();
      if (text !== NEW) throw new Error(`пояснение: «${text}»`);
      if (await p.locator(`text=${OLD} >> visible=true`).count()) throw new Error('видна старая строка');
      if (await p.locator('[data-testid="fit-group-good"] >> visible=true').count()) throw new Error('группа «Подходит» показана');
      const head = async (id) => (await vis(`[data-testid="fit-group-${id}"]`).innerText()).split('\n')[0].trim();
      const [maybe, soon] = [await head('maybe'), await head('soon')];
      if (!/^возможно · 4$/i.test(maybe)) throw new Error(`«Возможно»: ${maybe}`);
      if (!/^скоро откроются · 1$/i.test(soon)) throw new Error(`«Скоро откроются»: ${soon}`);
      const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) throw new Error(`переполнение ${overflow}px`);
      await p.screenshot({ path: `${OUT}/empty-${key}.png` });
    } catch (e) {
      ok = false; errors.push(e.message.split('\n')[0]);
      await p.screenshot({ path: `${OUT}/fail-${key}.png` }).catch(() => undefined);
    }
    out[key] = { ok, errors, external };
    if (!ok || errors.length || external.length) failed = true;
    await p.close();
  }
  await b.close(); server.close();
  console.log(JSON.stringify(out, null, 1));
  console.log(failed ? 'EMPTY SMOKE FAIL' : 'EMPTY SMOKE PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('EMPTY SMOKE FAIL', e.message); server.close(); process.exit(1); });
