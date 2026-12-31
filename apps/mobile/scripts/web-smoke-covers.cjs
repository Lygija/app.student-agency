// Проверка обложек популярных программ: node scripts/web-smoke-covers.cjs dist/web [папка_скриншотов]
// Требуется Playwright с Chromium, как и для web-smoke.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(process.argv[2] || 'dist/web');
const OUT = path.resolve(process.argv[3] || 'dist/smoke-covers');
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png' }[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const PROGRAMS = [
  ['hotel-sea-season', 'Отели и курорты', 'Сезон в отеле на море'],
  ['summer-work-usa', 'Летняя работа', 'Летняя работа в США для студентов'],
  ['camp-counselor', 'Лагеря', 'Вожатый в летнем лагере'],
];

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const width of [360, 390, 768, 900, 1280]) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height: 844 }, colorScheme: theme });
        const errors = [];
        const external = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('request', (r) => { if (!r.url().startsWith(base + '/')) external.push(r.url()); });
        try {
          await page.goto(base);
          const wide = width >= 900;
          const container = page.getByTestId(wide ? 'home-popular-grid' : 'home-popular-row');
          await container.waitFor();
          const covers = container.locator('[data-testid^="program-cover-"]');
          await covers.nth(2).waitFor({ state: 'attached' });
          assert.equal(await covers.count(), 3, 'три популярные программы');
          const bounds = [];
          for (const [slug, label, title] of PROGRAMS) {
            const cover = container.getByTestId(`program-cover-${slug}`);
            const rect = await cover.boundingBox();
            assert.ok(rect && Math.abs(rect.width / rect.height - 16 / 9) < 0.02, `${slug}: обложка 16:9`);
            assert.ok(await cover.locator('svg').count() === 1, `${slug}: фирменная фигура`);
            const tag = await cover.getByText(label, { exact: true }).boundingBox();
            assert.ok(tag && tag.x >= rect.x && tag.y >= rect.y && tag.x + tag.width <= rect.x + rect.width + 1 && tag.y + tag.height <= rect.y + rect.height + 1, `${slug}: подпись внутри обложки`);
            assert.equal(await container.getByRole('button', { name: new RegExp(title) }).count(), 1, `${slug}: одна кнопка программы`);
            bounds.push(rect);
          }
          assert.ok(bounds.every((rect) => Math.abs(rect.y - bounds[0].y) <= 1), 'карточки в одном ряду');
          assert.ok(bounds.slice(1).every((rect, i) => rect.x >= bounds[i].x + bounds[i].width), 'карточки не перекрываются');
          if (wide) assert.ok(bounds[2].x + bounds[2].width <= width, 'три карточки помещаются в широкую сетку');
          else {
            const scroll = await container.evaluate((el) => ({ width: el.clientWidth, content: el.scrollWidth }));
            assert.ok(scroll.content > scroll.width, 'горизонтальная лента прокручивается');
          }
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'страница не переполняется');
          await container.scrollIntoViewIfNeeded();
          await page.screenshot({ path: `${OUT}/home-${width}-${theme}.png` });
          await container.getByRole('button', { name: /Вожатый в летнем лагере/ }).click();
          await page.waitForURL(/\/program\/camp-counselor$/);
          await page.getByText('Кому подходит').waitFor();
          await page.goto(base + '/programs');
          await page.getByRole('button', { name: /Стажировка в Европе/ }).waitFor({ state: 'attached' });
          assert.equal(await page.locator('[data-testid^="program-cover-"]:visible').count(), 0, 'каталог остался компактным');
          await page.getByRole('button', { name: /Сезон в отеле на море/ }).waitFor();
          await page.screenshot({ path: `${OUT}/catalog-${width}-${theme}.png` });
          assert.deepEqual(errors, [], 'ошибки браузера');
          assert.deepEqual(external, [], 'внешние запросы');
          results.push({ width, theme, pass: true });
        } catch (e) {
          await page.screenshot({ path: `${OUT}/fail-${width}-${theme}.png` }).catch(() => undefined);
          results.push({ width, theme, pass: false, error: e.message, errors, external });
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(JSON.stringify(results, null, 2));
  const ok = results.length === 10 && results.every((r) => r.pass);
  console.log(ok ? 'COVERS SMOKE PASS' : 'COVERS SMOKE FAIL');
  process.exitCode = ok ? 0 : 1;
})().catch((e) => { console.error('COVERS SMOKE FAIL', e.message); server.close(); process.exitCode = 1; });
