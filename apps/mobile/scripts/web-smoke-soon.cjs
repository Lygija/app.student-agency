// Смоук набора «Скоро» в веб-сборке на 360 и 390 px (Playwright с Chromium; в проект не добавлен).
//   node scripts/web-smoke-soon.cjs dist/web [папка_для_скриншотов]
// Код выхода 1 при сбое шага, ошибке JS или запросе за пределы приложения.
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || 'dist/web');
const OUT = path.resolve(process.argv[3] || 'dist/smoke-soon');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8767;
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
  const b = await chromium.launch();
  const out = {}; let failed = false;
  for (const W of [360, 390]) {
    const p = await b.newPage({ viewport: { width: W, height: 800 }, deviceScaleFactor: 2 });
    const steps = {}; const errors = []; const external = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') errors.push(`console.${m.type()}: ${m.text()}`); });
    p.on('request', (r) => { if (!r.url().startsWith(base)) external.push(r.url()); });
    const vis = (sel) => p.locator(`${sel} >> visible=true`);
    const step = async (n, fn) => { try { await fn(); steps[n] = true; } catch (e) { steps[n] = false; errors.push(`${n}: ${e.message.split('\n')[0]}`); await p.screenshot({ path: `${OUT}/fail-${W}-${Object.keys(steps).length}.png` }).catch(() => undefined); } };

    await step('«Скоро» до анкеты: «Подхожу ли я?»', async () => {
      await p.goto(`${base}/program/camp-counselor`);
      await vis('[data-testid="program-fit-cta"]').first().waitFor();
      if (await vis('[data-testid="program-notify"]').count()) throw new Error('кнопка «Сообщить» до анкеты');
      if (await vis('[data-testid="program-apply"]').count()) throw new Error('«Отправить заявку» до анкеты');
      await p.screenshot({ path: `${OUT}/soon-before-${W}.png` });
    });
    await step('результат подбора: группа «Скоро откроются» ниже «Подходит» и «Возможно»', async () => {
      await vis('[data-testid="program-fit-cta"]').first().click();
      for (const answer of ['18–22', 'Да, очно', 'B1 · могу объясниться', 'Летом']) {
        await p.getByRole('radio', { name: answer }).click();
        await vis('[data-testid="fit-next"]').first().click();
      }
      const soon = vis('[data-testid="fit-group-soon"]').first();
      await soon.waitFor();
      if (!/Вожатый в летнем лагере/.test(await soon.innerText())) throw new Error('нет «Вожатого» в группе');
      if (!/Набор ещё не открыт/.test(await soon.innerText())) throw new Error('нет пометки');
      const good = vis('[data-testid="fit-group-good"]').first();
      if (/Вожатый/.test(await good.innerText())) throw new Error('«Вожатый» в «Подходит»');
      const y = async (id) => (await vis(`[data-testid="fit-group-${id}"]`).count()) ? (await vis(`[data-testid="fit-group-${id}"]`).first().boundingBox()).y : null;
      const [g, m, s] = [await y('good'), await y('maybe'), await y('soon')];
      if (!(g < s) || (m !== null && !(m < s))) throw new Error(`порядок групп: good=${g} maybe=${m} soon=${s}`);
      await soon.scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${OUT}/fit-soon-group-${W}.png` });
    });
    await step('«Скоро» после анкеты: «Сообщить, когда откроется», без сети, «Связаться» на месте', async () => {
      await vis('[data-testid="fit-group-soon"]').first().getByRole('button', { name: /Вожатый в летнем лагере/ }).click();
      await vis('[data-testid="program-notify"]').first().waitFor();
      if (await vis('[data-testid="program-apply"]').count()) throw new Error('осталась «Отправить заявку»');
      await vis('text=Связаться с менеджером').first().waitFor();
      await p.screenshot({ path: `${OUT}/soon-after-${W}.png` });
      const before = external.length;
      await vis('[data-testid="program-notify"]').first().click();
      const done = vis('[data-testid="program-notify-done"]').first();
      await done.waitFor();
      if (!/В демо напоминание не создаётся и никуда не отправляется/.test(await done.innerText())) throw new Error('нет пометки');
      if (external.length !== before) throw new Error('внешний запрос');
      await p.screenshot({ path: `${OUT}/soon-notified-${W}.png` });
    });
    await step('открытая программа после анкеты: «Отправить заявку» без изменений', async () => {
      await vis('[data-testid="program-notify-done"]').first().waitFor();
      await p.getByRole('button', { name: 'Назад', exact: true }).first().click();
      await vis('[data-testid="fit-group-good"]').first().getByRole('button', { name: /Летняя работа в США для студентов/ }).click();
      await vis('[data-testid="program-apply"]').first().waitFor();
      if (await vis('[data-testid="program-notify"]').count()) throw new Error('кнопка «Сообщить» у открытой');
    });
    await step('прямой переход /apply/camp-counselor → экран программы, без формы и без входа', async () => {
      await p.goto(`${base}/apply/camp-counselor`);
      await p.waitForURL(/\/program\/camp-counselor/, { timeout: 10000 });
      await vis('[data-testid="program-fit-cta"]').first().waitFor();
      if (await vis('[data-testid="apply-submit"]').count()) throw new Error('форма показана');
      if (await vis('[data-testid="login-email"]').count()) throw new Error('экран входа');
    });
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    out[W] = { steps, errors, external, overflow };
    if (Object.values(steps).some((v) => !v) || errors.length || external.length || overflow > 0) failed = true;
    await p.close();
  }
  await b.close(); server.close();
  console.log(JSON.stringify(out, null, 1));
  console.log(failed ? 'SOON SMOKE FAIL' : 'SOON SMOKE PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('SOON SMOKE FAIL', e.message); server.close(); process.exit(1); });
