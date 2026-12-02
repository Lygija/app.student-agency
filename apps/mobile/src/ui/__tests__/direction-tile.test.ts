import { TOUCH_MIN } from '@/theme';

// Отрисовать компонент в Jest нельзя без @testing-library/react-native (новые зависимости не добавляем) — проверяем код.
const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...p: string[]): string }>('path');
declare const __dirname: string;
const read = (rel: string) => readFileSync(join(__dirname, '..', '..', rel), 'utf8');

describe('плитки направлений (вариант «A. Ясный»)', () => {
  it('главная показывает направления плитками, а не чипами', () => {
    const home = read('app/(tabs)/index.tsx');
    expect(home).toMatch(/<DirectionTile key=\{d\.id\} direction=\{d\}/);
    expect(home).not.toMatch(/<Chip /);
  });
  it('плитка 100×104 pt (на 360 px виден край четвёртой), зона касания не меньше 44 pt, цвета только из токенов направления', () => {
    const ui = read('ui/program.tsx');
    expect(ui).toMatch(/width: 100,/);
    // 360 − 2×16 (поля экрана) = 328; три плитки и два зазора по 8 = 316 < 328 → край четвёртой виден.
    expect(3 * 100 + 2 * 8).toBeLessThan(360 - 2 * 16);
    expect(ui).toMatch(/minHeight: Math\.max\(104, TOUCH_MIN\)/);
    expect(TOUCH_MIN).toBeGreaterThanOrEqual(44);
    const tile = ui.slice(ui.indexOf('export function DirectionTile'), ui.indexOf('export function ProgramCard'));
    expect(tile).toMatch(/backgroundColor: acc\.soft/);
    expect(tile).toMatch(/color: acc\.ink/);
    expect(tile).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(/);
  });
  it('у плитки есть роль кнопки и подпись для экранной читалки; фигура декоративная', () => {
    const ui = read('ui/program.tsx');
    expect(ui).toMatch(/accessibilityRole="button"\s+accessibilityLabel=\{direction\.title\}/);
    expect(ui).toMatch(/accessibilityElementsHidden importantForAccessibility="no"/);
  });
});
