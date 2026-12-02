import { ServiceError } from '@/services/types';
import { fmt, strings } from '@/strings';

/** Понятный текст ошибки по коду сервиса. Сырой текст ошибок пользователю не показывается и не логируется. */
export function errorText(e: unknown, fallback: string = strings.common.error): string {
  if (!(e instanceof ServiceError)) return fallback;
  switch (e.code) {
    case 'offline':
      return strings.offline.action;
    case 'too_soon':
      return fmt(strings.auth.tooSoon, { sec: e.details.retryInSec ?? 60 });
    case 'wrong_code':
      return fmt(strings.auth.wrongCode, { n: e.details.attemptsLeft ?? 0 });
    case 'locked':
      return strings.auth.locked;
    case 'code_expired':
      return strings.auth.expired;
    default:
      return fallback;
  }
}
