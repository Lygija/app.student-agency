import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { appConfig } from '@/config/app-config';
import { withOfflineCache } from '@/services/offline';
import { ServiceError } from '@/services/types';
import { connectivity } from '@/state/connectivity';
import { createMockRepository } from './mock/mockRepository';
import { withValidation, type ProgramRepository } from './repository';

/** Выбор адаптера по конфигурации. Новый адаптер добавляется здесь — экраны не меняются. */
export function createRepository(source: typeof appConfig.dataSource): ProgramRepository {
  switch (source) {
    case 'mock':
      // Проверка схем — внутри, офлайн-кэш — снаружи: из кэша отдаются уже проверенные данные.
      return withOfflineCache(withValidation(createMockRepository({ delayMs: 150 })), connectivity.isOnline);
  }
}

const RepositoryContext = createContext<ProgramRepository | null>(null);

export function RepositoryProvider({ children, repository }: { children: ReactNode; repository?: ProgramRepository }) {
  const value = useMemo(() => repository ?? createRepository(appConfig.dataSource), [repository]);
  return <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): ProgramRepository {
  const repo = useContext(RepositoryContext);
  if (!repo) throw new Error('useRepository: нет RepositoryProvider');
  return repo;
}

type AsyncState<T> = { status: 'loading' } | { status: 'error'; offline: boolean } | { status: 'ready'; data: T };

/** Загрузка данных с состояниями «загрузка / ошибка / готово» и повтором. Ошибки не логируются. */
export function useLoad<T>(load: (repo: ProgramRepository) => Promise<T>, deps: readonly unknown[]) {
  const repo = useRepository();
  const [attempt, setAttempt] = useState(0);
  // Ключ запроса: новые параметры или повтор → новая загрузка. «Загрузка» — это отсутствие результата для текущего ключа.
  const key = JSON.stringify([attempt, deps]);
  const [result, setResult] = useState<{ key: string; state: AsyncState<T> } | null>(null);
  useEffect(() => {
    let alive = true;
    load(repo).then(
      (data) => alive && setResult({ key, state: { status: 'ready', data } }),
      (e: unknown) => alive && setResult({ key, state: { status: 'error', offline: e instanceof ServiceError && e.code === 'offline' } }),
    );
    return () => {
      alive = false;
    };
    // load создаётся заново на каждом рендере; когда перезагружать, решает key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo, key]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const state: AsyncState<T> = result && result.key === key ? result.state : { status: 'loading' };
  return { state, retry };
}
