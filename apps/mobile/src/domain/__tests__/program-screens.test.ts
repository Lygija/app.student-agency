import { strings } from '@/strings';

// Экраны в Jest не отрисовать без @testing-library/react-native (новые зависимости не добавляем) — проверяем код экранов.
const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...p: string[]): string }>('path');
declare const __dirname: string;
const src = (rel: string) => readFileSync(join(__dirname, '../../app', rel), 'utf8');

describe('экран program/[slug]: кнопка по programAction', () => {
  const s = src('program/[slug].tsx');
  it('кнопка выбирается programAction(вердикт, набор)', () => {
    expect(s).toMatch(/const action = programAction\(fit \? fit\.verdict : null, p\.recruitment\)/);
    expect(s).toMatch(/action === 'apply' \?/);
    expect(s).toMatch(/action === 'notify' \?/);
  });
  it('«Сообщить, когда откроется»: без сети и данных — только пометка; «Связаться с менеджером» остаётся', () => {
    const notify = s.slice(s.indexOf("action === 'notify'"), s.indexOf("action === 'contact'"));
    expect(notify).toMatch(/onPress=\{\(\) => setNotified\(true\)\}/);
    expect(notify).toMatch(/S\.notifySoonDone/);
    expect(notify).toMatch(/S\.ctaContact/);
    expect(notify).not.toMatch(/services\.|fetch\(|router\.push\(\{ pathname: '\/apply/);
  });
});

describe('экран apply/[slug]: защита для «Скоро» и закрытого набора', () => {
  const s = src('apply/[slug].tsx');
  it('при !canApply — переход на экран программы, раньше проверки входа и показа формы', () => {
    const guard = s.indexOf('!canApply(state.data.program.recruitment)');
    expect(guard).toBeGreaterThan(0);
    expect(s.slice(guard, guard + 300)).toMatch(/<Redirect href=\{\{ pathname: '\/program\/\[slug\]'/);
    expect(guard).toBeLessThan(s.indexOf("pathname: '/login'"));
    expect(guard).toBeLessThan(s.indexOf('testID="apply-submit"'));
  });
});

describe('экран результата подбора: группа «Скоро откроются»', () => {
  const s = src('fit.tsx');
  it('порядок групп: Подходит, Возможно, Скоро откроются, Пока не подходит; пустые не показываются', () => {
    const order = ["['good'", "['maybe'", "['soon'", "['no'"].map((k) => s.indexOf(k));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(s).toMatch(/items\.length === 0 \? null/);
  });
  it('у карточек группы soon — пометка «Набор ещё не открыт»; пояснение при пустом «Подходит» — через resultNotice', () => {
    expect(s).toMatch(/key === 'soon' \? <Text[^>]*>\{S\.soonNote\}/);
    expect(s).toMatch(/const notice = resultNotice\(result\)/);
    expect(s).toMatch(/notice === 'noneWithOptions' \? S\.resultNoneWithOptions : S\.resultNone/);
    expect(strings.fit.soonNote).toBe('Набор ещё не открыт');
  });
});
