import type { ProgramRepository } from '@/data/repository';
import { ServiceError, type Services } from './types';

/**
 * Поведение без связи.
 * - Каталог (ProgramRepository): при связи — запрос и запоминание ответа; без связи — последний
 *   сохранённый ответ на тот же запрос, иначе ошибка 'offline'. Кэш только в памяти, без ПДн.
 * - Действия (вход, заявка, Вита, запрос менеджеру): без связи сразу ошибка 'offline', ничего не отправляется.
 */
export function withOfflineCache(inner: ProgramRepository, isOnline: () => boolean): ProgramRepository {
  const cache = new Map<string, unknown>();
  const run = async <T,>(key: string, call: () => Promise<T>): Promise<T> => {
    if (!isOnline()) {
      if (cache.has(key)) return cache.get(key) as T;
      throw new ServiceError('offline');
    }
    const value = await call();
    cache.set(key, value);
    return value;
  };
  return {
    listDirections: () => run('directions', () => inner.listDirections()),
    listPrograms: (filter) => run(`programs:${JSON.stringify(filter ?? {})}`, () => inner.listPrograms(filter)),
    getProgram: (slug) => run(`program:${slug}`, () => inner.getProgram(slug)),
    getFitQuestions: () => run('questions', () => inner.getFitQuestions()),
  };
}

type AnyFn = (...args: never[]) => Promise<unknown>;

function guardAll<T extends object>(service: T, isOnline: () => boolean): T {
  const out = {} as Record<string, AnyFn>;
  for (const [name, fn] of Object.entries(service as Record<string, AnyFn>)) {
    out[name] = (...args: never[]) => (isOnline() ? fn(...args) : Promise.reject(new ServiceError('offline')));
  }
  return out as T;
}

export function withConnectivity(services: Services, isOnline: () => boolean): Services {
  return {
    auth: guardAll(services.auth, isOnline),
    account: guardAll(services.account, isOnline),
    vita: guardAll(services.vita, isOnline),
    contact: guardAll(services.contact, isOnline),
  };
}
