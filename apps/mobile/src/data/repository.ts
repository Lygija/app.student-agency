import { z } from 'zod';
import {
  DirectionSchema,
  FitQuestionSchema,
  ProgramFilterSchema,
  ProgramSchema,
  Slug,
  type Direction,
  type FitQuestion,
  type Program,
  type ProgramFilter,
} from './schemas';

/**
 * Контракт данных для экранов. Экраны знают только этот интерфейс.
 * Адаптеры: сейчас только mock. Будущий адаптер (API Student Agency) реализует тот же интерфейс —
 * экраны при замене не меняются. Прямого клиента базы в приложении нет.
 */
export interface ProgramRepository {
  listDirections(): Promise<Direction[]>;
  listPrograms(filter?: ProgramFilter): Promise<Program[]>;
  /** null — программы нет или идентификатор некорректен. */
  getProgram(slug: string): Promise<Program | null>;
  getFitQuestions(): Promise<FitQuestion[]>;
}

/** Описание нарушения: только путь и код, без значений. Совместимо с issue из zod. */
type Issue = { path: readonly PropertyKey[]; code: string };

export class DataValidationError extends Error {
  constructor(where: string, issues: readonly Issue[]) {
    // Только пути и коды ошибок, без значений: в сообщениях не должно оказаться данных пользователя.
    super(`Данные не прошли проверку (${where}): ${issues.map((i) => `${i.path.map(String).join('.') || '·'} ${i.code}`).join('; ')}`);
    this.name = 'DataValidationError';
  }
}

function check<T>(schema: z.ZodType<T>, value: unknown, where: string): T {
  const r = schema.safeParse(value);
  if (!r.success) throw new DataValidationError(where, r.error.issues);
  return r.data;
}

/** Ответ формально валиден, но не соответствует запросу (адаптер вернул «не то»). */
function mismatch(where: string, path: string): never {
  throw new DataValidationError(where, [{ path: [path], code: 'response_mismatch' }]);
}

/**
 * Оборачивает любой адаптер проверкой входов и выходов.
 * Кроме формы данных, сверяет ответ с запросом: нужная программа, соответствие фильтру.
 * Проверка живёт здесь, а не в адаптере, поэтому при замене адаптера она сохраняется.
 */
export function withValidation(inner: ProgramRepository): ProgramRepository {
  return {
    async listDirections() {
      return check(z.array(DirectionSchema), await inner.listDirections(), 'listDirections');
    },
    async listPrograms(filter) {
      const f = filter === undefined ? undefined : check(ProgramFilterSchema, filter, 'listPrograms.filter');
      const list = check(z.array(ProgramSchema), await inner.listPrograms(f), 'listPrograms');
      if (f?.directionId && list.some((p) => p.directionId !== f.directionId)) mismatch('listPrograms', 'directionId');
      if (f?.studentsOnly && list.some((p) => p.student !== 'fulltime')) mismatch('listPrograms', 'student');
      if (new Set(list.map((p) => p.slug)).size !== list.length) mismatch('listPrograms', 'slug');
      return list;
    },
    async getProgram(slug) {
      if (!Slug.safeParse(slug).success) return null;
      const raw = await inner.getProgram(slug);
      if (raw === null) return null;
      const p = check(ProgramSchema, raw, 'getProgram');
      if (p.slug !== slug) mismatch('getProgram', 'slug');
      return p;
    },
    async getFitQuestions() {
      return check(z.array(FitQuestionSchema), await inner.getFitQuestions(), 'getFitQuestions');
    },
  };
}
