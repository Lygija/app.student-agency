import { ru } from './ru';

export const strings = ru;

/** Подставляет {параметры} в строку. Неизвестный параметр остаётся как есть — это видно на экране и в тестах. */
export function fmt(template: string, params: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : whole,
  );
}

/** Русские формы множественного числа: 1 программа, 2 программы, 5 программ. */
export function plural(n: number, forms: readonly [one: string, few: string, many: string]): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

export const PROGRAM_FORMS = ['программа', 'программы', 'программ'] as const;

/** Дата по-русски: «12 марта 2026». Время хранится в UTC, показывается в часовом поясе устройства. */
export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}
