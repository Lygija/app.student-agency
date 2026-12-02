import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { FitAnswersSchema, PartialFitAnswersSchema, type FitAnswers, type PartialFitAnswers } from '@/data/schemas';

/**
 * Ответы гостевого подбора. Живут только в памяти приложения: на сервер не отправляются,
 * на устройство не записываются, в логи не попадают. Закрыли приложение — ответы исчезли.
 */
interface FitState {
  answers: PartialFitAnswers;
  complete: FitAnswers | null;
  setAnswer: <K extends keyof FitAnswers>(key: K, value: string) => boolean;
  reset: () => void;
}

const Ctx = createContext<FitState | null>(null);

export function FitAnswersProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useState<PartialFitAnswers>({});
  const value = useMemo<FitState>(() => {
    const parsed = FitAnswersSchema.safeParse(answers);
    return {
      answers,
      complete: parsed.success ? parsed.data : null,
      setAnswer: (key, raw) => {
        // Проверка на входе: значение должно быть допустимым вариантом ответа.
        const next = PartialFitAnswersSchema.safeParse({ ...answers, [key]: raw });
        if (!next.success) return false;
        setAnswers(next.data);
        return true;
      },
      reset: () => setAnswers({}),
    };
  }, [answers]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFitAnswers(): FitState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFitAnswers: нет FitAnswersProvider');
  return v;
}
