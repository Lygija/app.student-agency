import { strings } from '@/strings';

// M1 (замечание Критика по APP-FOUNDATION-1): подбор — предварительная оценка, а не гарантия.
// fs/path — через jest.requireActual с минимальными типами: @types/node в проект не добавляем.
const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...parts: string[]): string }>('path');
declare const __dirname: string;
const src = (rel: string) => readFileSync(join(__dirname, '../../app', rel), 'utf8');

describe('M1: формулировка «предварительно»', () => {
  it('заголовок результата подбора — «Предварительный результат подбора»', () => {
    expect(strings.fit.resultTitle).toBe('Предварительный результат подбора');
  });
  it('заголовок экрана подбора и кнопка результата говорят «предварительный»', () => {
    expect(strings.fit.title).toMatch(/^Предварительный/);
    expect(strings.fit.show).toMatch(/предварительный/);
  });
  it('на главной итог подбора — «Предварительно …»', () => {
    expect(strings.home.resultOverline).toMatch(/^Предварительный/);
    expect(strings.home.resultTitle).toMatch(/^Предварительно/);
    expect(strings.home.resultTitleNone).toMatch(/^Предварительно/);
  });
  it('оговорка: не гарантия, решает менеджер', () => {
    for (const text of [strings.fit.disclaimer, strings.program.fitNote]) {
      expect(text).toMatch(/предварительн/i);
      expect(text).toMatch(/не гарантия/);
      expect(text).toMatch(/менеджер/);
    }
  });
  it('экран результата выводит оговорку, а карточка программы — пометку при пройденном подборе', () => {
    expect(src('fit.tsx')).toMatch(/\{S\.disclaimer\}/);
    expect(src('fit.tsx')).toMatch(/\{S\.resultTitle\}/);
    expect(src('program/[slug].tsx')).toMatch(/fit \? <Text[^>]*>\{S\.fitNote\}/);
  });
  it('нигде в строках нет обещаний «гарантируем» / «точно подходит»', () => {
    const all = JSON.stringify(strings);
    expect(all).not.toMatch(/гарантируем|гарантированно|точно подходит/i);
  });
});
