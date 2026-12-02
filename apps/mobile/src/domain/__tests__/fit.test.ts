import { ProgramSchema, type FitAnswers, type Program } from '@/data/schemas';
import { programs } from '@/data/mock/fixtures';
import { evaluateAll, evaluateProgram } from '../fit';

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
    expect(r.good.length + r.maybe.length + r.no.length).toBe(all.length);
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
