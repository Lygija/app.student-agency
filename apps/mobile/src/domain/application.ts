import type { ApplicationStatusT } from '@/services/types';

/** Шаги таймлайна заявки по порядку. */
export const APPLICATION_STEPS = ['form', 'submitted', 'manager', 'processing', 'ready'] as const;
export type ApplicationStep = (typeof APPLICATION_STEPS)[number];

/** Номер текущего шага по статусу. Отозванная заявка — без текущего шага (-1). */
export function currentStep(status: ApplicationStatusT): number {
  return status === 'withdrawn' ? -1 : APPLICATION_STEPS.indexOf(status);
}
