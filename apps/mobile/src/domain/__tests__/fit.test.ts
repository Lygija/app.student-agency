import { ProgramSchema, type FitAnswers, type Program } from '@/data/schemas';
import { programs } from '@/data/mock/fixtures';
import { canApply, evaluateAll, evaluateProgram, programAction, resultNotice, type ProgramFit } from '../fit';

const base: Program = ProgramSchema.parse({
  slug: 'test-program',
  title: 'Тестовая программа',
  directionId: 'summer',
  country: 'Страна',
  flag: '🏳️',
  term: '3 мес',
  summary: 'Описание',
  ageMin: 18,
  ageMax: 28,
  englishMin: 'b1',
  student: 'fulltime',
  periods: ['summer'],
  recruitment: 'open',
  steps: [],
  popular: false,
});
const ideal: FitAnswers = { age: '18-22', study: 'fulltime', english: 'b1', period: 'summer' };
const verdict = (p: Partial<Program>, a: Partial<FitAnswers>) => evaluateProgram({ ...base, ...p }, { ...ideal, ...a });

describe('evaluateProgram — возраст', () => {
  it('диапазон ответа внутри диапазона программы → подходит', () => {
    expect(verdict({}, {}).verdict).toBe('good');
  });
  it('частичное пересечение → возможно, с причиной и границами', () => {
    const r = verdict({ ageMin: 20 }, {});
    expect(r.verdict).toBe('maybe');
    expect(r.reasons).toEqual([{ code: 'age_partial', min: 20, max: 28 }]);
  });
  it('нет пересечения → пока нет', () => {
    expect(verdict({}, { age: '36+' }).reasons[0]).toEqual({ code: 'age_out', min: 18, max: 28 });
    expect(verdict({}, { age: 'u17' }).verdict).toBe('no');
  });
});

describe('evaluateProgram — учёба', () => {
  it('нужна очная форма: заочно → возможно', () => {
    expect(verdict({}, { study: 'parttime' })).toMatchObject({ verdict: 'maybe', reasons: [{ code: 'student_parttime' }] });
  });
  it('нужна очная форма: не учится или окончил → пока нет', () => {
    expect(verdict({}, { study: 'graduate' }).verdict).toBe('no');
    expect(verdict({}, { study: 'none' }).reasons[0]?.code).toBe('student_required');
  });
  it('учёба не обязательна → не влияет', () => {
    expect(verdict({ student: 'any' }, { study: 'none' }).verdict).toBe('good');
  });
});

describe('evaluateProgram — английский', () => {
  it('выше требования → подходит', () => {
    expect(verdict({}, { english: 'c1' }).verdict).toBe('good');
  });
  it('на один уровень ниже → возможно, с уровнями', () => {
    expect(verdict({}, { english: 'a1a2' }).reasons).toEqual([{ code: 'english_one_below', need: 'b1', have: 'a1a2' }]);
  });
  it('ниже больше чем на уровень → пока нет', () => {
    expect(verdict({}, { english: 'none' })).toMatchObject({ verdict: 'no', reasons: [{ code: 'english_below' }] });
  });
});

describe('evaluateProgram — сроки и итог', () => {
  it('другой сезон → возможно; «любое время» и «не знаю» не ограничивают', () => {
    expect(verdict({}, { period: 'winter' }).reasons).toEqual([{ code: 'period_mismatch' }]);
    expect(verdict({}, { period: 'any' }).verdict).toBe('good');
    expect(verdict({}, { period: 'unknown' }).verdict).toBe('good');
    expect(verdict({ periods: ['any'] }, { period: 'winter' }).verdict).toBe('good');
  });
  it('итог — худший из критериев; причины не теряются', () => {
    const r = verdict({}, { english: 'a1a2', study: 'none', period: 'winter' });
    expect(r.verdict).toBe('no');
    expect(r.reasons.map((x) => x.code).sort()).toEqual(['english_one_below', 'period_mismatch', 'student_required']);
  });
});

