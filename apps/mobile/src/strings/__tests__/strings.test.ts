import { PROGRAM_FORMS, fmt, plural, strings } from '../index';

describe('plural (русский)', () => {
  it.each([
    [1, 'программа'], [2, 'программы'], [4, 'программы'], [5, 'программ'], [11, 'программ'],
    [12, 'программ'], [14, 'программ'], [21, 'программа'], [22, 'программы'], [25, 'программ'], [0, 'программ'], [111, 'программ'],
  ])('%d → %s', (n, form) => expect(plural(n, PROGRAM_FORMS)).toBe(form));
});

describe('fmt', () => {
  it('подставляет параметры', () => expect(fmt('{a} и {b}', { a: 1, b: 'два' })).toBe('1 и два'));
  it('неизвестный параметр остаётся видимым', () => expect(fmt('{a} {x}', { a: 1 })).toBe('1 {x}'));
});

describe('строки интерфейса', () => {
  const all: string[] = [];
  const walk = (o: unknown) => {
    if (typeof o === 'string') all.push(o);
    else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  };
  walk(strings);
  it('нет пустых строк', () => expect(all.every((s) => s.trim().length > 0)).toBe(true));
  it('обращение на «вы»: нет «ты/тебе/твой» и «Привет»', () => {
    const informal = /(^|[^а-яё])(ты|тебе|тебя|твой|твоя|твои|твоих|тобой)([^а-яё]|$)|Привет/i;
    expect(all.filter((s) => informal.test(s))).toEqual([]);
  });
});

describe('строки набора «Скоро»', () => {
  it('группа, пометка и кнопка — точные тексты', () => {
    expect(strings.fit.groupSoon).toBe('Скоро откроются');
    expect(strings.fit.soonNote).toBe('Набор ещё не открыт');
    expect(strings.program.notifySoon).toBe('Сообщить, когда откроется');
  });
  it('пометка после нажатия честно говорит, что в демо ничего не отправляется', () => {
    expect(strings.program.notifySoonDone).toMatch(/В демо напоминание не создаётся и никуда не отправляется/);
  });
});

describe('пояснение при пустом «Подходит»', () => {
  it('новая строка с вариантами и старая — точные тексты', () => {
    expect(strings.fit.resultNoneWithOptions).toBe('Точно подходящих программ пока нет — ниже варианты, которые стоит обсудить с менеджером.');
    expect(strings.fit.resultNone).toBe('По вашим ответам подходящих программ нет. Менеджер может предложить варианты.');
  });
});
