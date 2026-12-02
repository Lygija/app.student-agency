import { z } from 'zod';
import { FitAnswersSchema, Slug } from '@/data/schemas';

/**
 * Контракты сервисов приложения: вход, аккаунт и заявки, Вита, запрос менеджеру.
 * Экраны знают только эти интерфейсы. Сейчас есть только мок-реализация (src/services/mock);
 * будущий адаптер к API Student Agency реализует те же интерфейсы — экраны не меняются.
 */

export const Email = z
  .string()
  .trim()
  .max(120)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Некорректный e-mail')
  .transform((s) => s.toLowerCase());
export const OtpCode = z.string().regex(/^\d{6}$/, 'Код — 6 цифр');
/** Телефон по желанию: цифры, пробелы, скобки, дефисы, необязательный «+»; 7–15 цифр. */
export const Phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/)
  .refine((s) => (s.match(/\d/g) ?? []).length >= 7 && (s.match(/\d/g) ?? []).length <= 15, 'Некорректный телефон');
export const ContactMethod = z.enum(['email', 'phone', 'telegram']);
export const Id = z.string().regex(/^[a-z0-9-]{4,64}$/);

export const SessionSchema = z.object({ email: Email });
export type Session = z.infer<typeof SessionSchema>;

export const ApplicationStatus = z.enum(['submitted', 'manager', 'processing', 'ready', 'withdrawn']);
export type ApplicationStatusT = z.infer<typeof ApplicationStatus>;

export const ApplicationSchema = z.object({
  id: Id,
  programSlug: Slug,
  programTitle: z.string().min(1).max(120),
  createdAt: z.string().datetime(),
  status: ApplicationStatus,
  contactMethod: ContactMethod,
  /** true — заявка из прежнего канала, привязанная к аккаунту по подтверждению. */
  linked: z.boolean(),
});
export type Application = z.infer<typeof ApplicationSchema>;

export const ApplicationInputSchema = z
  .object({
    programSlug: Slug,
    programTitle: z.string().trim().min(1).max(120),
    contactMethod: ContactMethod,
    phone: Phone.optional(),
    answers: FitAnswersSchema,
    consent: z.literal(true),
  })
  .strict()
  .refine((a) => a.contactMethod !== 'phone' || a.phone !== undefined, { message: 'Для звонка нужен телефон', path: ['phone'] });
export type ApplicationInput = z.infer<typeof ApplicationInputSchema>;

export const LinkCandidateSchema = z.object({
  id: Id,
  programTitle: z.string().min(1).max(120),
  createdAt: z.string().datetime(),
  status: z.enum(['active', 'closed']),
});
export type LinkCandidate = z.infer<typeof LinkCandidateSchema>;

export const VitaMessageSchema = z.string().trim().min(1).max(2000);
export const VitaReplySchema = z.object({ text: z.string().min(1).max(2000) });
export type VitaReply = z.infer<typeof VitaReplySchema>;

export const ContactRequestSchema = z
  .object({
    method: ContactMethod,
    question: z.string().trim().min(5).max(500),
    /** Для гостя — e-mail для ответа; у вошедшего клиента берётся из сессии. */
    email: Email.optional(),
    phone: Phone.optional(),
    origin: z.enum(['general', 'vita', 'application']),
  })
  .strict()
  .refine((r) => r.method !== 'phone' || r.phone !== undefined, { message: 'Для звонка нужен телефон', path: ['phone'] });
export type ContactRequest = z.infer<typeof ContactRequestSchema>;
export const ContactTicketSchema = z.object({ id: Id, status: z.literal('received') });
export type ContactTicket = z.infer<typeof ContactTicketSchema>;

/** Ошибки сервисов: только код, без данных пользователя в тексте. */
export type ServiceErrorCode =
  | 'offline'
  | 'invalid_input'
  | 'too_soon'
  | 'wrong_code'
  | 'code_expired'
  | 'locked'
  | 'not_signed_in'
  | 'not_found'
  | 'vita_unavailable';

export class ServiceError extends Error {
  constructor(
    readonly code: ServiceErrorCode,
    readonly details: { attemptsLeft?: number; retryInSec?: number } = {},
  ) {
    super(`Ошибка сервиса: ${code}`);
    this.name = 'ServiceError';
  }
}

export interface AuthService {
  /** Отправить код на e-mail. Повтор не чаще раза в 60 с. */
  requestCode(email: string): Promise<{ resendInSec: number }>;
  /** Проверить код. До 5 неверных попыток, затем блокировка до нового кода. */
  verifyCode(email: string, code: string): Promise<Session>;
}

export interface AccountService {
  /** Прежние заявки с тем же подтверждённым e-mail — кандидаты на привязку («Это ваша заявка?»). */
  linkCandidates(session: Session): Promise<LinkCandidate[]>;
  confirmLink(session: Session, candidateId: string): Promise<void>;
  declineLink(session: Session, candidateId: string): Promise<void>;
  listApplications(session: Session): Promise<Application[]>;
  getApplication(session: Session, id: string): Promise<Application | null>;
  /** Идемпотентно: повтор с тем же ключом возвращает ту же заявку, без дубля. */
  submitApplication(session: Session, input: ApplicationInput, idempotencyKey: string): Promise<Application>;
  withdrawApplication(session: Session, id: string): Promise<Application>;
}

export interface VitaService {
  send(session: Session, text: string): Promise<VitaReply>;
}

export interface ContactService {
  createRequest(session: Session | null, request: ContactRequest): Promise<ContactTicket>;
}

export interface Services {
  auth: AuthService;
  account: AccountService;
  vita: VitaService;
  contact: ContactService;
}
