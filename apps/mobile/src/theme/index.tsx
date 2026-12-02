import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { tokens, type ColorRole, type ThemeName, type TypeStyle } from './tokens.generated';
import type { AccentT } from '@/data/schemas';

/** Минимальная зона касания: не меньше 44 pt (Apple HIG) и не меньше токена size.touch-min. */
export const TOUCH_MIN = Math.max(44, tokens.size['touch-min']);
/** Динамический шрифт: системный масштаб до 200 %, дальше — без роста, чтобы вёрстка не ломалась. */
export const MAX_FONT_SCALE = 2;

/** Имена шрифтов, загружаемых в app/_layout.tsx (Manrope и Inter, лицензия SIL OFL 1.1). */
const FONT = {
  display: { 700: 'Manrope_700Bold', 800: 'Manrope_800ExtraBold' },
  text: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' },
} as const;

export function fontFamily(family: 'display' | 'text', weight: number): string {
  const set = FONT[family] as Record<number, string>;
  return set[weight] ?? (family === 'display' ? FONT.display[800] : FONT.text[400]);
}

export interface Theme {
  name: ThemeName;
  color: Record<ColorRole, string>;
  accent: (a: AccentT) => { soft: string; ink: string; solid: string };
  space: typeof tokens.space;
  radius: typeof tokens.radius;
  type: (style: TypeStyle) => {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    letterSpacing: number;
    textTransform?: 'uppercase';
  };
}

export function buildTheme(name: ThemeName): Theme {
  const color = tokens[name] as Record<ColorRole, string>;
  return {
    name,
    color,
    accent: (a) => ({
      soft: color[`accent-${a}-soft` as ColorRole],
      ink: color[`accent-${a}-ink` as ColorRole],
      solid: tokens.brand[a],
    }),
    space: tokens.space,
    radius: tokens.radius,
    type: (style) => {
      const t = tokens.typography[style];
      return {
        fontFamily: fontFamily(t.family, t.weight),
        fontSize: t.size,
        lineHeight: t.lineHeight,
        letterSpacing: t.letterSpacing,
        ...(t.uppercase ? { textTransform: 'uppercase' as const } : {}),
      };
    },
  };
}

const ThemeContext = createContext<Theme>(buildTheme('light'));

/** Тема по системной настройке устройства или браузера. */
export function ThemeProvider({ children, forced }: { children: ReactNode; forced?: ThemeName }) {
  const scheme = useColorScheme();
  const name: ThemeName = forced ?? (scheme === 'dark' ? 'dark' : 'light');
  const theme = useMemo(() => buildTheme(name), [name]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export { tokens };
