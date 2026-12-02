import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  createQuestionnaire,
  removeQuestionnaire,
  sendQuestionnaire,
  updateQuestionnaire,
  type Questionnaire,
  type QuestionnaireFields,
  type RequiredField,
} from './questionnaire';

/**
 * Состояние разделов «Ещё»: выбор темы и демо-анкеты. Только в памяти приложения:
 * на устройство не записывается, никуда не отправляется. Закрыли приложение — всё исчезло.
 */
export type ThemePreference = 'system' | 'light' | 'dark';

interface PrefsState {
  theme: ThemePreference;
  setTheme: (t: ThemePreference) => void;
  questionnaires: Questionnaire[];
  createQuestionnaire: () => Questionnaire;
  updateQuestionnaire: (id: string, patch: Partial<QuestionnaireFields>) => boolean;
  /** Сохранить поля и «отправить» (демо: только смена статуса). */
  sendQuestionnaire: (id: string, patch: Partial<QuestionnaireFields>) => RequiredField[] | true | null;
  removeQuestionnaire: (id: string) => void;
}

const Ctx = createContext<PrefsState | null>(null);

export function AppPrefsProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemePreference>('system');
  const [list, setList] = useState<Questionnaire[]>([]);

  const create = useCallback(() => {
    const r = createQuestionnaire(list, Date.now());
    setList(r.list);
    return r.created;
  }, [list]);
  const update = useCallback(
    (id: string, patch: Partial<QuestionnaireFields>) => {
      const next = updateQuestionnaire(list, id, patch, Date.now());
      if (!next) return false;
      setList(next);
      return true;
    },
    [list],
  );
  const send = useCallback(
    (id: string, patch: Partial<QuestionnaireFields>) => {
      const now = Date.now();
      const updated = updateQuestionnaire(list, id, patch, now);
      if (!updated) return null;
      const r = sendQuestionnaire(updated, id, now);
      if (!r) return null;
      if ('missing' in r) {
        setList(updated);
        return r.missing;
      }
      setList(r.list);
      return true as const;
    },
    [list],
  );
  const remove = useCallback((id: string) => setList((l) => removeQuestionnaire(l, id)), []);

  const value = useMemo<PrefsState>(
    () => ({ theme, setTheme, questionnaires: list, createQuestionnaire: create, updateQuestionnaire: update, sendQuestionnaire: send, removeQuestionnaire: remove }),
    [theme, list, create, update, send, remove],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePrefs(): PrefsState {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppPrefsProvider is missing');
  return v;
}
