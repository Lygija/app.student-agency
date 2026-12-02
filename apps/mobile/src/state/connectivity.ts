import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Состояние связи без новых зависимостей.
 * - Веб: navigator.onLine и события online/offline браузера.
 * - iOS/Android: в этом каркасе НЕ определяется (нужен модуль сети, его не добавляем);
 *   считаем «онлайн», а сбои запросов обрабатывают сами экраны. Записано в README как ограничение.
 * Для тестов и демо состояние можно задать вручную: connectivity.set(false).
 */
type Listener = () => void;

function initialOnline(): boolean {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') return navigator.onLine;
  return true;
}

let online = initialOnline();
const listeners = new Set<Listener>();

export const connectivity = {
  isOnline: () => online,
  set(value: boolean) {
    if (value === online) return;
    online = value;
    listeners.forEach((l) => l());
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('online', () => connectivity.set(true));
  window.addEventListener('offline', () => connectivity.set(false));
}

export function useOnline(): boolean {
  return useSyncExternalStore(connectivity.subscribe, connectivity.isOnline, connectivity.isOnline);
}
