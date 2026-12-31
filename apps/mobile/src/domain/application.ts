import type { Application, ApplicationStatusT, Session } from '@/services/types';

/** Шаги таймлайна заявки по порядку. */
export const APPLICATION_STEPS = ['form', 'submitted', 'manager', 'processing', 'ready'] as const;
export type ApplicationStep = (typeof APPLICATION_STEPS)[number];

/** Номер текущего шага по статусу. Отозванная заявка — без текущего шага (-1). */
export function currentStep(status: ApplicationStatusT): number {
  return status === 'withdrawn' ? -1 : APPLICATION_STEPS.indexOf(status);
}

/** Однократное подтверждение успешной отправки, только в текущем сеансе. */
export function createSubmissionReceiptTracker() {
  let receipt: { session: Session; id: string } | null = null;
  return {
    record(session: Session, app: Pick<Application, 'id' | 'status' | 'linked'>) {
      receipt = !app.linked && app.status !== 'withdrawn' ? { session, id: app.id } : null;
    },
    consume(session: Session | null, id: string) {
      const match = receipt !== null && receipt.session === session && receipt.id === id;
      receipt = null;
      return match;
    },
    clear() {
      receipt = null;
    },
  };
}
