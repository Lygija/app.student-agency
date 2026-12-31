import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { appConfig } from '@/config/app-config';
import { createSubmissionReceiptTracker } from '@/domain/application';
import { connectivity } from '@/state/connectivity';
import { createMockServices } from './mock/mockServices';
import { withConnectivity } from './offline';
import type { Application, Services, Session } from './types';

/** Выбор реализации по конфигурации. Сейчас только mock: решения по данным (A/B/C) нет. */
export function createServices(source: typeof appConfig.dataSource): Services {
  switch (source) {
    case 'mock':
      return withConnectivity(createMockServices(), connectivity.isOnline);
  }
}

interface AppState {
  services: Services;
  /** Сессия — только в памяти: после перезапуска нужно войти снова. Токенов и паролей нет. */
  session: Session | null;
  signIn: (s: Session) => void;
  signOut: () => void;
  recordApplicationSubmission: (owner: Session, app: Application) => void;
  takeApplicationSubmission: (owner: Session | null, id: string) => boolean;
  /** Вопрос, который клиент передаёт менеджеру из чата с Витой (без передачи через адрес страницы). */
  handoffQuestion: string | null;
  setHandoffQuestion: (q: string | null) => void;
}

const Ctx = createContext<AppState | null>(null);

export function ServicesProvider({ children, services }: { children: ReactNode; services?: Services }) {
  const svc = useMemo(() => services ?? createServices(appConfig.dataSource), [services]);
  const [session, setSession] = useState<Session | null>(null);
  const activeSession = useRef<Session | null>(null);
  const receipts = useMemo(() => createSubmissionReceiptTracker(), []);
  const [handoffQuestion, setHandoffQuestion] = useState<string | null>(null);
  const value = useMemo<AppState>(
    () => ({
      services: svc,
      session,
      signIn: (s) => {
        receipts.clear();
        activeSession.current = s;
        setSession(s);
      },
      recordApplicationSubmission: (owner, app) => {
        if (activeSession.current === owner) receipts.record(owner, app);
      },
      takeApplicationSubmission: receipts.consume,
      signOut: () => {
        receipts.clear();
        activeSession.current = null;
        setSession(null);
        setHandoffQuestion(null);
      },
      handoffQuestion,
      setHandoffQuestion,
    }),
    [svc, session, handoffQuestion, receipts],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp: нет ServicesProvider');
  return v;
}

/** Маскирует e-mail для показа: an•••@example.com. */
export function maskEmail(email: string): string {
  const [user = '', domain = ''] = email.split('@');
  return `${user.slice(0, 2)}•••@${domain}`;
}

/** Только внутренние пути приложения: защита от перенаправления на чужой сайт через ?next=. */
export function safeNext(next: unknown, fallback = '/cabinet'): string {
  if (typeof next !== 'string') return fallback;
  return /^\/(?!\/)[a-z0-9\-/[\]]*$/.test(next) ? next : fallback;
}
