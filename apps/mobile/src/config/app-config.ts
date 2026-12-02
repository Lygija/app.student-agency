import { z } from 'zod';

/**
 * Конфигурация приложения. Секретов здесь нет и быть не должно: всё, что лежит в клиенте, публично.
 * Контакты — ВЫМЫШЛЕННЫЕ примеры (example.com); реальные значения задаёт владелец.
 */
/** Какая ссылка допустима для каждого типа контакта. Только безопасные схемы; тип и ссылка должны совпадать. */
const CONTACT_URL: Record<'email' | 'telegram' | 'phone' | 'site', RegExp> = {
  email: /^mailto:[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/,
  telegram: /^https:\/\/t\.me\/[A-Za-z0-9_]{4,64}$/,
  phone: /^tel:\+?[0-9]{7,15}$/,
  site: /^https:\/\/[^\s/?#]+(\/[^\s]*)?$/,
};

const ContactSchema = z
  .object({
    kind: z.enum(['email', 'telegram', 'phone', 'site']),
    label: z.string().min(1).max(60),
    url: z.string().max(200),
  })
  .refine((c) => CONTACT_URL[c.kind].test(c.url), {
    message: 'Ссылка не соответствует типу контакта (email → mailto:, phone → tel:, telegram → https://t.me/…, site → https://)',
    path: ['url'],
  });

const AppConfigSchema = z.object({
  /** Какой адаптер данных использовать. Сейчас есть только mock: решения по данным (A/B/C) нет. */
  dataSource: z.literal('mock'),
  features: z.object({
    /** Вкладка «Вита» (мок-чат): true — показать, false — скрыть вкладку и закрыть адрес /vita. */
    vitaTab: z.boolean(),
    /** Вкладка «Кабинет» (заявки и статусы): true — показать, false — скрыть вкладку и закрыть адрес /cabinet. */
    cabinetTab: z.boolean(),
  }),
  contacts: z.array(ContactSchema).min(1).max(5),
});

export type AppConfig = z.infer<typeof AppConfigSchema>;
export type Contact = z.infer<typeof ContactSchema>;
export { AppConfigSchema };

export const appConfig: AppConfig = AppConfigSchema.parse({
  dataSource: 'mock',
  features: {
    vitaTab: true,
    cabinetTab: true,
  },
  contacts: [
    { kind: 'email', label: 'manager@example.com', url: 'mailto:manager@example.com' },
    { kind: 'telegram', label: 'Telegram', url: 'https://t.me/example' },
  ],
});
