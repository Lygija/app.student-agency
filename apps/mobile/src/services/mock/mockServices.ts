import {
  ApplicationInputSchema,
  ContactRequestSchema,
  Email,
  Id,
  OtpCode,
  ServiceError,
  VitaMessageSchema,
  type Application,
  type LinkCandidate,
  type Services,
  type Session,
} from '../types';

/**
 * Мок-сервисы: всё в памяти, без сети, только ВЫМЫШЛЕННЫЕ данные.
 * Демо-подсказки для прототипа: код из письма — DEMO_CODE; прежняя заявка есть у DEMO_LINK_EMAIL;
 * сообщение Вите, содержащее DEMO_VITA_FAILURE, имитирует недоступность Виты.
 */
export const DEMO_CODE = '123456';
export const DEMO_LINK_EMAIL = 'anya@example.com';
export const DEMO_VITA_FAILURE = '#сбой';

const RESEND_SEC = 60;
const CODE_TTL_SEC = 600;
const MAX_ATTEMPTS = 5;

/** Вымышленные прежние заявки (как будто из другого канала) по e-mail. */
const PRIOR: Record<string, LinkCandidate[]> = {
  [DEMO_LINK_EMAIL]: [
    { id: 'prior-0312', programTitle: 'Летняя работа в США для студентов', createdAt: '2026-03-12T10:00:00.000Z', status: 'closed' },
  ],
};

/** Заготовленные ответы Виты: без обещаний, решения — за менеджером. */
function cannedReply(text: string): string {
  const t = text.toLocaleLowerCase('ru');
  if (t.includes('виз')) return 'Помощь с визой обычно входит в сопровождение программы. Подробности по вашей ситуации подскажет менеджер.';
  if (t.includes('англ')) return 'Требования к английскому у программ разные. Пройдите подбор — я покажу, где ваш уровень подходит, а где нужно подтянуть.';
  if (t.includes('срок') || t.includes('когда')) return 'Сроки зависят от программы и сезона. Откройте карточку программы — там есть ориентиры, а точные даты назовёт менеджер.';
  return 'Спасибо за вопрос! Это демо-ответ: в настоящем приложении Вита ответит по базе знаний агентства, а сложные вопросы передаст менеджеру.';
}

interface CodeState { sentAt: number; attempts: number }

