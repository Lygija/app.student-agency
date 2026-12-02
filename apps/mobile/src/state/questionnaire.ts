import { z } from 'zod';
import { EnglishLevel, Period, Slug } from '@/data/schemas';

/**
 * Анкета — ДЕМО. Чистая логика без побочных эффектов: ничего не отправляет и не сохраняет.
 * Поля намеренно без личных данных (нет имени, телефона, документов).
 */
export const QuestionnaireStatus = z.enum(['draft', 'sent']);
export const QuestionnaireId = z.string().regex(/^q-[0-9]{1,6}$/);

export const QuestionnaireFieldsSchema = z.object({
  directionId: Slug.optional(),
  period: Period.optional(),
  english: EnglishLevel.optional(),
  student: z.boolean().optional(),
  comment: z.string().max(500),
});
export type QuestionnaireFields = z.infer<typeof QuestionnaireFieldsSchema>;

export interface Questionnaire extends QuestionnaireFields {
  id: string;
  n: number;
  status: z.infer<typeof QuestionnaireStatus>;
  updatedAt: number;
}

export const REQUIRED_FOR_SEND = ['directionId', 'period', 'english', 'student'] as const;
export type RequiredField = (typeof REQUIRED_FOR_SEND)[number];

export function createQuestionnaire(list: readonly Questionnaire[], now: number): { list: Questionnaire[]; created: Questionnaire } {
  const n = list.reduce((m, q) => Math.max(m, q.n), 0) + 1;
  const created: Questionnaire = { id: `q-${n}`, n, status: 'draft', comment: '', updatedAt: now };
  return { list: [created, ...list], created };
}

/** Изменить черновик. Отправленную анкету менять нельзя; некорректные значения не принимаются. */
export function updateQuestionnaire(list: readonly Questionnaire[], id: string, patch: Partial<QuestionnaireFields>, now: number): Questionnaire[] | null {
  const cur = list.find((q) => q.id === id);
  if (!cur || cur.status !== 'draft') return null;
  const fields = QuestionnaireFieldsSchema.safeParse({ ...pick(cur), ...patch });
  if (!fields.success) return null;
  return list.map((q) => (q.id === id ? { ...q, ...fields.data, updatedAt: now } : q));
}

export function missingForSend(q: QuestionnaireFields): RequiredField[] {
  return REQUIRED_FOR_SEND.filter((k) => q[k] === undefined);
}

/** «Отправить» в демо = только сменить статус. Возвращает недостающие поля, если отправлять рано. */
export function sendQuestionnaire(list: readonly Questionnaire[], id: string, now: number): { list: Questionnaire[] } | { missing: RequiredField[] } | null {
  const cur = list.find((q) => q.id === id);
  if (!cur || cur.status !== 'draft') return null;
  const missing = missingForSend(cur);
  if (missing.length) return { missing };
  return { list: list.map((q) => (q.id === id ? { ...q, status: 'sent' as const, updatedAt: now } : q)) };
}

export function removeQuestionnaire(list: readonly Questionnaire[], id: string): Questionnaire[] {
  return list.filter((q) => q.id !== id);
}

function pick(q: Questionnaire): QuestionnaireFields {
  return { directionId: q.directionId, period: q.period, english: q.english, student: q.student, comment: q.comment };
}
