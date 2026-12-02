import { strings } from '@/strings';
import type { IconName } from '@/ui';

/** Разделы экрана «Ещё». Чистые данные: экран (src/app/(tabs)/more.tsx) рисует список отсюда. */
export interface MoreSection {
  id: keyof typeof strings.more & ('faq' | 'questionnaire' | 'directions' | 'process' | 'contact' | 'about' | 'privacy' | 'settings');
  href: '/info/faq' | '/info/questionnaire' | '/info/directions' | '/info/process' | '/contact' | '/info/about' | '/info/privacy' | '/info/settings';
  icon: IconName;
}

export const MORE_SECTIONS: readonly MoreSection[] = [
  { id: 'faq', href: '/info/faq', icon: 'help' },
  { id: 'questionnaire', href: '/info/questionnaire', icon: 'doc' },
  { id: 'directions', href: '/info/directions', icon: 'globe' },
  { id: 'process', href: '/info/process', icon: 'list' },
  { id: 'contact', href: '/contact', icon: 'headset' },
  { id: 'about', href: '/info/about', icon: 'info' },
  { id: 'privacy', href: '/info/privacy', icon: 'shield' },
  { id: 'settings', href: '/info/settings', icon: 'settings' },
];

/** Путь к файлу маршрута для адреса (для проверки в тестах, что раздел ведёт на существующий экран). */
export function routeFileFor(href: MoreSection['href']): string {
  if (href === '/info/questionnaire') return 'info/questionnaire/index.tsx';
  return `${href.slice(1)}.tsx`;
}
