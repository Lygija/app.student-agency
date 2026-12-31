// Проверка горизонтальных рядов: node scripts/web-smoke-rows.cjs dist/web [папка_скриншотов]
// Требуется Playwright с Chromium, как и для web-smoke.cjs.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(process.argv[2] || 'dist/web');
const OUT = path.resolve(process.argv[3] || 'dist/smoke-rows');
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  let file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return res.writeHead(403).end();
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, 'index.html');
  res.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.png': 'image/png' }[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function checkRow(row, page, expectedCount, name, requireOverflow) {
  await row.waitFor();
  const buttons = row.getByRole('button');
  await buttons.nth(expectedCount - 1).waitFor({ state: 'attached' });
  assert.equal(await buttons.count(), expectedCount, `${name}: число элементов`);
  const bounds = await row.boundingBox();
  const first = await buttons.first().boundingBox();
  const dimensions = await row.evaluate((el) => ({ width: el.clientWidth, content: el.scrollWidth }));
  assert.ok(Math.abs(first.x - bounds.x - 16) <= 1, `${name}: начальное поле 16 px`);
  assert.ok(Math.abs(bounds.x + bounds.width - page.viewportSize().width) <= 1, `${name}: ряд у правого края`);
  if (requireOverflow) assert.ok(dimensions.content > dimensions.width, `${name}: есть прокрутка`);
  if (dimensions.content > dimensions.width) {
    await row.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    const last = await buttons.last().boundingBox();
    assert.ok(Math.abs(bounds.x + bounds.width - (last.x + last.width) - 16) <= 1, `${name}: последнее поле 16 px`);
    await row.evaluate((el) => { el.scrollLeft = 0; });
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name}: нет переполнения страницы`);
  return dimensions;
}

(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const width of [360, 390, 768, 1280]) {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height: 844 }, colorScheme: theme });
        const errors = [];
        const external = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('request', (r) => { if (!r.url().startsWith(base + '/')) external.push(r.url()); });
        try {
          await page.goto(base);
          const home = page.getByTestId('home-directions-row');
          const homeDimensions = await checkRow(home, page, 5, 'направления', width <= 390);
          if (width <= 390) {
            const fourth = await home.getByRole('button').nth(3).boundingBox();
            const bounds = await home.boundingBox();
            assert.ok(bounds.x + bounds.width - fourth.x >= 20, 'видно продолжение ряда');
          }
          await page.screenshot({ path: `${OUT}/home-${width}-${theme}.png` });
          await home.getByTestId('direction-tile-intern').click();
          await page.getByRole('button', { name: /Стажировка в Европе/ }).waitFor();
          await page.goto(base + '/programs');
          const filters = page.getByTestId('programs-filters-row');
          const filterDimensions = await checkRow(filters, page, 7, 'фильтры', width <= 390);
          await page.screenshot({ path: `${OUT}/programs-${width}-${theme}.png` });
          await filters.getByRole('button', { name: 'Для студентов' }).click();
          await page.getByRole('button', { name: /Летняя работа в США для студентов/ }).waitFor();
          await page.getByRole('button', { name: /Стажировка в Европе/ }).waitFor({ state: 'hidden' });
          await filters.getByRole('button', { name: 'Для студентов' }).click();
          await page.getByRole('button', { name: /Стажировка в Европе/ }).waitFor();
          assert.deepEqual(errors, [], 'ошибки браузера');
          assert.deepEqual(external, [], 'внешние запросы');
          results.push({ width, theme, homeDimensions, filterDimensions, pass: true });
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
  const ok = results.length === 8 && results.every((r) => r.pass);
  console.log(ok ? 'ROWS SMOKE PASS' : 'ROWS SMOKE FAIL');
  process.exitCode = ok ? 0 : 1;
})().catch((e) => { console.error('ROWS SMOKE FAIL', e.message); server.close(); process.exitCode = 1; });
