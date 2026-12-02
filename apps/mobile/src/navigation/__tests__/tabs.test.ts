import { appConfig } from '@/config/app-config';
import { SIDEBAR_MIN_WIDTH, tabBarPositionFor, tabsFor } from '../tabs';

// fs/path — через jest.requireActual с минимальными типами: @types/node в проект не добавляем.
const { readFileSync } = jest.requireActual<{ readFileSync(p: string, enc?: 'utf8'): string }>('fs');
const { join } = jest.requireActual<{ join(...parts: string[]): string }>('path');
declare const __dirname: string;

const visible = (features: { vitaTab: boolean; cabinetTab: boolean }) =>
  tabsFor(features).filter((t) => !t.hidden).map((t) => t.name);

describe('видимость вкладок по флагам', () => {
  it('оба флага включены → 5 вкладок в порядке Главная, Подбор, Кабинет, Вита, Ещё', () => {
    expect(visible(appConfig.features)).toEqual(['index', 'programs', 'cabinet', 'vita', 'more']);
    expect(tabsFor(appConfig.features).map((t) => t.title)).toEqual(['Главная', 'Подбор', 'Кабинет', 'Вита', 'Ещё']);
  });
  it('флаг «Вита» выключен → вкладка «Вита» скрыта, остальные на месте', () => {
    const tabs = tabsFor({ vitaTab: false, cabinetTab: true });
    expect(tabs.find((t) => t.name === 'vita')?.hidden).toBe(true);
    expect(visible({ vitaTab: false, cabinetTab: true })).toEqual(['index', 'programs', 'cabinet', 'more']);
  });
  it('флаг «Кабинет» выключен → вкладка «Кабинет» скрыта', () => {
    expect(visible({ vitaTab: true, cabinetTab: false })).toEqual(['index', 'programs', 'vita', 'more']);
  });
  it('оба флага выключены → Главная, Подбор, Ещё; их флаги не скрывают', () => {
    expect(visible({ vitaTab: false, cabinetTab: false })).toEqual(['index', 'programs', 'more']);
  });
  it('каждой вкладке соответствует файл маршрута', () => {
    for (const t of tabsFor(appConfig.features)) {
      expect(() => readFileSync(join(__dirname, '../../app/(tabs)', `${t.name}.tsx`))).not.toThrow();
    }
  });
  it('разметка вкладок берёт список из tabsFor и передаёт hidden в Expo Router', () => {
    // Статическая проверка: отрисовать навигатор в Jest нельзя без @testing-library/react-native,
    // а новые зависимости в этой задаче запрещены.
    const src = readFileSync(join(__dirname, '../../app/(tabs)/_layout.tsx'), 'utf8');
    expect(src).toMatch(/tabsFor\(appConfig\.features\)/);
    expect(src).toMatch(/hidden:\s*tab\.hidden/);
  });
});

describe('боковое меню на широком экране', () => {
  it('телефон — вкладки снизу, от SIDEBAR_MIN_WIDTH — слева', () => {
    expect(tabBarPositionFor(390)).toBe('bottom');
    expect(tabBarPositionFor(SIDEBAR_MIN_WIDTH - 1)).toBe('bottom');
    expect(tabBarPositionFor(SIDEBAR_MIN_WIDTH)).toBe('left');
    expect(tabBarPositionFor(1440)).toBe('left');
  });
  it('разметка передаёт положение в навигатор', () => {
    const src = readFileSync(join(__dirname, '../../app/(tabs)/_layout.tsx'), 'utf8');
    expect(src).toMatch(/tabBarPositionFor\(useWindowDimensions\(\)\.width\)/);
    expect(src).toMatch(/tabBarPosition:\s*position/);
  });
});
