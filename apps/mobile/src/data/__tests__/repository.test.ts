import { createMockRepository } from '../mock/mockRepository';
import { DataValidationError, withValidation, type ProgramRepository } from '../repository';

const repo = withValidation(createMockRepository());

describe('мок-адаптер через проверку схем', () => {
  it('все вымышленные данные проходят схемы', async () => {
    await expect(repo.listDirections()).resolves.toHaveLength(5);
    const programs = await repo.listPrograms();
    expect(programs.length).toBeGreaterThan(0);
    await expect(repo.getFitQuestions()).resolves.toHaveLength(4);
  });
  it('у каждой программы направление существует', async () => {
    const ids = new Set((await repo.listDirections()).map((d) => d.id));
    for (const p of await repo.listPrograms()) expect(ids.has(p.directionId)).toBe(true);
  });
  it('фильтры: направление, только для студентов, поиск без учёта регистра', async () => {
    expect((await repo.listPrograms({ directionId: 'hotel' })).every((p) => p.directionId === 'hotel')).toBe(true);
    expect((await repo.listPrograms({ studentsOnly: true })).every((p) => p.student === 'fulltime')).toBe(true);
    expect((await repo.listPrograms({ query: 'ТУРЦИЯ' })).map((p) => p.slug)).toEqual(['hotel-sea-season']);
  });
  it('getProgram: существующая → программа, несуществующая → null', async () => {
    await expect(repo.getProgram('summer-work-usa')).resolves.toMatchObject({ slug: 'summer-work-usa' });
    await expect(repo.getProgram('no-such-program')).resolves.toBeNull();
  });
  it('некорректный идентификатор отклоняется до обращения к адаптеру', async () => {
    const inner = createMockRepository();
    const spy = jest.spyOn(inner, 'getProgram');
    const r = withValidation(inner);
    for (const bad of ['', '../etc', 'A'.repeat(100), '<script>', 'Program With Spaces']) {
      await expect(r.getProgram(bad)).resolves.toBeNull();
    }
    expect(spy).not.toHaveBeenCalled();
  });
  it('некорректный фильтр отклоняется', async () => {
    await expect(repo.listPrograms({ query: 'x'.repeat(81) })).rejects.toBeInstanceOf(DataValidationError);
    // лишние поля запрещены (.strict)
    await expect(repo.listPrograms({ evil: 1 } as never)).rejects.toBeInstanceOf(DataValidationError);
  });
});

describe('проверка защищает экраны от плохого адаптера', () => {
  const broken = (patch: Partial<ProgramRepository>): ProgramRepository => withValidation({ ...createMockRepository(), ...patch });
  it('программа без обязательных полей → ошибка проверки', async () => {
    const r = broken({ listPrograms: async () => [{ slug: 'x-1', title: '' }] as never });
    await expect(r.listPrograms()).rejects.toBeInstanceOf(DataValidationError);
  });
  it('ageMin > ageMax → ошибка', async () => {
    const good = (await createMockRepository().listPrograms())[0]!;
    const r = broken({ getProgram: async () => ({ ...good, ageMin: 40, ageMax: 20 }) });
    await expect(r.getProgram(good.slug)).rejects.toBeInstanceOf(DataValidationError);
  });
  it('getProgram: адаптер вернул другую программу → ошибка несоответствия', async () => {
    const other = (await createMockRepository().getProgram('hotel-sea-season'))!;
    const r = broken({ getProgram: async () => other });
    await expect(r.getProgram('summer-work-usa')).rejects.toThrow(/getProgram.*slug response_mismatch/);
  });
  it('getProgram: та же программа проходит', async () => {
    await expect(withValidation(createMockRepository()).getProgram('summer-work-usa')).resolves.toMatchObject({ slug: 'summer-work-usa' });
  });
  it('listPrograms: ответ не соответствует фильтру направления → ошибка', async () => {
    const all = await createMockRepository().listPrograms();
    const r = broken({ listPrograms: async () => all });
    await expect(r.listPrograms({ directionId: 'hotel' })).rejects.toThrow(/directionId response_mismatch/);
  });
  it('listPrograms: «только для студентов», а пришли программы без требования учёбы → ошибка', async () => {
    const all = await createMockRepository().listPrograms();
    const r = broken({ listPrograms: async () => all });
    await expect(r.listPrograms({ studentsOnly: true })).rejects.toThrow(/student response_mismatch/);
  });
  it('listPrograms: повторяющиеся slug → ошибка', async () => {
    const one = (await createMockRepository().listPrograms())[0]!;
    const r = broken({ listPrograms: async () => [one, one] });
    await expect(r.listPrograms()).rejects.toThrow(/slug response_mismatch/);
  });
  it('сообщение об ошибке не содержит значений данных — только пути и коды', async () => {
    const r = broken({ listDirections: async () => [{ id: 'ok-id', title: 'СЕКРЕТНОЕ ЗНАЧЕНИЕ', accent: 'pink' }] as never });
    const err = await r.listDirections().catch((e: Error) => e);
    expect(err).toBeInstanceOf(DataValidationError);
    expect((err as Error).message).not.toContain('СЕКРЕТНОЕ');
    expect((err as Error).message).not.toContain('pink');
  });
});