describe('evaluateProgram — статус набора', () => {
  it('закрытый набор при идеальных ответах → не «Подходит», а «возможно» с причиной', () => {
    const r = verdict({ recruitment: 'closed' }, {});
    expect(r.verdict).toBe('maybe');
    expect(r.reasons).toEqual([{ code: 'recruitment_closed' }]);
  });
  it('закрытый набор не смягчает «пока нет» и не теряет другие причины', () => {
    const r = verdict({ recruitment: 'closed' }, { study: 'none' });
    expect(r.verdict).toBe('no');
    expect(r.reasons.map((x) => x.code).sort()).toEqual(['recruitment_closed', 'student_required']);
  });
  it.each(['open', 'soon', 'waitlist'] as const)('набор «%s» на вердикт не влияет', (recruitment) => {
    expect(verdict({ recruitment }, {})).toEqual(expect.objectContaining({ verdict: 'good', reasons: [] }));
  });
  it('evaluateAll: закрытая программа никогда не попадает в группу «Подходит»', () => {
    const open = { ...base, slug: 'open-one' };
    const closed = { ...base, slug: 'closed-one', recruitment: 'closed' as const };
    const r = evaluateAll([open, closed], ideal);
    expect(r.good.map((f) => f.program.slug)).toEqual(['open-one']);
    expect(r.maybe.map((f) => f.program.slug)).toEqual(['closed-one']);
  });
});

describe('evaluateAll на вымышленных данных', () => {
  const all = programs.map((p) => ProgramSchema.parse(p));
  it('каждая программа попадает ровно в одну группу, порядок сохраняется', () => {
    const r = evaluateAll(all, ideal);
    expect(r.good.length + r.maybe.length + r.soon.length + r.no.length).toBe(all.length);
    const goodSlugs = r.good.map((f) => f.program.slug);
    expect(goodSlugs).toEqual(all.filter((p) => goodSlugs.includes(p.slug)).map((p) => p.slug));
  });
  it('студент 18–22, B1, летом: «Летняя работа в США» подходит, «Учитель в Азии» — возможно (возраст и английский)', () => {
    const r = evaluateAll(all, ideal);
    expect(r.good.map((f) => f.program.slug)).toContain('summer-work-usa');
    const teacher = r.maybe.find((f) => f.program.slug === 'english-teacher-asia');
    expect(teacher?.reasons.map((x) => x.code).sort()).toEqual(['age_partial', 'english_one_below']);
  });
  it('не учится, без английского: программа для студентов с B1 — пока нет', () => {
    const r = evaluateAll(all, { age: '23-28', study: 'none', english: 'none', period: 'any' });
    expect(r.no.map((f) => f.program.slug)).toContain('summer-work-usa');
  });
  it('не мутирует входные данные', () => {
    const copy = JSON.stringify(all);
    evaluateAll(all, ideal);
    expect(JSON.stringify(all)).toBe(copy);
  });
});

