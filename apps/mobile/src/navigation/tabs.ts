import type { AppConfig } from '@/config/app-config';
import { strings } from '@/strings';
import type { IconName } from '@/ui';

/**
 * Вкладки приложения и их видимость по флагам конфигурации. Чистая функция:
 * разметка (src/app/(tabs)/_layout.tsx) берёт отсюда список и передаёт `hidden` в Expo Router.
 * В установленном expo-router 58.0.33 `hidden: true` — то же, во что превращается шорткат `href: null`
 * (build/layouts/TabsClient.js), то есть вкладка не отображается.
 *
 * Порядок: Главная, Подбор, Кабинет, Вита, Ещё. Маршрут «Подбора» — `programs` (адрес /programs сохранён).
 */
export interface TabSpec {
  /** Имя маршрута в src/app/(tabs). */
  name: 'index' | 'programs' | 'cabinet' | 'vita' | 'more';
  title: string;
  icon: IconName;
  hidden: boolean;
}

export function tabsFor(features: AppConfig['features']): TabSpec[] {
  return [
    { name: 'index', title: strings.tabs.home, icon: 'home', hidden: false },
    { name: 'programs', title: strings.tabs.fit, icon: 'compass', hidden: false },
    { name: 'cabinet', title: strings.tabs.cabinet, icon: 'user', hidden: !features.cabinetTab },
    { name: 'vita', title: strings.tabs.vita, icon: 'chat', hidden: !features.vitaTab },
    { name: 'more', title: strings.tabs.more, icon: 'menu', hidden: false },
  ];
}

/** С этой ширины окна (планшет, веб на компьютере) вкладки показываются боковым меню слева. */
export const SIDEBAR_MIN_WIDTH = 900;

export function tabBarPositionFor(width: number): 'bottom' | 'left' {
  return width >= SIDEBAR_MIN_WIDTH ? 'left' : 'bottom';
}
