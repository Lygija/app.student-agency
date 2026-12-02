import { useRouter, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { strings } from '@/strings';
import { BackButton, Screen, Text } from './index';

/** Каркас информационного раздела «Ещё»: «Назад», заголовок, содержимое. */
export function InfoScreen({ title, children, fallback = '/more' }: { title: string; children: ReactNode; fallback?: Href }) {
  const router = useRouter();
  return (
    <Screen>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))} />
      <Text variant="h1" role="header">{title}</Text>
      {children}
    </Screen>
  );
}

/** Пометка «заглушка»: текст не утверждён, цен и условий нет. */
export function StubNote() {
  return (
    <Text variant="body-s" color="text-secondary" testID="stub-note">
      {strings.stub}
    </Text>
  );
}
