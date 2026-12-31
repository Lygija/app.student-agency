/* Экраны Student Agency для макетов и прототипа.
   Только вымышленные данные: программы обобщённые, имена и e-mail — примеры, цен нет (show_prices выключен).
   Без сетевых запросов. Каждая функция возвращает HTML; data-go="маршрут" — переход в прототипе. */
(function (global) {
  'use strict';

  // ---------- иконки (собственные простые контуры, 24×24) ----------
  const P = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    back: '<path d="M15 5 8 12l7 7"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>'
  };
  const ic = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  // Фигурка в духе логотипа
  const figure = (fill) => `<svg class="figure" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="7" r="5" fill="${fill}"/><path d="M6 30c0-9 4-15 10-15s10 6 10 15z" fill="${fill}"/></svg>`;
  const coverArt = () => `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="250" cy="40" r="70" fill="var(--a-solid)" opacity=".22"/>
      <circle cx="60" cy="170" r="80" fill="var(--a-solid)" opacity=".16"/>
      <g transform="translate(150 50) scale(3.2)"><circle cx="16" cy="7" r="5" fill="var(--a-solid)"/><path d="M6 30c0-9 4-15 10-15s10 6 10 15z" fill="var(--a-solid)"/></g></svg>`;

  // ---------- вымышленные данные ----------
  const DIRS = [
    { id: 'summer', title: 'Летняя работа', acc: 'blue' },
    { id: 'hotel', title: 'Отели и курорты', acc: 'amber' },
    { id: 'camp', title: 'Лагеря', acc: 'lime' },
    { id: 'teach', title: 'Учителя', acc: 'purple' },
    { id: 'intern', title: 'Стажировки', acc: 'red' }
  ];
  const FIT = { good: ['b-good', 'Подходит'], maybe: ['b-maybe', 'Возможно'], no: ['b-no', 'Пока нет'] };
  const REC = { open: ['b-good', 'Набор открыт'], soon: ['b-info', 'Скоро'], wait: ['b-neutral', 'Лист ожидания'] };
  const PROGRAMS = [
    { slug: 'hotel', title: 'Сезон в отеле на море', dir: 'Отели и курорты', acc: 'amber', flag: '🇹🇷', country: 'Турция', term: '3–6 мес', age: '18–35 лет', lang: 'английский A2+', rec: 'open', fit: 'good', tags: [] },
    { slug: 'summer', title: 'Летняя работа в США для студентов', dir: 'Летняя работа', acc: 'blue', flag: '🇺🇸', country: 'США', term: 'лето, 3–4 мес', age: 'студенты 18–28', lang: 'английский B1+', rec: 'open', fit: 'maybe', why: 'Нужен английский B1 — у вас A2', tags: ['student', 'summer'] },
    { slug: 'camp', title: 'Вожатый в летнем лагере', dir: 'Лагеря', acc: 'lime', flag: '🇺🇸', country: 'США', term: 'лето, 2–3 мес', age: '18–30 лет', lang: 'английский B1+', rec: 'soon', fit: 'good', tags: ['summer'] },
    { slug: 'teach', title: 'Учитель английского в Азии', dir: 'Учителя', acc: 'purple', flag: '🌏', country: 'Азия', term: '10–12 мес', age: '21–45 лет', lang: 'английский B2+', rec: 'open', fit: 'no', why: 'Нужен диплом о высшем образовании', tags: ['year-round'] }
  ];
  const prog = (slug) => PROGRAMS.find((p) => p.slug === slug) || PROGRAMS[0];

  // ---------- каталог: быстрые фильтры ----------
  // Признаки — теги в PROGRAMS (согласованы с полями age/term/lang карточки): student — «студенты» в возрасте,
  // summer — «лето» в сроке, year-round — срок 10–12 мес, no-english — английский не нужен (сейчас таких программ нет).
  const CATALOG_CHIPS = [['student', 'Для студентов'], ['summer', 'Летом'], ['no-english', 'Без английского'], ['year-round', 'Круглый год']];
  const normText = (v) => v.toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  // Несколько чипов — пересечение; поиск по названию и стране (как поле поиска прототипа) — вместе с чипами.
  const catalogMatch = (p, chips, query) => {
    if (!chips.every((c) => (p.tags || []).includes(c))) return false;
    const hay = normText(p.title + ' ' + p.country);
    return normText(query).split(' ').filter(Boolean).every((w) => hay.includes(w));
  };
  const chipButtons = () => CATALOG_CHIPS.map(([id, label]) => `<button class="chip" type="button" data-chip="${id}" aria-pressed="false"><span class="chip-check">${ic('check', 's')}</span>${label}</button>`).join('');
  const catalogEmpty = (padded) => `<div class="${padded ? 'pad ' : ''}stack" data-catalog-empty style="display:none;--gap:10px"><p class="muted" role="status" data-catalog-empty-text>Ничего не найдено</p><button class="btn secondary m" type="button" data-catalog-reset>Сбросить</button></div>`;
  // Текст пустой выдачи: если включён чип, под который в данных нет ни одной программы (сейчас «Без английского»),
  // честнее сказать «Таких программ пока нет»; иначе (поиск, сочетание чипов) — «Ничего не найдено».
  const catalogEmptyText = (chips) => (chips.some((c) => !PROGRAMS.some((p) => (p.tags || []).includes(c))) ? 'Таких программ пока нет' : 'Ничего не найдено');
  const catalogReset = `<button class="btn ghost" type="button" data-catalog-reset data-catalog-reset-top style="display:none">Сбросить</button>`;
  // Русские формы числа: plural(n, ['программа', 'программы', 'программ']).
  const plural = (n, f) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? f[2] : b === 1 ? f[0] : b >= 2 && b <= 4 ? f[1] : f[2]; };
  // Группы результата подбора — как в приложении (apps/mobile, evaluateAll): «Скоро» с вердиктом good/maybe
  // уходит в отдельную группу «Скоро откроются»; «Скоро» с «пока нет» остаётся в «Пока не подходит».
  const fitGroups = () => ({
    good: PROGRAMS.filter((p) => p.fit === 'good' && p.rec !== 'soon'),
    maybe: PROGRAMS.filter((p) => p.fit === 'maybe' && p.rec !== 'soon'),
    soon: PROGRAMS.filter((p) => p.rec === 'soon' && p.fit !== 'no'),
    no: PROGRAMS.filter((p) => p.fit === 'no')
  });
  const fitTitle = () => { const n = fitGroups().good.length; return n ? `Вам ${n === 1 ? 'подходит' : 'подходят'} ${n} ${plural(n, ['программа', 'программы', 'программ'])}` : 'Подходящих программ пока нет'; };
  // Число вопросов берётся из QUESTIONS (объявлены ниже; функции вызываются после загрузки файла).
  const questionsText = () => { const n = QUESTIONS.length; return `${n} ${plural(n, ['короткий вопрос', 'коротких вопроса', 'коротких вопросов'])}`; };

  // ---------- общие части ----------
  const status = () => '<div class="statusbar"><span class="tnum">9:41</span><span aria-hidden="true">●●● ▮</span></div>';
  // Порядок соответствует apps/mobile/src/navigation/tabs.ts; catalog — прежний адрес макета /programs.
  const NAV = [
    ['home', 'home', 'Главная'], ['catalog', 'compass', 'Подбор'],
    ['cabinet', 'user', 'Кабинет'], ['vita', 'chat', 'Вита'], ['more', 'menu', 'Ещё']
  ];
  const tabs = (on, dot, side = false) => `<nav class="${side ? 'tabbar sidebar' : 'tabbar'}" aria-label="Разделы">
    ${NAV.map(([r, i, t]) =>
      `<button type="button" class="tab${on === r ? ' on' : ''}" data-go="${r}" ${on === r ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${dot === r ? '<span class="dot" aria-label="есть новое"></span>' : ''}</button>`).join('')}</nav>`;
  const appbar = (title, back, extra) => `<div class="appbar">${back ? `<button class="iconbtn" data-go="${back}" aria-label="Назад">${ic('back')}</button>` : ''}<span class="title">${title}</span>${extra || ''}</div>`;
  const fitBadge = (f) => `<span class="badge ${FIT[f][0]}">${FIT[f][1]}</span>`;
  const recBadge = (r) => `<span class="badge ${REC[r][0]}">${REC[r][1]}</span>`;
  const phone = (body, tab, dot) => `${status()}<div class="screen">${body}</div>${tab ? tabs(tab, dot) : ''}`;

  const pcard = (p, s, w) => `<button class="card pcard acc-${p.acc}" data-go="program:${p.slug}" style="${w ? 'width:' + w + 'px;flex:none' : ''}">
    <div class="cover">${coverArt()}<span class="tag">${p.dir}</span></div>
    <div class="stack" style="--gap:4px"><span class="h3">${p.title}</span><span class="facts">${[p.flag + ' ' + p.country, p.term, p.age].map((x) => `<span style="white-space:nowrap">${x}</span>`).join(' · ')}</span></div>
    <div class="row wrap">${recBadge(p.rec)}${s && s.fitted ? fitBadge(p.fit) : ''}</div></button>`;

  // ---------- экраны телефона ----------
  const S = {};

  S.home = (s) => {
    const applied = s.applied;
    const next = applied
      ? `<div class="card nextstep"><span class="overline">Ваша заявка</span><span class="h3">${prog(s.applicationSlug || s.slug || "hotel").title} — у менеджера</span><p class="body-s muted">Менеджер изучает анкету и свяжется с вами по e-mail. Обычно — в течение рабочего дня.</p><button class="btn secondary m" data-go="application">Открыть заявку</button></div>`
      : s.fitted
        ? `<div class="card nextstep"><span class="overline">Следующий шаг</span><span class="h3">${fitTitle()}</span><p class="body-s muted">Посмотрите их и отправьте заявку — менеджер поможет с оформлением.</p><button class="btn primary m" data-go="fit-result">Посмотреть подборку</button></div>`
        : `<div class="card nextstep"><span class="overline">С чего начать</span><span class="h3">Подберём программу за 2 минуты</span><p class="body-s muted">${questionsText()} — без регистрации. Покажем, что подходит, и объясним почему.</p><button class="btn primary m" data-go="fit:0">Подобрать программу</button></div>`;
    return phone(`
      <div class="appbar"><div class="grow stack" style="--gap:2px"><span class="body-s muted">${s.user ? 'Здравствуйте, Аня' : 'Student Agency'}</span><span class="h1">Куда поедем?</span></div>
        <button class="iconbtn" data-go="${s.user ? 'notifications' : 'login'}" aria-label="Уведомления">${ic('bell')}${applied ? '<span class="dot"></span>' : ''}</button></div>
      <div class="pad">${next}</div>
      <div class="stack" style="--gap:10px"><p class="overline pad">Направления</p>
        <div class="scroll-x">${DIRS.map((d) => `<button class="dir-tile acc-${d.acc}" data-go="catalog">${figure('var(--a-solid)')}${d.title}</button>`).join('')}</div></div>
      <div class="stack" style="--gap:10px"><div class="row between pad"><p class="overline">${s.fitted ? 'Подходит вам' : 'Популярные программы'}</p><button class="btn ghost" data-go="catalog">Все</button></div>
        <div class="scroll-x">${PROGRAMS.slice(0, 3).map((p) => pcard(p, s, 250)).join('')}</div></div>
      <div class="pad"><div class="card row" style="--gap:12px"><div class="vita-ava">${ic('chat')}</div><div class="grow stack" style="--gap:2px"><span class="label">Есть вопрос?</span><span class="body-s muted">Вита, ИИ-консультант, ответит сразу</span></div><button class="btn ghost" data-go="vita">Спросить</button></div></div>`, 'home', applied ? 'cabinet' : null);
  };

  S.catalog = (s) => phone(`
    ${appbar('Подбор', null, catalogReset)}
    <div class="pad"><div class="input row" style="--gap:10px">${ic('search', 's')}<span class="muted">Страна, работа, программа…</span></div></div>
    <div class="scroll-x" data-catalog-chips>${chipButtons()}</div>
    <div class="pad stack">${PROGRAMS.map((p) => pcard(p, s)).join('')}</div>
    ${catalogEmpty(true)}`, 'catalog');

  S.program = (s, slug) => {
    const p = prog(slug || s.slug);
    const cta = s.applied ? '<button class="btn secondary block" data-go="application">Моя заявка</button>'
      : s.fitted ? `<button class="btn primary block" data-go="${s.user ? 'apply' : 'login:apply'}">Отправить заявку</button>`
        : '<button class="btn primary block" data-go="fit:0">Подхожу ли я?</button>';
    return phone(`
      ${appbar('', s.programBack || 'catalog', '<button class="iconbtn" aria-label="Поделиться">' + ic('send') + '</button>')}
      <div class="pad acc-${p.acc}"><div class="cover">${coverArt()}<span class="tag">${p.dir}</span></div></div>
      <div class="pad stack"><h1 class="h1">${p.title}</h1><div class="row wrap">${recBadge(p.rec)}${s.fitted ? fitBadge(p.fit) : ''}</div>
        ${s.fitted && p.why ? `<p class="body-s warn">${p.why}</p>` : ''}</div>
      <div class="pad factgrid">${[['Страна', p.flag + ' ' + p.country], ['Срок', p.term], ['Возраст', p.age], ['Язык', p.lang]].map(([k, v]) => `<div class="fact"><span class="caption muted">${k}</span><span class="label">${v}</span></div>`).join('')}</div>
      <div class="pad stack"><h2 class="h2">Кому подходит</h2>
        <div class="req">${ic('check', 's ok')}<span>Возраст ${p.age}${s.fitted ? ' — <span class="muted">вам 20</span>' : ''}</span></div>
        <div class="req">${ic(s.fitted && p.fit !== 'good' ? 'alert' : 'check', 's ' + (s.fitted && p.fit !== 'good' ? 'warn' : 'ok'))}<span>${p.lang[0].toUpperCase() + p.lang.slice(1)}${s.fitted ? ' — <span class="muted">у вас A2</span>' : ''}</span></div>
        <div class="req">${ic('help', 's muted')}<span>Опыт в сервисе — желателен</span></div></div>
      <div class="pad stack"><h2 class="h2">Как поехать</h2><p class="body-s muted">Анкета → разговор с менеджером → документы и собеседование → виза → поездка. Сроки подскажет менеджер.</p>
        <div class="banner info">${ic('doc', 's')}<span>Стоимость расскажет менеджер после заявки.</span></div></div>
      <div class="pad"><button class="btn secondary block" data-go="vita">${ic('chat', 's')}Спросить Виту об этой программе</button></div>
      <div class="sticky">${cta}</div>`);
  };

  const QUESTIONS = [
    { q: 'Сколько вам лет?', hint: 'Программы ограничены по возрасту.', opts: ['17 или меньше', '18–22', '23–28', '29–35', '36 и больше'], pick: 1 },
    { q: 'Вы учитесь?', hint: 'Для части программ нужен статус студента.', opts: ['Да, очно', 'Да, заочно', 'Нет, уже окончил(а)', 'Нет, не учусь'], pick: 0 },
    { q: 'Какой у вас уровень английского?', hint: 'Можно примерно — менеджер уточнит.', opts: ['Не знаю английский', 'A1–A2 · простые фразы', 'B1 · могу объясниться', 'B2 · свободно говорю', 'C1+ · почти как родной'], pick: 1 },
    { q: 'Когда хотите поехать?', hint: 'Выберите ближайший удобный период.', opts: ['Летом 2027', 'Осенью–зимой', 'В любое время', 'Пока не знаю'], pick: 0 }
  ];
  S.fit = (s, step) => {
    const i = Math.min(+step || 0, QUESTIONS.length - 1); const q = QUESTIONS[i]; const last = i === QUESTIONS.length - 1;
    return phone(`
      ${appbar('Подбор программы', i ? 'fit:' + (i - 1) : 'home', `<span class="caption muted tnum" style="padding-right:8px">${i + 1} из ${QUESTIONS.length}</span>`)}
      <div class="pad"><div class="progress" role="progressbar" aria-valuenow="${i + 1}" aria-valuemax="${QUESTIONS.length}"><i style="width:${(i + 1) / QUESTIONS.length * 100}%"></i></div></div>
      <div class="pad stack" style="--gap:6px"><h1 class="h1">${q.q}</h1><p class="body-s muted">${q.hint}</p></div>
      <div class="pad stack" role="radiogroup">${q.opts.map((o, k) => `<button class="option${k === q.pick ? ' on' : ''}" role="radio" aria-checked="${k === q.pick}"><span class="radio"></span>${o}</button>`).join('')}</div>
      ${i === 2 ? '<div class="pad"><button class="btn ghost">Как понять свой уровень?</button></div>' : ''}
      <div class="sticky stack" style="--gap:8px"><button class="btn primary block" data-go="${last ? 'fit-result' : 'fit:' + (i + 1)}">${last ? 'Показать результат' : 'Дальше'}</button>
        <p class="caption muted" style="text-align:center">${s.user ? 'Ответы сохраняются в вашей анкете' : 'Без регистрации. Ответы хранятся только на вашем телефоне'}</p></div>`);
  };

  S['fit-result'] = (s) => {
    const g = fitGroups();
    const sub = g.maybe.length ? ` Ещё ${g.maybe.length === 1 ? 'одна' : g.maybe.length} — если выполнить условия ниже.` : '';
    const goodCard = (p) => `<button class="card row acc-${p.acc}" data-go="program:${p.slug}" style="--gap:12px;border:0;text-align:left;width:100%;color:inherit"><span class="dir-tile" style="width:56px;min-height:56px;padding:10px">${figure('var(--a-solid)')}</span><span class="grow stack" style="--gap:2px"><span class="label">${p.title}</span><span class="body-s muted">${p.flag} ${p.country} · ${p.term}</span></span>${ic('chev', 's muted')}</button>`;
    const group = (key, title, items, card) => items.length ? `<p class="overline" data-group="${key}" style="margin-top:8px">${title} · ${items.length}</p>${items.map(card).join('')}` : '';
    return phone(`
    ${appbar('Результат подбора', 'home')}
    <div class="pad stack" style="--gap:6px"><h1 class="display">${fitTitle()}</h1><p class="muted">По вашим ответам.${sub}</p></div>
    <div class="pad stack">
      ${group('good', 'Подходит', g.good, goodCard)}
      ${group('maybe', 'Возможно', g.maybe, (p) => `<button class="card stack" data-go="program:${p.slug}" style="--gap:6px;border:0;text-align:left;width:100%;color:inherit"><span class="label">${p.title}</span><span class="body-s warn">${p.why}</span></button>`)}
      ${group('soon', 'Скоро откроются', g.soon, (p) => `<button class="card stack" data-go="program:${p.slug}" style="--gap:6px;border:0;text-align:left;width:100%;color:inherit"><span class="label">${p.title}</span><span class="body-s muted">Набор ещё не открыт</span></button>`)}
      ${group('no', 'Пока не подходит', g.no, (p) => `<div class="card stack" style="--gap:6px"><span class="label">${p.title}</span><span class="body-s muted">${p.why}</span></div>`)}</div>
    ${s.user ? '' : '<div class="pad"><div class="banner info">' + ic('shield', 's') + '<span>Войдите по e-mail, чтобы сохранить ответы и отправить заявку. Без входа ответы остаются только на этом телефоне.</span></div></div>'}
    <div class="sticky"><button class="btn primary block" data-go="${s.user ? 'program:hotel' : 'login:fit-result'}">${s.user ? 'Перейти к программе' : 'Сохранить ответы'}</button></div>`);
  };

  S.login = () => phone(`
    ${appbar('', 'home')}
    <div class="pad stack" style="--gap:8px"><h1 class="h1">Вход по e-mail</h1><p class="muted">Пришлём 6 цифр на почту. Пароль не нужен.</p></div>
    <div class="pad stack"><div class="field"><label for="em">E-mail</label><input id="em" class="input" value="anya@example.com" inputmode="email" autocomplete="email"></div>
      <p class="caption muted">Защита от ботов включена. Продолжая, вы принимаете <u>политику конфиденциальности</u>.</p></div>
    <div class="sticky"><button class="btn primary block" data-go="code">Получить код</button></div>`);

  S.code = () => phone(`
    ${appbar('', 'login')}
    <div class="pad stack" style="--gap:8px"><h1 class="h1">Введите код из письма</h1><p class="muted">Отправили 6 цифр на anya•••@example.com. <button class="btn ghost" data-go="login" style="min-height:auto;padding:0">Изменить</button></p></div>
    <div class="pad otp" aria-label="Код из письма"><span>4</span><span>8</span><span>1</span><span>2</span><span class="cur"></span><span></span></div>
    <div class="pad"><p class="body-s muted tnum">${ic('clock', 's')} Отправить снова через 0:42</p></div>
    <div class="sticky"><button class="btn primary block" data-go="consent">Войти</button></div>`);

  S.consent = () => phone(`
    ${appbar('Согласия', null)}
    <div class="pad stack" style="--gap:8px"><h1 class="h1">Перед началом</h1><p class="muted">Мы собираем только то, что нужно для подбора и заявки. Отозвать согласие можно в Кабинете в любой момент.</p></div>
    <div class="pad stack">
      <div class="card check"><span class="box">${ic('check', 's')}</span><div class="stack" style="--gap:4px"><span class="label">Обработка персональных данных</span><span class="body-s muted">Обязательно для аккаунта. Версия 1.0</span></div></div>
      <div class="card check"><span class="box" style="background:var(--surface-sunken);color:transparent">${ic('check', 's')}</span><div class="stack" style="--gap:4px"><span class="label">Новости о программах</span><span class="body-s muted">По желанию. Можно включить позже</span></div></div></div>
    <div class="sticky"><button class="btn primary block" data-go="link">Продолжить</button></div>`);

  S.link = () => phone(`
    ${appbar('', null)}
    <div class="pad stack" style="--gap:8px"><h1 class="h1">Это ваша заявка?</h1><p class="muted">Мы нашли заявку с адресом anya•••@example.com. Если она ваша, она появится в Кабинете.</p></div>
    <div class="pad"><div class="card stack" style="--gap:6px"><span class="overline">Заявка от 12 марта 2026</span><span class="h3">Летняя работа в США для студентов</span><span class="body-s muted">Статус: закрыта менеджером</span></div></div>
    <div class="pad"><div class="banner info">${ic('shield', 's')}<span>Данные не копируются: мы только связываем заявку с вашим аккаунтом. Прежние переписки в Telegram здесь не показываются.</span></div></div>
    <div class="sticky stack" style="--gap:8px"><button class="btn primary block" data-go="after-login">Да, это я</button><button class="btn secondary block" data-go="after-login">Нет, не моя</button></div>`);

  S.apply = (s) => {
    const p = prog(s.slug || 'hotel');
    return phone(`
    ${appbar('Отправка заявки', 'program:' + p.slug)}
    <div class="pad acc-${p.acc}"><div class="card row" style="--gap:12px"><span class="dir-tile" style="width:56px;min-height:56px;padding:10px">${figure('var(--a-solid)')}</span><div class="stack" style="--gap:2px"><span class="label">${p.title}</span><span class="body-s muted">${p.flag} ${p.country} · ${p.term}</span></div></div></div>
    <div class="pad stack"><div class="row between"><h2 class="h2">Ваша анкета</h2><button class="btn ghost" data-go="fit:0">Изменить</button></div>
      <div class="list">${[['Возраст', '18–22'], ['Учёба', 'очно'], ['Английский', 'A1–A2'], ['Когда', 'летом 2027']].map(([k, v]) => `<div class="li"><span class="grow muted">${k}</span><span class="label">${v}</span></div>`).join('')}</div></div>
    <div class="pad stack"><div class="field"><label>E-mail</label><div class="input row muted">anya@example.com</div></div>
      <div class="field"><label for="ph">Телефон <span class="muted">— по желанию</span></label><input id="ph" class="input" placeholder="+7 900 000-00-00"></div>
      <div class="field"><label>Как удобнее связаться</label><div class="row wrap"><button class="chip on">${ic('mail', 's')}E-mail</button><button class="chip">${ic('phone', 's')}Звонок</button><button class="chip">Telegram</button></div></div>
      <div class="check"><span class="box">${ic('check', 's')}</span><span class="body-s">Согласен(на) передать анкету менеджеру Student Agency</span></div></div>
    <div class="sticky"><button class="btn primary block" data-go="applied">Отправить заявку</button></div>`);
  };

  S.applied = (s) => S.application(s, 'receipt');

  S.application = (s, mode) => {
    const p = prog(s.applicationSlug || s.slug || 'hotel');
    const receipt = mode === 'receipt';
    const steps = [['Анкета', 'Заполнена', 'done'], ['Отправлена', '30 ноября, 14:20', 'done'], ['У менеджера', 'Менеджер изучает анкету и свяжется с вами по e-mail. Что дальше: короткий разговор о программе и сроках.', 'now'], ['Оформление', 'Документы, собеседование, виза', ''], ['Готово к поездке', '', '']];
    return phone(`
      ${appbar('Моя заявка', 'cabinet')}
      <div class="pad">${receipt ? `<div class="card stack receipt" role="status"><span class="receipt-check">${ic('check')}</span><h2 class="h2">Заявка отправлена</h2><span class="h3">${p.title}</span><span class="body-s">Отправлена 30 ноября</span><p class="body-s">Демо: заявка сохранена в этом сеансе и не отправлена менеджеру.</p></div>` : `<div class="card stack" style="--gap:6px"><span class="h3">${p.title}</span><span class="body-s muted">Отправлена 30 ноября</span></div>`}</div>
      <div class="pad timeline">${steps.map(([t, d, st], k) => `<div class="step ${st}"><div class="trk"><span class="node">${st === 'done' ? ic('check', 's') : ''}</span>${k < steps.length - 1 ? '<span class="line"></span>' : ''}</div><div class="body stack" style="--gap:2px"><span class="label">${t}</span>${d ? `<span class="body-s muted">${d}</span>` : ''}</div></div>`).join('')}</div>
      <div class="pad stack" style="--gap:8px"><button class="btn secondary block" data-go="vita">${ic('chat', 's')}Спросить Виту</button><button class="btn secondary block" data-go="contact">${ic('headset', 's')}Связаться с менеджером</button><button class="btn ghost">Отозвать заявку</button></div>`);
  };

  S.vita = (s) => {
    if (!s.user && !s.vitaGuest) return phone(`
      ${appbar('Вита', null)}
      <div class="pad stack" style="--gap:14px;margin-top:40px;align-items:center;text-align:center"><div class="vita-ava" style="width:72px;height:72px">${ic('chat')}</div>
        <h1 class="h1">Вита — ИИ-консультант</h1><p class="muted">Отвечает на вопросы о программах, сроках и требованиях. Менеджер подключается к заявке.</p>
        <p class="body-s muted">Без входа — 5 сообщений, история не сохраняется.</p></div>
      <div class="sticky stack" style="--gap:8px"><button class="btn primary block" data-go="vita-guest">Спросить без входа</button><button class="btn secondary block" data-go="login:vita">Войти по e-mail</button></div>`, 'vita');
    const down = s.vitaDown;
    return phone(`
      <div class="appbar"><div class="vita-ava">${ic('chat')}</div><div class="grow stack" style="--gap:0"><span class="label">Вита</span><span class="caption muted">ИИ-консультант · менеджер подключится к заявке</span></div><button class="iconbtn" data-go="contact" aria-label="Связаться с менеджером">${ic('headset')}</button></div>
      ${s.user ? '' : '<div class="pad"><div class="banner info">' + ic('help', 's') + '<span class="tnum">Гостевой режим: осталось 4 сообщения</span></div></div>'}
      <div class="bubbles">
        <div class="bubble me">Хочу поработать летом в отеле, мне 20, английский A2</div>
        <div class="bubble ai">Вам подходит программа «Сезон в отеле на море»: возраст и уровень английского проходят. 👇</div>
        <button class="card pcard acc-amber" data-go="program:hotel" style="max-width:82%;padding:10px"><span class="tag acc">Отели и курорты</span><span class="label">Сезон в отеле на море</span><span class="facts">🇹🇷 Турция · 3–6 мес · ${fitBadge('good')}</span></button>
        <div class="bubble me">А виза входит в сопровождение?</div>
        ${down ? '' : '<div class="bubble ai">Уточню у коллег и вернусь с ответом — пришлю уведомление.</div><div class="bubble team"><span class="overline" style="color:var(--primary)">Команда Student Agency</span><br>Да, помощь с визой входит в сопровождение программы. Подробности расскажет менеджер.</div>'}
      </div>
      ${down ? `<div class="pad"><div class="banner warn" role="alert">${ic('alert', 's')}<div class="stack" style="--gap:8px"><span><b>Вита сейчас не может ответить.</b> Ваше сообщение сохранено — ответим, как только связь восстановится. Если вопрос срочный, напишите менеджеру.</span><div class="row"><button class="btn secondary m" data-go="vita-retry">Повторить</button><button class="btn primary m" data-go="contact">Написать менеджеру</button></div></div></div></div>` : ''}
      <div class="scroll-x"><button class="chip">Как подать заявку?</button><button class="chip">Сроки</button><button class="chip">Нужен ли загранпаспорт?</button></div>
      <div style="margin-top:auto" class="composer"><input class="input" placeholder="Сообщение…" aria-label="Сообщение"><button class="send" aria-label="Отправить" data-go="${s.vitaDown ? 'vita' : 'vita-down'}">${ic('send', 's')}</button></div>`, 'vita');
  };

  S.cabinet = (s) => {
    if (!s.user) return phone(`
      ${appbar('Кабинет', null)}
      <div class="pad stack" style="--gap:14px;margin-top:40px;align-items:center;text-align:center"><div class="avatar" style="background:var(--primary-soft);color:var(--primary)">${ic('user')}</div>
        <h1 class="h1">Ваши заявки и анкета</h1><p class="muted">Войдите по e-mail, чтобы отправлять заявки, видеть их статус и получать ответы команды.</p></div>
      <div class="sticky"><button class="btn primary block" data-go="login:cabinet">Войти по e-mail</button></div>`, 'cabinet');
    return phone(`
      ${appbar('Кабинет', null, `<button class="iconbtn" data-go="notifications" aria-label="Уведомления">${ic('bell')}${s.applied ? '<span class="dot"></span>' : ''}</button>`)}
      <div class="pad row" style="--gap:14px"><span class="avatar">А</span><div class="stack" style="--gap:2px"><span class="h3">Аня</span><span class="body-s muted">anya•••@example.com</span></div></div>
      ${s.applied ? `<div class="pad"><button class="card stack" data-go="application" style="--gap:6px;border:0;text-align:left;width:100%;color:inherit"><span class="overline">Заявка</span><span class="label">${prog(s.applicationSlug || s.slug || "hotel").title}</span><span class="badge b-info">У менеджера</span></button></div>` : ''}
      <div class="pad list">${[['doc', 'Моя анкета', `${QUESTIONS.length} из ${QUESTIONS.length} ответов`, 'fit:0'], ['bell', 'Уведомления', '', 'notifications'], ['shield', 'Согласия', 'Обработка данных, новости', 'consent'], ['user', 'Мои данные', 'Скачать или удалить', ''], ['help', 'Помощь и вопросы', '', ''], ['headset', 'Связаться с менеджером', '', 'contact']].map(([i, t, d, g]) => `<button class="li" ${g ? `data-go="${g}"` : ''}>${ic(i)}<span class="grow stack" style="--gap:0"><span>${t}</span>${d ? `<span class="body-s muted">${d}</span>` : ''}</span>${ic('chev', 's muted')}</button>`).join('')}</div>
      <div class="pad list"><button class="li">${ic('logout')}<span class="grow">Выйти</span></button></div>`, 'cabinet');
  };

  S.contact = (s) => phone(`
    ${appbar('Связаться с менеджером', s.contactBack || 'cabinet')}
    <div class="pad"><p class="muted">Менеджер ответит в рабочее время. Чат с менеджером в приложении появится позже.</p></div>
    <div class="pad stack"><div class="field"><label>Как с вами связаться</label><div class="stack" style="--gap:8px">
      <button class="option on"><span class="radio"></span>${ic('mail', 's')}E-mail · anya•••@example.com</button>
      <button class="option"><span class="radio"></span>${ic('phone', 's')}Звонок</button>
      <button class="option"><span class="radio"></span>${ic('send', 's')}Telegram</button></div></div>
      <div class="field"><label for="q">Ваш вопрос</label><textarea id="q" class="input">Хочу уточнить, входит ли помощь с визой в сопровождение.</textarea><span class="caption muted" style="text-align:right">58 / 500</span></div></div>
    <div class="sticky"><button class="btn primary block" data-go="contact-sent">Отправить</button></div>`);

  S['contact-sent'] = () => phone(`
    <div class="pad stack" style="--gap:14px;margin-top:100px;align-items:center;text-align:center">
      <div style="width:88px;height:88px;border-radius:50%;display:grid;place-items:center;background:var(--primary-soft);color:var(--primary)">${ic('headset')}</div>
      <h1 class="h1">Запрос у менеджера</h1><p class="muted">Ответим на e-mail в рабочее время. Статус запроса — в Кабинете.</p></div>
    <div class="sticky"><button class="btn primary block" data-go="cabinet">В Кабинет</button></div>`);

  S.notifications = () => phone(`
    ${appbar('Уведомления', 'cabinet')}
    <div class="pad list">${[['clipboard', 'Статус заявки изменился', 'Сезон в отеле на море: у менеджера', '5 мин'], ['chat', 'Ответ команды', 'На ваш вопрос о визе', '1 ч'], ['sparkle', 'Открыт набор', 'Вожатый в летнем лагере', 'вчера']].map(([i, t, d, w], k) => `<div class="li"><span class="vita-ava">${ic(i === 'clipboard' ? 'doc' : i)}</span><span class="grow stack" style="--gap:0"><span class="label">${t}</span><span class="body-s muted">${d}</span></span><span class="caption muted">${w}</span>${k === 0 ? '<span class="badge b-no plain" style="padding:0;width:8px;height:8px;border-radius:50%;background:var(--danger)" aria-label="не прочитано"></span>' : ''}</div>`).join('')}</div>`);

  const MORE = [
    ['faq', 'help', 'Частые вопросы', 'Поиск и категории'],
    ['questionnaire', 'doc', 'Анкета', 'Создать, отправить, мои анкеты · демо'],
    ['directions', 'globe', 'Программы и направления', 'Описания программ'],
    ['process', 'list', 'Оформление', 'Этапы и документы'],
    ['contact', 'headset', 'Контакты и менеджер', 'Написать или позвонить'],
    ['about', 'info', 'О Student Agency', 'Кто мы'],
    ['privacy', 'shield', 'Согласие и политика', 'Персональные данные, 152-ФЗ'],
    ['settings', 'settings', 'Настройки', 'Тема оформления']
  ];
  const STUB = 'Заглушка: текст готовит команда Student Agency. Цен и условий здесь нет.';
  const moreList = () => `<div class="list" data-more-list>${MORE.map(([r, i, title, sub]) => `<button class="li" type="button" data-go="${r}">${ic(i)}<span class="grow stack" style="--gap:2px"><span class="label">${title}</span><span class="body-s muted">${sub}</span></span>${ic('chev', 's muted')}</button>`).join('')}</div>`;
  S.more = () => phone(`${appbar('Ещё', null)}<div class="pad stack">${moreList()}<p class="caption muted">Демонстрационные данные: программы и тексты вымышленные.</p></div>`, 'more');
  const infoScreen = (title, body, back = 'more') => phone(`${appbar(title, back)}<div class="pad stack">${body}</div>`);
  const FAQ_CATEGORIES = [['programs','Программы'],['documents','Документы'],['process','Оформление'],['app','Приложение']];
  const FAQ = [
    ['programs', 'Кому подходят программы?', STUB + ' Предварительно проверить себя можно в разделе «Подбор».'],
    ['programs', 'Какой нужен уровень английского?', STUB + ' Требования свои у каждой программы.'],
    ['programs', 'Можно ли поехать, если я не студент?', STUB],
    ['documents', 'Какие документы понадобятся?', STUB + ' Перечень зависит от программы — его назовёт менеджер.'],
    ['documents', 'Помогаете ли вы с визой?', STUB],
    ['process', 'С чего начать оформление?', STUB + ' Этапы описаны в разделе «Оформление».'],
    ['process', 'Как связаться с менеджером?', 'Через раздел «Контакты и менеджер» или из чата с Витой.'],
    ['app', 'Где хранятся мои ответы в подборе?', 'Только в памяти приложения: никуда не отправляются и исчезают после закрытия.'],
    ['app', 'Как включить тёмную тему?', 'В разделе «Ещё» → «Настройки».']
  ];
  S.faq = () => infoScreen('Частые вопросы', `<div data-faq>
    <input class="input" type="search" aria-label="Поиск по вопросам" placeholder="Поиск по вопросам" maxlength="80" data-faq-search>
    <div class="row wrap" style="margin:12px 0">${[['','Все'],...FAQ_CATEGORIES].map(([key,title]) => `<button type="button" class="chip${key ? '' : ' on'}" data-faq-category="${key}" aria-pressed="${!key}">${title}</button>`).join('')}</div>
    <div class="stack" data-faq-list>${FAQ.map(([key,q,a]) => `<details class="card" data-faq-item="${key}"><summary class="label">${q}</summary><p class="body-s">${a}</p></details>`).join('')}</div>
    <div class="stack" data-faq-empty hidden><p class="muted" role="status">Ничего не нашли. Измените запрос или задайте вопрос менеджеру.</p><button class="btn secondary" data-go="contact">Спросить менеджера</button></div>
    </div>`);
  S.questionnaire = (s) => infoScreen('Анкета', `<div class="banner info">Демо: анкета никуда не отправляется. Закроете прототип — анкеты исчезнут.</div><h2 class="h2">Мои анкеты</h2>
    ${(s.questionnaires || []).map((q,i) => `<button class="card li" data-go="questionnaire-edit:${i}"><span class="grow">Анкета № ${i+1}</span><span class="badge b-info">${q.sent ? 'Отправлена (демо)' : 'Черновик'}</span>${ic('chev','s')}</button>`).join('') || '<p class="muted">Анкет пока нет.</p>'}
    <button class="btn primary" data-go="questionnaire-new">Создать анкету</button>`);
  const FORM_FIELDS = [
    ['direction','Направление',DIRS.map(d => d.title)],
    ['period','Когда готовы поехать',['Летом','Осенью или зимой','В любое время','Пока не знаю']],
    ['english','Уровень английского',['Не знаю английский','A1–A2','B1','B2','C1+']],
    ['student','Учитесь очно?',['Да','Нет']]
  ];
  S['questionnaire-edit'] = (s, arg) => {
    const q = (s.questionnaires || [])[Number(arg)];
    if (!q) return infoScreen('Анкета', '<p class="muted">Анкета не найдена.</p>', 'questionnaire');
    return infoScreen('Анкета № ' + (Number(arg)+1), `<p class="muted">Демо: не указывайте личные данные. Ничего не отправляется.</p>
      <form class="stack" data-questionnaire="${Number(arg)}">${FORM_FIELDS.map(([key,title,options]) => `<label class="field"><span>${title}</span><select class="input" name="${key}" required><option value="">Выберите</option>${options.map(o => `<option${q[key] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}
      <button class="btn secondary" type="button" data-questionnaire-save>Сохранить черновик</button><button class="btn primary" type="submit">Отправить (демо)</button>
      <button class="btn ghost" type="button" data-questionnaire-delete>Удалить</button><p class="body-s muted" role="status" data-questionnaire-note></p></form>`, 'questionnaire');
  };
  S.directions = (s) => infoScreen('Программы и направления', `<p class="muted">Демонстрационные описания: программы вымышленные, цен и условий нет.</p>${DIRS.map(d => `<div class="stack"><h2 class="h2">${d.title}</h2>${PROGRAMS.filter(p => p.dir === d.title).map(p => pcard(p,s)).join('') || '<p class="muted">В макете пока нет программ этого направления.</p>'}</div>`).join('')}`);
  S.process = () => infoScreen('Оформление', `<p class="muted">${STUB}</p><div class="card stack"><h2 class="h2">Этапы</h2><ol>${['Подбор программы и заявка','Разговор с менеджером','Документы','Оформление по программе','Подготовка к поездке'].map(t => '<li>'+t+'</li>').join('')}</ol></div><div class="card stack"><h2 class="h2">Документы</h2><p class="muted">Точный перечень зависит от программы и страны — его назовёт менеджер. Ниже — заглушка.</p><ul><li>Документ, удостоверяющий личность</li><li>Подтверждение учёбы — для студенческих программ</li><li>Анкета участника</li></ul></div>`);
  S.about = () => infoScreen('О Student Agency', `<p class="muted">${STUB}</p>`);
  S.privacy = () => infoScreen('Согласие и политика', `<p>Как мы обращаемся с персональными данными (152-ФЗ).</p><p class="warn">Текст политики и согласия готовит юрист. До его утверждения это заглушка.</p>${['Какие данные мы собираем','Зачем','Где хранятся','Как отозвать согласие'].map(t => `<div class="card stack"><h2 class="h3">${t}</h2><p class="muted">${STUB}</p></div>`).join('')}`);
  S.settings = (s) => infoScreen('Настройки', `<div class="stack" role="radiogroup" aria-label="Тема оформления"><span class="label">Тема оформления</span>${[['system','Как в системе'],['light','Светлая'],['dark','Тёмная']].map(([v,t]) => `<button class="option${(s.themePreference || 'system') === v ? ' on' : ''}" type="button" role="radio" aria-checked="${(s.themePreference || 'system') === v}" data-pref-theme="${v}"><span class="radio"></span>${t}</button>`).join('')}</div><p class="muted">Тема меняется только в прототипе.</p>`);

  S.offline = (s) => {
    const html = S.catalog(s);
    return html.replace('<div class="screen">', `<div class="screen"><div class="pad" style="padding-top:8px"><div class="banner warn" role="status">${ic('wifi', 's')}<span>Нет связи. Показываем сохранённые программы — обновим, когда интернет вернётся.</span></div></div>`);
  };

  // ---------- широкие экраны ----------
  const W = {};
  const browser = (url) => `<div class="browserbar"><i></i><i></i><i></i><span class="url">${url}</span></div>`;
  W.home = (s) => `${browser('app.example.com')}<div class="wide-body">${tabs('home', null, true)}<main class="wide-main">
    <div class="row between"><div class="stack" style="--gap:4px"><span class="muted">Student Agency</span><h1 class="display">Куда поедем?</h1></div></div>
    <div class="card nextstep row" style="--gap:24px;padding:24px;flex-direction:row"><div class="grow stack" style="--gap:6px"><span class="overline">С чего начать</span><span class="h2">Подберём программу за 2 минуты</span><p class="muted">${questionsText()} — без регистрации. Покажем, что подходит, и объясним почему.</p></div><button class="btn primary">Подобрать программу</button></div>
    <div class="stack" style="--gap:12px"><p class="overline">Направления</p><div class="row" style="--gap:12px">${DIRS.map((d) => `<button class="dir-tile acc-${d.acc}" style="width:auto;flex:1">${figure('var(--a-solid)')}${d.title}</button>`).join('')}</div></div>
    <div class="stack" style="--gap:12px"><p class="overline">Популярные программы</p><div class="grid3">${PROGRAMS.slice(0, 3).map((p) => pcard(p, s)).join('')}</div></div>
  </main></div>`;

  W.program = (s) => {
    const p = prog('hotel');
    return `${browser('app.example.com/programs/hotel')}<div class="wide-body"><main class="wide-main" style="overflow:hidden">
    <button class="btn ghost wide-back" data-go="catalog">${ic('back','s')}Назад к подбору</button>
    <div class="cols"><div class="stack" style="--gap:20px"><div class="acc-${p.acc}"><div class="cover" style="aspect-ratio:21/9">${coverArt()}<span class="tag">${p.dir}</span></div></div>
      <h1 class="h1">${p.title}</h1>
      <div class="grid2" style="grid-template-columns:repeat(4,1fr)">${[['Страна', p.flag + ' ' + p.country], ['Срок', p.term], ['Возраст', p.age], ['Язык', p.lang]].map(([k, v]) => `<div class="fact"><span class="caption muted">${k}</span><span class="label">${v}</span></div>`).join('')}</div>
      <div class="stack"><h2 class="h2">Кому подходит</h2><div class="req">${ic('check', 's ok')}<span>Возраст ${p.age} — <span class="muted">вам 20</span></span></div><div class="req">${ic('check', 's ok')}<span>Английский A2+ — <span class="muted">у вас A2</span></span></div></div></div>
      <aside class="card stack" style="position:sticky;top:0;--gap:14px;padding:20px"><div class="row wrap">${recBadge(p.rec)}${fitBadge('good')}</div><p class="body-s muted">Стоимость расскажет менеджер после заявки.</p><button class="btn primary block">Отправить заявку</button><button class="btn secondary block">${ic('chat', 's')}Спросить Виту</button></aside></div>
  </main></div>`;
  };

  W.application = () => `${browser('app.example.com/me/applications/1')}<div class="wide-body">
    <main class="wide-main" style="max-width:none"><div class="stack" style="--gap:4px"><button class="btn ghost wide-back" data-go="cabinet">${ic('back','s')}Назад в кабинет</button><h1 class="h1">Сезон в отеле на море</h1></div>
      <div class="cols" style="grid-template-columns:1fr 1fr"><div class="card"><div class="timeline">${[['Анкета', 'Заполнена', 'done'], ['Отправлена', '30 ноября, 14:20', 'done'], ['У менеджера', 'Менеджер изучает анкету и свяжется с вами по e-mail.', 'now'], ['Оформление', '', ''], ['Готово к поездке', '', '']].map(([t, d, st], k) => `<div class="step ${st}"><div class="trk"><span class="node">${st === 'done' ? ic('check', 's') : ''}</span>${k < 4 ? '<span class="line"></span>' : ''}</div><div class="body stack" style="--gap:2px"><span class="label">${t}</span>${d ? `<span class="body-s muted">${d}</span>` : ''}</div></div>`).join('')}</div></div>
      <div class="stack"><div class="card stack" style="--gap:8px"><span class="overline">Что дальше</span><p>Короткий разговор с менеджером о программе и сроках. Подготовьте вопросы — или задайте их Вите заранее.</p></div>
        <div class="card stack" style="--gap:8px"><span class="overline">Нужна помощь?</span><button class="btn secondary block">${ic('chat', 's')}Спросить Виту</button><button class="btn secondary block">${ic('headset', 's')}Связаться с менеджером</button></div></div></div></main></div>`;

  W.more = () => `${browser('app.example.com/more')}<div class="wide-body">${tabs('more', null, true)}<main class="wide-main"><h1 class="h1">Ещё</h1>${moreList()}</main></div>`;
  W.tablet = (s) => `<div class="wide-body">
    <main class="wide-main" style="padding:24px"><div class="row between"><h1 class="h1">Подбор</h1>${catalogReset}</div><div class="input row" style="--gap:10px">${ic('search', 's')}<span class="muted">Страна, работа, программа…</span></div>
    <div class="row wrap" data-catalog-chips>${chipButtons()}</div>
    <div class="grid2">${PROGRAMS.map((p) => pcard(p, s)).join('')}</div>${catalogEmpty(false)}</main></div>${tabs('catalog')}`;

  // Одна логика для телефона (S.catalog, в т. ч. «Нет связи») и планшета/десктопа (W.tablet): делегирование событий,
  // поэтому работает после любой перерисовки. Поле поиска, если страница его подставила (прототип), учитывается вместе с чипами;
  // наш обработчик всплытия срабатывает после обработчика самого поля и выставляет итоговую выдачу.
  const catalogRoot = (el) => { const r = el && el.closest && el.closest('.screen, .wide-main'); return r && r.querySelector('[data-catalog-chips]') ? r : null; };
  function applyCatalog(root) {
    const chips = [...root.querySelectorAll('[data-chip].on')].map((b) => b.getAttribute('data-chip'));
    const field = root.querySelector('.input input');
    const query = field ? field.value : '';
    let shown = 0;
    root.querySelectorAll('.pcard[data-go^="program:"]').forEach((card) => {
      const p = PROGRAMS.find((x) => 'program:' + x.slug === card.getAttribute('data-go'));
      const ok = !p || catalogMatch(p, chips, query);
      card.style.display = ok ? '' : 'none';
      if (ok) shown += 1;
    });
    root.querySelectorAll('[data-catalog-empty]').forEach((e) => { e.style.display = shown ? 'none' : ''; });
    if (!shown) root.querySelectorAll('[data-catalog-empty-text]').forEach((e) => { e.textContent = catalogEmptyText(chips); });
    // Своё сообщение поиска прототипа скрываем: пустой результат показывает наш блок с текстом и «Сбросить».
    root.querySelectorAll('[data-testid="catalog-empty"]').forEach((e) => { e.style.display = 'none'; });
    const active = chips.length > 0 || query.trim() !== '';
    root.querySelectorAll('[data-catalog-reset-top]').forEach((b) => { b.style.display = active ? '' : 'none'; });
  }
  if (global.document) {
    global.document.addEventListener('click', (e) => {
      const chip = e.target.closest && e.target.closest('[data-chip]');
      const reset = !chip && e.target.closest && e.target.closest('[data-catalog-reset]');
      const root = catalogRoot(chip || reset);
      if (!root) return;
      if (chip) {
        const on = !chip.classList.contains('on');
        chip.classList.toggle('on', on);
        chip.setAttribute('aria-pressed', String(on));
      } else {
        root.querySelectorAll('[data-chip].on').forEach((b) => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); });
        const field = root.querySelector('.input input');
        if (field) field.value = '';
      }
      applyCatalog(root);
    });
    global.document.addEventListener('input', (e) => { const root = catalogRoot(e.target); if (root) applyCatalog(root); });
  }

  global.SA = { S, W, PROGRAMS, QUESTIONS, ic, catalogMatch, CATALOG_CHIPS, NAV, MORE };
})(window);
