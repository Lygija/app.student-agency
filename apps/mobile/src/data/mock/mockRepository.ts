import type { ProgramRepository } from '../repository';
import type { Direction, FitQuestion, Program, ProgramFilter } from '../schemas';
import { directions, fitQuestions, programs } from './fixtures';

/**
 * Мок-адаптер: отдаёт вымышленные данные из fixtures.ts без сети.
 * Сознательно возвращает «сырые» объекты (unknown): типы и форму гарантирует withValidation().
 */
export function createMockRepository(options: { delayMs?: number } = {}): ProgramRepository {
  const delay = options.delayMs ?? 0;
  const wait = <T,>(v: T): Promise<T> =>
    delay > 0 ? new Promise((r) => setTimeout(() => r(v), delay)) : Promise.resolve(v);
  const all = programs as unknown as Program[];

  return {
    listDirections: () => wait(directions as unknown as Direction[]),
    listPrograms: (filter?: ProgramFilter) => {
      const q = filter?.query?.toLocaleLowerCase('ru') ?? '';
      return wait(
        all.filter(
          (p) =>
            (!filter?.directionId || p.directionId === filter.directionId) &&
            (!filter?.studentsOnly || p.student === 'fulltime') &&
            (q === '' || `${p.title} ${p.country} ${p.summary}`.toLocaleLowerCase('ru').includes(q)),
        ),
      );
    },
    getProgram: (slug: string) => wait(all.find((p) => p.slug === slug) ?? null),
    getFitQuestions: () => wait(fitQuestions as unknown as FitQuestion[]),
  };
}
