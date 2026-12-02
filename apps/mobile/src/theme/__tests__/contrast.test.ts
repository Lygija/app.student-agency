import { TOUCH_MIN, MAX_FONT_SCALE, buildTheme } from '../index';
import { contrastRatio } from '../contrast';
import { tokens } from '../tokens.generated';

/** Те же пары и пороги, что в tools/check_contrast.py (WCAG 2.2: 1.4.3 и 1.4.11). */
const TEXT = ['text', 'text-secondary', 'primary', 'success', 'warning', 'danger'] as const;
const BACKGROUNDS = ['bg', 'surface', 'surface-sunken'] as const;
const PAIRS: [string, string, number][] = [
  ...TEXT.flatMap((fg) => BACKGROUNDS.map((bg) => [fg, bg, 4.5] as [string, string, number])),
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-pressed', 4.5],
  ['primary', 'primary-soft', 4.5],
  ['success', 'success-soft', 4.5],
  ['warning', 'warning-soft', 4.5],
  ['danger', 'danger-soft', 4.5],
  ['border-strong', 'surface', 3],
  ['border-strong', 'surface-sunken', 3],
  ['focus', 'bg', 3],
  ['focus', 'surface', 3],
  ...(['blue', 'red', 'amber', 'lime', 'purple'] as const).map(
    (a) => [`accent-${a}-ink`, `accent-${a}-soft`, 4.5] as [string, string, number],
  ),
];

describe.each(['light', 'dark'] as const)('контраст токенов: тема %s', (theme) => {
  const c = tokens[theme] as Record<string, string>;
  it.each(PAIRS)('%s на %s ≥ %d:1', (fg, bg, min) => {
    expect(c[fg]).toMatch(/^#[0-9A-F]{6}$/);
    expect(c[bg]).toMatch(/^#[0-9A-F]{6}$/);
    expect(contrastRatio(c[fg]!, c[bg]!)).toBeGreaterThanOrEqual(min);
  });
});

describe('формула контраста', () => {
  it('чёрный на белом = 21, одинаковые цвета = 1, порядок аргументов не важен', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#256D9D', '#256D9D')).toBeCloseTo(1, 5);
    expect(contrastRatio('#FFFFFF', '#256D9D')).toBeCloseTo(contrastRatio('#256D9D', '#FFFFFF'), 10);
  });
  it('известное значение из дизайн-системы: text-secondary на surface-sunken ≈ 4.82', () => {
    expect(contrastRatio('#4A6890', '#E8ECF3')).toBeCloseTo(4.82, 2);
  });
});

describe('доступность темы', () => {
  it('зона касания не меньше 44 pt', () => {
    expect(TOUCH_MIN).toBeGreaterThanOrEqual(44);
  });
  it('динамический шрифт ограничен 200 %', () => {
    expect(MAX_FONT_SCALE).toBe(2);
  });
  it('обе темы собираются, у каждого направления есть фон, текст и бренд-цвет', () => {
    for (const name of ['light', 'dark'] as const) {
      const t = buildTheme(name);
      for (const a of ['blue', 'red', 'amber', 'lime', 'purple'] as const) {
        const acc = t.accent(a);
        expect([acc.soft, acc.ink, acc.solid].every((x) => /^#[0-9A-F]{6}$/.test(x))).toBe(true);
      }
      expect(t.type('body').fontSize).toBeGreaterThanOrEqual(16);
    }
  });
});
