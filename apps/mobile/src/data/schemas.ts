import { z } from 'zod';

/** Схемы проверки данных на границе «адаптер ↔ экраны». Всё, что приходит из адаптера, проходит через них. */

export const Slug = z.string().regex(/^[a-z0-9-]{2,64}$/, 'Некорректный идентификатор программы');
export const Accent = z.enum(['blue', 'red', 'amber', 'lime', 'purple']);
export const EnglishLevel = z.enum(['none', 'a1a2', 'b1', 'b2', 'c1']);
export const StudyStatus = z.enum(['fulltime', 'parttime', 'graduate', 'none']);
export const Period = z.enum(['summer', 'winter', 'any', 'unknown']);
export const AgeBand = z.enum(['u17', '18-22', '23-28', '29-35', '36+']);
export const RecruitmentStatus = z.enum(['open', 'soon', 'waitlist', 'closed']);

const Text = (max: number) => z.string().trim().min(1).max(max);

export const DirectionSchema = z.object({
  id: Slug,
  title: Text(40),
  accent: Accent,
});

export const ProgramSchema = z
  .object({
    slug: Slug,
    title: Text(120),
    directionId: Slug,
    country: Text(40),
    flag: z.string().max(8),
    term: Text(40),
    summary: Text(600),
    ageMin: z.number().int().min(14).max(99),
    ageMax: z.number().int().min(14).max(99),
    englishMin: EnglishLevel,
    student: z.enum(['fulltime', 'any']),
    periods: z.array(z.enum(['summer', 'winter', 'any'])).min(1),
    recruitment: RecruitmentStatus,
    steps: z.array(Text(160)).max(10),
    popular: z.boolean(),
  })
  .refine((p) => p.ageMin <= p.ageMax, { message: 'ageMin больше ageMax', path: ['ageMin'] });

export const FitAnswersSchema = z.object({
  age: AgeBand,
  study: StudyStatus,
  english: EnglishLevel,
  period: Period,
});
export const PartialFitAnswersSchema = FitAnswersSchema.partial();

export const FitQuestionSchema = z.object({
  key: z.enum(['age', 'study', 'english', 'period']),
  title: Text(120),
  hint: Text(200),
  options: z.array(z.object({ value: z.string().min(1).max(20), label: Text(60) })).min(2).max(8),
});

export const ProgramFilterSchema = z
  .object({
    query: z.string().trim().max(80).optional(),
    directionId: Slug.optional(),
    studentsOnly: z.boolean().optional(),
  })
  .strict();

export type Direction = z.infer<typeof DirectionSchema>;
export type Program = z.infer<typeof ProgramSchema>;
export type FitAnswers = z.infer<typeof FitAnswersSchema>;
export type PartialFitAnswers = z.infer<typeof PartialFitAnswersSchema>;
export type FitQuestion = z.infer<typeof FitQuestionSchema>;
export type ProgramFilter = z.infer<typeof ProgramFilterSchema>;
export type EnglishLevelT = z.infer<typeof EnglishLevel>;
export type AccentT = z.infer<typeof Accent>;