export function createMockServices(options: { now?: () => number; idFactory?: () => string } = {}): Services {
  const now = options.now ?? (() => Date.now());
  let seq = 0;
  const newId = options.idFactory ?? (() => `demo-${(++seq).toString().padStart(4, '0')}`);

  const codes = new Map<string, CodeState>();
  const applications = new Map<string, Application[]>(); // по e-mail
  const byIdempotency = new Map<string, Application>();
  const resolvedCandidates = new Set<string>(); // `${email}:${id}`

  const email = (raw: string) => {
    const r = Email.safeParse(raw);
    if (!r.success) throw new ServiceError('invalid_input');
    return r.data;
  };
  const requireSession = (s: Session | null): Session => {
    if (!s) throw new ServiceError('not_signed_in');
    return { email: email(s.email) };
  };
  const listOf = (e: string) => applications.get(e) ?? [];

  return {
    auth: {
      async requestCode(raw) {
        const e = email(raw);
        const prev = codes.get(e);
        const elapsed = prev ? (now() - prev.sentAt) / 1000 : Infinity;
        if (elapsed < RESEND_SEC) throw new ServiceError('too_soon', { retryInSec: Math.ceil(RESEND_SEC - elapsed) });
        codes.set(e, { sentAt: now(), attempts: 0 });
        return { resendInSec: RESEND_SEC };
      },
      async verifyCode(raw, code) {
        const e = email(raw);
        const state = codes.get(e);
        if (!state) throw new ServiceError('code_expired');
        if ((now() - state.sentAt) / 1000 > CODE_TTL_SEC) {
          codes.delete(e);
          throw new ServiceError('code_expired');
        }
        if (state.attempts >= MAX_ATTEMPTS) throw new ServiceError('locked');
        if (!OtpCode.safeParse(code).success || code !== DEMO_CODE) {
          state.attempts += 1;
          const left = MAX_ATTEMPTS - state.attempts;
          throw new ServiceError(left > 0 ? 'wrong_code' : 'locked', { attemptsLeft: Math.max(0, left) });
        }
        codes.delete(e);
        return { email: e };
      },
    },

    account: {
      async linkCandidates(session) {
        const s = requireSession(session);
        return (PRIOR[s.email] ?? []).filter((c) => !resolvedCandidates.has(`${s.email}:${c.id}`));
      },
      async confirmLink(session, candidateId) {
        const s = requireSession(session);
        const c = (PRIOR[s.email] ?? []).find((x) => x.id === candidateId);
        if (!c || resolvedCandidates.has(`${s.email}:${c.id}`)) throw new ServiceError('not_found');
        resolvedCandidates.add(`${s.email}:${c.id}`);
        // Связь, а не копия: заявка появляется в кабинете с пометкой linked.
        applications.set(s.email, [
          ...listOf(s.email),
          {
            id: c.id,
            programSlug: 'summer-work-usa',
            programTitle: c.programTitle,
            createdAt: c.createdAt,
            status: c.status === 'closed' ? 'withdrawn' : 'manager',
            contactMethod: 'email',
            linked: true,
          },
        ]);
      },
      async declineLink(session, candidateId) {
        const s = requireSession(session);
        if (!(PRIOR[s.email] ?? []).some((x) => x.id === candidateId)) throw new ServiceError('not_found');
        resolvedCandidates.add(`${s.email}:${candidateId}`);
      },
      async listApplications(session) {
        const s = requireSession(session);
        return [...listOf(s.email)].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      },
      async getApplication(session, id) {
        const s = requireSession(session);
        if (!Id.safeParse(id).success) return null;
        return listOf(s.email).find((a) => a.id === id) ?? null;
      },
      async submitApplication(session, input, idempotencyKey) {
        const s = requireSession(session);
        if (!Id.safeParse(idempotencyKey).success) throw new ServiceError('invalid_input');
        const key = `${s.email}:${idempotencyKey}`;
        const existing = byIdempotency.get(key);
        if (existing) return existing;
        const parsed = ApplicationInputSchema.safeParse(input);
        if (!parsed.success) throw new ServiceError('invalid_input');
        const app: Application = {
          id: newId(),
          programSlug: parsed.data.programSlug,
          programTitle: parsed.data.programTitle,
          createdAt: new Date(now()).toISOString(),
          // Мок: заявка сразу «у менеджера» — в настоящей системе статус придёт из CRM.
          status: 'manager',
          contactMethod: parsed.data.contactMethod,
          linked: false,
        };
        byIdempotency.set(key, app);
        applications.set(s.email, [...listOf(s.email), app]);
        return app;
      },
      async withdrawApplication(session, id) {
        const s = requireSession(session);
        const list = listOf(s.email);
        const i = list.findIndex((a) => a.id === id);
        if (i < 0) throw new ServiceError('not_found');
        const updated = { ...list[i]!, status: 'withdrawn' as const };
        applications.set(s.email, list.map((a, k) => (k === i ? updated : a)));
        return updated;
      },
    },

    vita: {
      async send(session, text) {
        requireSession(session);
        const t = VitaMessageSchema.safeParse(text);
        if (!t.success) throw new ServiceError('invalid_input');
        if (t.data.includes(DEMO_VITA_FAILURE)) throw new ServiceError('vita_unavailable');
        return { text: cannedReply(t.data) };
      },
    },

    contact: {
      async createRequest(session, request) {
        const r = ContactRequestSchema.safeParse(request);
        if (!r.success) throw new ServiceError('invalid_input');
        // Гостю нужен e-mail для ответа; вошедшему — e-mail из сессии.
        if (!session && !r.data.email) throw new ServiceError('invalid_input');
        return { id: newId(), status: 'received' };
      },
    },
  };
}
