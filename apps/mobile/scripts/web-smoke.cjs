// Смоук-тест веб-сборки (нужен Playwright с Chromium; в проект не добавлен): node scripts/web-smoke.cjs dist/web <папка_для_скриншотов>
// Сценарии: подбор, вход по коду, «это ваша заявка?», заявка и статус, кабинет, Вита и её сбой с передачей
// менеджеру, офлайн; «Ещё»: FAQ, анкета (демо), разделы, настройки темы; боковое меню на широком экране. Код выхода 1, если сценарий не прошёл ИЛИ есть ошибки JS, запросы за пределы приложения, нет noindex,
// набор вкладок не тот или некорректный адрес программы не дал экран «не найдена».
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(process.argv[2] || 'dist/web');
const OUT = path.resolve(process.argv[3] || 'dist/smoke');
fs.mkdirSync(OUT, { recursive: true });
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  // Только файлы внутри ROOT: сравнение с разделителем, чтобы соседняя папка с тем же префиксом не прошла.
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(ROOT, 'index.html'); // SPA
  const ext = path.extname(p);
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.json': 'application/json', '.png': 'image/png' }[ext] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type });
  fs.createReadStream(p).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(8765, r));
  const b = await chromium.launch();
  const results = [];
  for (const scheme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, colorScheme: scheme });
    const errors = [];
    const external = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') errors.push(`console.${m.type()}: ${m.text()}`); });
    p.on('request', (r) => { if (!r.url().startsWith('http://localhost:8765')) external.push(r.url()); });
    await p.goto('http://localhost:8765/');
    await p.getByText('Куда поедем?').waitFor();
    await p.waitForTimeout(400);
    const robots = await p.locator('meta[name="robots"]').getAttribute('content').catch(() => null);
    await p.screenshot({ path: `${OUT}/app-home-${scheme}.png` });
    // Гостевой подбор: 4 вопроса.
    await p.getByTestId('home-fit-cta').click();
    for (const answer of ['18–22', 'Да, очно', 'B1 · могу объясниться', 'Летом']) {
      await p.getByRole('radio', { name: answer }).click();
      await p.getByTestId('fit-next').click();
    }
    await p.getByText('Предварительный результат подбора').waitFor();
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${OUT}/app-fit-result-${scheme}.png` });
    // Открыть программу из результата.
    await p.getByRole('button', { name: /Летняя работа в США для студентов\. Подходит/ }).click();
    await p.getByText('Кому подходит').waitFor();
    await p.screenshot({ path: `${OUT}/app-program-${scheme}.png` });
    // Вкладки и заглушки.
    await p.goto('http://localhost:8765/programs');
    await p.getByText('Сезон в отеле на море').first().waitFor();
    const tabs = await p.getByRole('tab').allInnerTexts().catch(() => []);
    await p.screenshot({ path: `${OUT}/app-programs-${scheme}.png` });
    await p.goto('http://localhost:8765/contact');
    await p.getByText('Связаться с менеджером').first().waitFor();
    await p.screenshot({ path: `${OUT}/app-contact-${scheme}.png` });
    await p.goto('http://localhost:8765/vita');
    await p.getByText('Вита — ИИ-консультант').waitFor();
    // Некорректный slug — экран «не найдена», без падения.
    await p.goto('http://localhost:8765/program/..%2Fetc');
    await p.waitForTimeout(500);
    const notFound = await p.getByText(/не найдена/).count();
    results.push({ scheme, robots, tabs, notFound, errors, external });
    await p.close();
  }
  // Сквозные сценарии: вход, заявка, кабинет, Вита, офлайн (светлая тема; навигация кликами — сессия живёт только в памяти).
  const flow = { errors: [], external: [], steps: {} };
  {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => flow.errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') flow.errors.push(`console.${m.type()}: ${m.text()}`); });
    p.on('request', (r) => { if (!r.url().startsWith('http://localhost:8765')) flow.external.push(r.url()); });
    const step = async (name, fn) => {
      try { await fn(); flow.steps[name] = true; } catch (e) {
        flow.steps[name] = false;
        flow.errors.push(`${name}: ${e.message.split('\n')[0]}`);
        await p.screenshot({ path: `${OUT}/fail-${Object.keys(flow.steps).length}.png` }).catch(() => undefined);
      }
    };
    const tab = (name) => p.getByRole('tab', { name }).click();
    // Вкладки держат неактивные экраны смонтированными: искать только видимые элементы.
    const visibleText = (text) => p.locator(`text=${text} >> visible=true`).first();
    // Сразу после перехода на вкладку экран может перерисоваться и сбросить ввод: заполняем, пока значение не устоится.
    const fillStable = async (testId, value) => {
      for (let i = 0; i < 5; i++) {
        await p.getByTestId(testId).fill(value);
        await p.waitForTimeout(300);
        if ((await p.getByTestId(testId).inputValue()) === value) return;
      }
      throw new Error(`поле ${testId} не сохранило ввод`);
    };
    await p.goto('http://localhost:8765/');
    await step('подбор', async () => {
      await p.getByTestId('home-fit-cta').click();
      for (const answer of ['18–22', 'Да, очно', 'B1 · могу объясниться', 'Летом']) {
        await p.getByRole('radio', { name: answer }).click();
        await p.getByTestId('fit-next').click();
      }
      await p.getByText('Предварительный результат подбора').waitFor();
      await p.getByTestId('fit-disclaimer').waitFor();
    });
    await step('программа → заявка требует входа', async () => {
      await p.getByRole('button', { name: /Летняя работа в США для студентов\. Подходит/ }).click();
      await p.getByTestId('program-apply').click();
      await p.getByTestId('login-email').waitFor();
    });
    await step('вход: неверный код показывает ошибку', async () => {
      await p.getByTestId('login-email').fill('anya@example.com');
      await p.getByTestId('login-get-code').click();
      await p.getByTestId('login-code').fill('000000');
      await p.getByTestId('login-verify').click();
      await p.getByText(/Неверный код\. Осталось попыток: 4/).waitFor();
    });
    await step('вход по коду', async () => {
      await p.getByTestId('login-code').fill('123456');
      await p.getByTestId('login-verify').click();
      await p.getByText('Это ваша заявка?').waitFor();
    });
    await step('«это ваша заявка?» → да', async () => {
      await p.getByTestId('link-yes').click();
      await p.getByTestId('apply-submit').waitFor();
    });
    await step('заявка: без согласия не отправляется', async () => {
      await p.getByTestId('apply-submit').click();
      await p.getByText('Нужно согласие на передачу анкеты').waitFor();
    });
    await step('заявка и статус', async () => {
      await p.getByTestId('apply-consent').click();
      await p.getByTestId('apply-submit').click();
      await p.getByTestId('application-current-step').filter({ hasText: 'У менеджера' }).waitFor();
      const confirmation = p.getByTestId('application-sent-confirmation');
      await confirmation.getByRole('heading', { name: 'Заявка отправлена' }).waitFor();
      await confirmation.getByText('Демо: заявка сохранена в этом сеансе и не отправлена менеджеру.').waitFor();
      await p.screenshot({ path: `${OUT}/app-submission-receipt.png` });
    });
    await step('кабинет: новая и привязанная заявки', async () => {
      // Экран заявки — вне вкладок; во вкладки — кнопкой «Спросить Виту».
      await p.getByRole('button', { name: 'Спросить Виту' }).click();
      await tab('Кабинет');
      await p.getByRole('button', { name: /Летняя работа в США для студентов\. У менеджера/ }).waitFor();
      await p.getByRole('button', { name: /Летняя работа в США для студентов\. Отозвана/ }).waitFor();
      await p.getByRole('button', { name: /Летняя работа в США для студентов\. У менеджера/ }).click();
      await p.locator('[data-testid="application-current-step"]:visible').filter({ hasText: 'У менеджера' }).first().waitFor();
      await p.locator('[data-testid="application-sent-confirmation"]:visible').waitFor({ state: 'hidden' });
      await p.getByRole('button', { name: 'Назад', exact: true }).click();
      await p.getByRole('button', { name: /Летняя работа в США для студентов\. Отозвана/ }).click();
      await p.locator('[data-testid="application-withdrawn"]:visible').first().waitFor();
      await p.locator('[data-testid="application-sent-confirmation"]:visible').waitFor({ state: 'hidden' });
      await p.getByRole('button', { name: 'Назад', exact: true }).click();
    });
    await step('Вита отвечает', async () => {
      await tab('Вита');
      await fillStable('vita-input', 'Нужна ли виза?');
      await p.getByTestId('vita-send').click();
      await p.getByText(/Помощь с визой/).waitFor();
    });
    await step('сбой Виты → менеджер', async () => {
      await fillStable('vita-input', 'Сроки оформления? #сбой');
      await p.getByTestId('vita-send').click();
      await p.getByTestId('vita-failure').waitFor();
      await p.getByTestId('vita-to-manager').click();
      await p.getByTestId('contact-from-vita').waitFor();
      const q = await p.getByTestId('contact-question').inputValue();
      if (q !== 'Сроки оформления? #сбой') throw new Error('вопрос не передан менеджеру');
      await p.getByTestId('contact-send').click();
      await p.getByTestId('contact-sent').waitFor();
    });
    await step('офлайн: баннер и каталог из кэша', async () => {
      await p.getByRole('button', { name: 'Назад' }).click();
      await tab('Подбор');
      await visibleText('Сезон в отеле на море').waitFor();
      await p.context().setOffline(true);
      await p.locator('[data-testid="offline-banner"] >> visible=true').first().waitFor();
      await visibleText('Сезон в отеле на море').waitFor();
      await p.context().setOffline(false);
      await p.waitForFunction(() => document.querySelectorAll('[data-testid="offline-banner"]').length === 0);
    });
    await p.close();
  }
  // «Ещё» и его разделы (новая страница, без входа). Скриншоты для людей — deviceScaleFactor 2.
  {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    p.on('pageerror', (e) => flow.errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'log') flow.errors.push(`console.${m.type()}: ${m.text()}`); });
    p.on('request', (r) => { if (!r.url().startsWith('http://localhost:8765')) flow.external.push(r.url()); });
    const step = async (name, fn) => {
      try { await fn(); flow.steps[name] = true; } catch (e) {
        flow.steps[name] = false;
        flow.errors.push(`${name}: ${e.message.split('\n')[0]}`);
        await p.screenshot({ path: `${OUT}/fail-${Object.keys(flow.steps).length}.png` }).catch(() => undefined);
      }
    };
    const back = () => p.getByRole('button', { name: 'Назад', exact: true }).click();
    // Каждый шаг начинается с «Ещё», чтобы сбой одного шага не ронял следующие.
    const toMore = async () => { await p.goto('http://localhost:8765/more'); await p.getByTestId('more-settings').waitFor(); };
    await p.goto('http://localhost:8765/');
    await p.getByText('Куда поедем?').waitFor();
    await step('Ещё: 8 разделов', async () => {
      await p.getByRole('tab', { name: 'Ещё' }).click();
      for (const id of ['faq', 'questionnaire', 'directions', 'process', 'contact', 'about', 'privacy', 'settings']) await p.getByTestId(`more-${id}`).waitFor();
      await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}/app-more.png` });
    });
    await step('FAQ: поиск и категории', async () => {
      await toMore();
      await p.getByTestId('more-faq').click();
      await p.getByTestId('faq-list').waitFor();
      await p.getByRole('button', { name: 'Документы', exact: true }).click();
      await p.getByRole('button', { name: 'Помогаете ли вы с визой?', exact: true }).waitFor();
      if (await p.getByRole('button', { name: 'Как включить тёмную тему?', exact: true }).count()) throw new Error('категория не отфильтровала');
      await p.getByRole('button', { name: 'Все', exact: true }).click();
      await p.getByTestId('faq-search').fill('абракадабра');
      await p.getByTestId('faq-empty').waitFor();
      await p.getByTestId('faq-search').fill('английского');
      await p.getByRole('button', { name: 'Какой нужен уровень английского?', exact: true }).click();
      await p.getByText(/Требования свои у каждой программы/).waitFor();
      await p.getByTestId('faq-search').fill('');
      await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/app-faq.png` });
      await back();
    });
    await step('анкета: демо, проверка полей, отправка, мои анкеты', async () => {
      await toMore();
      await p.getByTestId('more-questionnaire').click();
      await p.getByTestId('questionnaire-demo').waitFor();
      await p.getByTestId('questionnaire-none').waitFor();
      await p.getByTestId('questionnaire-create').click();
      // Под формой в стеке остаётся экран списка: ищем только видимое.
      await p.locator('text=Анкета № 1 >> visible=true').first().waitFor();
      await p.getByTestId('questionnaire-send').click();
      await p.getByTestId('questionnaire-error').filter({ hasText: 'направление' }).waitFor();
      await p.getByRole('button', { name: 'Летняя работа', exact: true }).click();
      await p.getByRole('button', { name: 'Летом', exact: true }).click();
      await p.getByRole('button', { name: 'B1', exact: true }).click();
      await p.getByRole('button', { name: 'Да', exact: true }).click();
      await p.getByTestId('questionnaire-comment').fill('Интересуют США и Европа');
      await p.waitForTimeout(200);
      await p.screenshot({ path: `${OUT}/app-questionnaire.png`, fullPage: true });
      await p.getByTestId('questionnaire-send').click();
      await p.getByTestId('questionnaire-ok').filter({ hasText: 'никуда не ушла' }).waitFor();
      await p.locator('text=Отправлена (демо) >> visible=true').first().waitFor();
      await p.screenshot({ path: `${OUT}/app-questionnaire-sent.png`, fullPage: true });
      await back();
      await p.getByRole('button', { name: /Анкета № 1\. Отправлена \(демо\)/ }).waitFor();
      await p.screenshot({ path: `${OUT}/app-questionnaire-list.png` });
      await back();
    });
    await step('разделы «Ещё» открываются', async () => {
      const checks = [
        ['directions', 'Сезон в отеле на море'],
        ['process', 'Документы'],
        ['contact', 'Связаться с менеджером'],
        ['about', 'О Student Agency'],
        ['privacy', '152-ФЗ'],
      ];
      for (const [id, text] of checks) {
        await toMore();
        await p.getByTestId(`more-${id}`).click();
        await p.locator(`text=${text} >> visible=true`).first().waitFor();
      }
    });
    await step('настройки: тёмная тема и возврат к системной', async () => {
      await toMore();
      await p.getByTestId('more-settings').click();
      const heading = p.getByRole('heading', { name: 'Настройки', exact: true });
      const color = () => heading.evaluate((e) => getComputedStyle(e).color);
      const light = await color();
      await p.getByRole('radio', { name: 'Тёмная', exact: true }).click();
      await p.waitForTimeout(200);
      const dark = await color();
      if (light === dark) throw new Error('цвет текста не изменился');
      await p.screenshot({ path: `${OUT}/app-settings-dark.png` });
      await p.getByRole('radio', { name: 'Как в системе', exact: true }).click();
      await p.waitForTimeout(200);
      if ((await color()) !== light) throw new Error('системная тема не вернулась');
    });
    await p.close();
  }
  // Широкий экран: вкладки — боковым меню слева, тот же набор.
  let sidebar = null;
  {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => flow.errors.push(e.message));
    p.on('request', (r) => { if (!r.url().startsWith('http://localhost:8765')) flow.external.push(r.url()); });
    await p.goto('http://localhost:8765/');
    await p.getByText('Куда поедем?').waitFor();
    await p.waitForTimeout(300);
    const boxes = [];
    for (const name of ['Главная', 'Подбор', 'Кабинет', 'Вита', 'Ещё']) boxes.push(await p.getByRole('tab', { name }).boundingBox());
    const xs = boxes.map((bx) => Math.round(bx.x));
    const ys = boxes.map((bx) => Math.round(bx.y));
    sidebar = { left: Math.max(...xs) < 300 && new Set(xs).size === 1, vertical: ys.every((y, i) => i === 0 || y > ys[i - 1]) };
    flow.steps['широкий экран: боковое меню'] = sidebar.left && sidebar.vertical;
    await p.screenshot({ path: `${OUT}/app-sidebar.png` });
    await p.close();
  }

  console.log(JSON.stringify(results, null, 1));
  console.log(JSON.stringify(flow, null, 1));
  await b.close();
  server.close();

  // Проверки результата: любое нарушение → код выхода 1.
  const EXPECTED_TABS = ['Главная', 'Подбор', 'Кабинет', 'Вита', 'Ещё'];
  const EXPECTED_STEPS = 17;
  const failures = [];
  for (const r of results) {
    if (r.errors.length) failures.push(`${r.scheme}: ошибки JS/консоли: ${r.errors.length}`);
    if (r.external.length) failures.push(`${r.scheme}: запросы за пределы приложения: ${r.external.join(', ')}`);
    if (r.robots !== 'noindex') failures.push(`${r.scheme}: нет meta robots=noindex (получено: ${r.robots})`);
    if (JSON.stringify(r.tabs) !== JSON.stringify(EXPECTED_TABS)) failures.push(`${r.scheme}: вкладки ${JSON.stringify(r.tabs)}, ожидались ${JSON.stringify(EXPECTED_TABS)}`);
    if (r.notFound < 1) failures.push(`${r.scheme}: некорректный адрес программы не дал «не найдена»`);
  }
  if (flow.errors.length) failures.push(`сценарии: ошибки: ${flow.errors.join(' | ')}`);
  if (flow.external.length) failures.push(`сценарии: запросы за пределы приложения: ${flow.external.join(', ')}`);
  for (const [name, ok] of Object.entries(flow.steps)) if (!ok) failures.push(`сценарий не прошёл: ${name}`);
  if (Object.keys(flow.steps).length !== EXPECTED_STEPS) failures.push(`выполнено шагов сценария: ${Object.keys(flow.steps).length} из ${EXPECTED_STEPS}`);
  if (failures.length) {
    console.error('SMOKE FAIL\n- ' + failures.join('\n- '));
    process.exit(1);
  }
  console.log('SMOKE PASS');
})().catch((e) => { console.error('SMOKE FAIL', e.message); server.close(); process.exit(1); });