describe('evaluateAll — группа «Скоро откроются» (soon)', () => {
  const prog = (slug: string, p: Partial<Program>) => ({ ...base, slug, ...p });
  it('набор «Скоро» + вердикт good → в soon, не в good; вердикт остаётся good', () => {
    const r = evaluateAll([prog('soon-good', { recruitment: 'soon' })], ideal);
    expect(r.good).toEqual([]);
    expect(r.soon.map((f) => [f.program.slug, f.verdict])).toEqual([['soon-good', 'good']]);
  });
  it('набор «Скоро» + вердикт maybe → в soon, не в maybe; причины сохраняются', () => {
    const r = evaluateAll([prog('soon-maybe', { recruitment: 'soon', ageMin: 20 })], ideal);
    expect(r.maybe).toEqual([]);
    expect(r.soon[0]).toMatchObject({ verdict: 'maybe', reasons: [{ code: 'age_partial', min: 20, max: 28 }] });
  });
  it('набор «Скоро» + вердикт no → остаётся в no', () => {
    const r = evaluateAll([prog('soon-no', { recruitment: 'soon' })], { ...ideal, age: '36+' });
    expect(r.soon).toEqual([]);
    expect(r.no.map((f) => f.program.slug)).toEqual(['soon-no']);
  });
  it('«лист ожидания», «открыт» и «закрыт» в soon не попадают', () => {
    const r = evaluateAll([prog('w', { recruitment: 'waitlist' }), prog('o', { recruitment: 'open' }), prog('c', { recruitment: 'closed' })], ideal);
    expect(r.soon).toEqual([]);
    expect(r.good.map((f) => f.program.slug)).toEqual(['w', 'o']);
    expect(r.maybe.map((f) => f.program.slug)).toEqual(['c']);
  });
  it('порядок внутри soon — как во входном списке; счётчики групп сходятся', () => {
    const list = [prog('a', { recruitment: 'soon' }), prog('b', { recruitment: 'open' }), prog('c', { recruitment: 'soon', ageMin: 20 }), prog('d', { recruitment: 'soon' })];
    const r = evaluateAll(list, ideal);
    expect(r.soon.map((f) => f.program.slug)).toEqual(['a', 'c', 'd']);
    expect([r.good.length, r.maybe.length, r.soon.length, r.no.length]).toEqual([1, 0, 3, 0]);
  });
  it('вымышленные данные: «Вожатый в летнем лагере» (Скоро) — в soon, не в «Подходит»; лист ожидания — по вердикту', () => {
    const all = programs.map((p) => ProgramSchema.parse(p));
    const r = evaluateAll(all, { age: '18-22', study: 'fulltime', english: 'b2', period: 'summer' });
    expect(r.soon.map((f) => f.program.slug)).toEqual(['camp-counselor']);
    expect(r.good.map((f) => f.program.slug)).not.toContain('camp-counselor');
    const waitlist = [...r.good, ...r.maybe, ...r.no].find((f) => f.program.slug === 'internship-europe');
    expect(waitlist).toBeDefined();
  });
});

describe('кнопка экрана программы и доступ к форме заявки', () => {
  it('без подбора — «Подхожу ли я?» при любом наборе', () => {
    for (const rec of ['open', 'soon', 'waitlist', 'closed'] as const) expect(programAction(null, rec)).toBe('fit');
  });
  it('«Скоро» при good/maybe — «Сообщить, когда откроется»; при no — связь с менеджером', () => {
    expect(programAction('good', 'soon')).toBe('notify');
    expect(programAction('maybe', 'soon')).toBe('notify');
    expect(programAction('no', 'soon')).toBe('contact');
  });
  it('open, waitlist, closed — как раньше', () => {
    expect(programAction('good', 'open')).toBe('apply');
    expect(programAction('maybe', 'waitlist')).toBe('apply');
    expect(programAction('maybe', 'closed')).toBe('contact');
    expect(programAction('no', 'open')).toBe('contact');
  });
  it('форма заявки закрыта для «Скоро» и «закрыт», открыта для «открыт» и «лист ожидания»', () => {
    expect([canApply('open'), canApply('waitlist'), canApply('soon'), canApply('closed')]).toEqual([true, true, false, false]);
  });
});

describe('resultNotice — пояснение при пустом «Подходит»', () => {
  const f = (slug: string): ProgramFit => ({ program: { ...base, slug }, verdict: 'maybe', reasons: [] });
  it('good пуст, maybe не пуст → мягкое пояснение с вариантами', () => {
    expect(resultNotice({ good: [], maybe: [f('a')], soon: [] })).toBe('noneWithOptions');
  });
  it('good пуст, есть только soon → мягкое пояснение', () => {
    expect(resultNotice({ good: [], maybe: [], soon: [f('a')] })).toBe('noneWithOptions');
  });
  it('пусто всё (good, maybe, soon) → старое «подходящих нет»', () => {
    expect(resultNotice({ good: [], maybe: [], soon: [] })).toBe('none');
  });
  it('good не пуст → пояснения нет', () => {
    expect(resultNotice({ good: [f('a')], maybe: [f('b')], soon: [f('c')] })).toBeNull();
  });
  it('вымышленные данные, 18–22 / очно / B1 / зима: «Подходит» пуст, «Возможно» 4, «Скоро» 1 → мягкое пояснение', () => {
    const all = programs.map((p) => ProgramSchema.parse(p));
    const r = evaluateAll(all, { age: '18-22', study: 'fulltime', english: 'b1', period: 'winter' });
    expect([r.good.length, r.maybe.length, r.soon.length]).toEqual([0, 4, 1]);
    expect(resultNotice(r)).toBe('noneWithOptions');
  });
});
