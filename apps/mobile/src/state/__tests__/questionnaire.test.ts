import { strings } from '@/strings';
import { createQuestionnaire, missingForSend, removeQuestionnaire, sendQuestionnaire, updateQuestionnaire, type Questionnaire } from '../questionnaire';

const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc?: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...parts: string[]): string }>('path');
declare const __dirname: string;

const full = { directionId: 'summer', period: 'summer', english: 'b1', student: true } as const;

describe('анкета (демо): логика', () => {
  it('создание: черновик с новым номером, новые — сверху', () => {
    const a = createQuestionnaire([], 1);
    const b = createQuestionnaire(a.list, 2);
    expect(a.created).toMatchObject({ id: 'q-1', n: 1, status: 'draft', comment: '' });
    expect(b.list.map((q) => q.id)).toEqual(['q-2', 'q-1']);
  });
  it('номер новой анкеты не совпадает с существующими', () => {
    let list: Questionnaire[] = createQuestionnaire([], 1).list;
    list = createQuestionnaire(list, 2).list;
    list = removeQuestionnaire(list, 'q-1');
    expect(createQuestionnaire(list, 3).created.id).toBe('q-3');
  });
  it('изменение черновика; некорректные значения не принимаются', () => {
    const { list } = createQuestionnaire([], 1);
    expect(updateQuestionnaire(list, 'q-1', { english: 'b2' }, 5)?.[0]).toMatchObject({ english: 'b2', updatedAt: 5 });
    expect(updateQuestionnaire(list, 'q-1', { english: 'x' as never }, 5)).toBeNull();
    expect(updateQuestionnaire(list, 'q-1', { directionId: '../etc' }, 5)).toBeNull();
    expect(updateQuestionnaire(list, 'q-1', { comment: 'a'.repeat(501) }, 5)).toBeNull();
    expect(updateQuestionnaire(list, 'q-404', { english: 'b2' }, 5)).toBeNull();
  });
  it('отправка без обязательных полей → список недостающих', () => {
    const { list } = createQuestionnaire([], 1);
    expect(sendQuestionnaire(list, 'q-1', 2)).toEqual({ missing: ['directionId', 'period', 'english', 'student'] });
    expect(missingForSend({ ...full, student: false, comment: '' })).toEqual([]);
  });
  it('отправка = только смена статуса; отправленную больше не изменить и не отправить', () => {
    const list = updateQuestionnaire(createQuestionnaire([], 1).list, 'q-1', full, 2)!;
    const r = sendQuestionnaire(list, 'q-1', 3);
    expect(r && 'list' in r && r.list[0]).toMatchObject({ status: 'sent', ...full });
    const sent = (r as { list: Questionnaire[] }).list;
    expect(updateQuestionnaire(sent, 'q-1', { english: 'c1' }, 4)).toBeNull();
    expect(sendQuestionnaire(sent, 'q-1', 4)).toBeNull();
  });
  it('в анкете нет полей для личных данных', () => {
    const q = createQuestionnaire([], 1).created;
    expect(Object.keys(q).sort()).toEqual(['comment', 'id', 'n', 'status', 'updatedAt']);
  });
  it('на экранах явно «демо», модуль ничего не отправляет и не сохраняет', () => {
    expect(strings.questionnaire.demo).toMatch(/Демо/);
    expect(strings.questionnaire.demo).toMatch(/не отправляется и не сохраняется/);
    expect(strings.questionnaire.send).toMatch(/демо/);
    for (const f of ['../questionnaire.ts', '../AppPrefs.tsx']) {
      const src = readFileSync(join(__dirname, f), 'utf8');
      expect(src).not.toMatch(/fetch\(|XMLHttpRequest|AsyncStorage|localStorage|services\./);
    }
    for (const f of ['../../app/info/questionnaire/index.tsx', '../../app/info/questionnaire/[id].tsx']) {
      expect(readFileSync(join(__dirname, f), 'utf8')).toMatch(/<DemoNotice \/>/);
    }
  });
});
