import type { EnglishLevelT, FitAnswers, Program } from '@/data/schemas';

/**
 * Подбор программы по ответам гостя. Чистые функции, без сети и без хранения.
 * Это ПРЕДВАРИТЕЛЬНАЯ оценка для клиента: окончательно подходимость определяет менеджер.
 */

export type Verdict = 'good' | 'maybe' | 'no';
export type Reason =
  | { code: 'age_out' | 'age_partial'; min: number; max: number }
  | { code: 'student_required' | 'student_parttime' }
  | { code: 'english_one_below' | 'english_below'; need: EnglishLevelT; have: EnglishLevelT }
  | { code: 'period_mismatch' }
  | { code: 'recruitment_closed' };

export interface ProgramFit {
  program: Program;
  verdict: Verdict;
  reasons: Reason[];
}

const ENGLISH_ORDER: readonly EnglishLevelT[] = ['none', 'a1a2', 'b1', 'b2', 'c1'];
export const AGE_BANDS: Record<FitAnswers['age'], readonly [number, number]> = {
  u17: [14, 17],
  '18-22': [18, 22],
  '23-28': [23, 28],
  '29-35': [29, 35],
  '36+': [36, 99],
};
const RANK: Record<Verdict, number> = { good: 0, maybe: 1, no: 2 };
const worst = (a: Verdict, b: Verdict): Verdict => (RANK[a] >= RANK[b] ? a : b);

export function evaluateProgram(program: Program, a: FitAnswers): ProgramFit {
  const reasons: Reason[] = [];
  let verdict: Verdict = 'good';
  const add = (v: Verdict, r: Reason) => {
    verdict = worst(verdict, v);
    reasons.push(r);
  };

  // Возраст: диапазон ответа целиком внутри — подходит; частично — уточнить; не пересекается — нет.
  const [lo, hi] = AGE_BANDS[a.age];
  const range = { min: program.ageMin, max: program.ageMax };
  if (hi < program.ageMin || lo > program.ageMax) add('no', { code: 'age_out', ...range });
  else if (lo < program.ageMin || hi > program.ageMax) add('maybe', { code: 'age_partial', ...range });

  // Учёба.
  if (program.student === 'fulltime') {
    if (a.study === 'parttime') add('maybe', { code: 'student_parttime' });
    else if (a.study !== 'fulltime') add('no', { code: 'student_required' });
  }

  // Английский: на один уровень ниже — «возможно», ниже больше — «пока нет».
  const gap = ENGLISH_ORDER.indexOf(a.english) - ENGLISH_ORDER.indexOf(program.englishMin);
  if (gap === -1) add('maybe', { code: 'english_one_below', need: program.englishMin, have: a.english });
  else if (gap < -1) add('no', { code: 'english_below', need: program.englishMin, have: a.english });

  // Сроки: «любое время» и «не знаю» не ограничивают.
  if (
    (a.period === 'summer' || a.period === 'winter') &&
    !program.periods.includes('any') &&
    !program.periods.includes(a.period)
  ) {
    add('maybe', { code: 'period_mismatch' });
  }

  // Набор: при закрытом наборе программа не может быть «Подходит» — отправить заявку сейчас нельзя.
  // Это «возможно», а не «пока нет»: человек может подойти, когда набор откроется.
  // «Скоро» и «лист ожидания» на вердикт не влияют — их показывает бейдж набора.
  if (program.recruitment === 'closed') add('maybe', { code: 'recruitment_closed' });

  return { program, verdict, reasons };
}

export interface FitResult {
  good: ProgramFit[];
  maybe: ProgramFit[];
  /** Набор «Скоро» при вердикте good или maybe: подходят, но заявку сейчас отправить нельзя. Вердикт не меняется. */
  soon: ProgramFit[];
  no: ProgramFit[];
}

/**
 * Группирует программы: «подходит», «возможно», «скоро откроются», «пока нет».
 * Ничего не скрывается; программа с закрытым набором попадает не выше «возможно» (см. evaluateProgram).
 * Набор «Скоро» при вердикте good/maybe уходит в отдельную группу soon (вердикт тот же); при «пока нет» — остаётся в no.
 * Порядок внутри группы — как во входном списке.
 */
export function evaluateAll(programs: readonly Program[], a: FitAnswers): FitResult {
  const result: FitResult = { good: [], maybe: [], soon: [], no: [] };
  for (const p of programs) {
    const fit = evaluateProgram(p, a);
    if (p.recruitment === 'soon' && fit.verdict !== 'no') result.soon.push(fit);
    else result[fit.verdict].push(fit);
  }
  return result;
}

/**
 * Пояснение над группами результата подбора, когда в «Подходит» пусто:
 * - есть «Возможно» или «Скоро откроются» → 'noneWithOptions' (варианты ниже — обсудить с менеджером);
 * - пусто во всех группах, кроме «Пока не подходит» → 'none';
 * - «Подходит» не пусто → null (пояснения нет).
 */
export type ResultNotice = 'none' | 'noneWithOptions' | null;
export function resultNotice(result: Pick<FitResult, 'good' | 'maybe' | 'soon'>): ResultNotice {
  if (result.good.length > 0) return null;
  return result.maybe.length > 0 || result.soon.length > 0 ? 'noneWithOptions' : 'none';
}

/** Главная кнопка экрана программы: подбор не пройден → «Подхожу ли я?»; набор «Скоро» → «Сообщить, когда откроется». */
export type ProgramAction = 'fit' | 'apply' | 'notify' | 'contact';
export function programAction(verdict: Verdict | null, recruitment: Program['recruitment']): ProgramAction {
  if (verdict === null) return 'fit';
  if (verdict === 'no' || recruitment === 'closed') return 'contact';
  if (recruitment === 'soon') return 'notify';
  return 'apply';
}

/** Можно ли открыть форму заявки: при наборе «Скоро» и закрытом — нет. */
export function canApply(recruitment: Program['recruitment']): boolean {
  return recruitment !== 'soon' && recruitment !== 'closed';
}
