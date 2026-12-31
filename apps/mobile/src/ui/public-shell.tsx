import { useRouter, type Href } from 'expo-router';
import type { ComponentType } from 'react';
import { View } from 'react-native';
import { isPublicShell } from '@/config/public-shell';
import { MORE_SECTIONS } from '@/navigation/more';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Button, Card, Icon, Screen, Text, type IconName } from '@/ui';
import { InfoScreen } from '@/ui/info';
import { ListGroup, ListRow } from '@/ui/list';

const SECTIONS = [
  { title: 'Подбор программ', text: 'Каталог и индивидуальный подбор подключаются.', href: '/programs', icon: 'compass' },
  { title: 'Личный кабинет', text: 'Вход и управление заявками пока недоступны.', href: '/cabinet', icon: 'user' },
  { title: 'Вита', text: 'ИИ-консультант пока не подключён.', href: '/vita', icon: 'chat' },
  { title: 'Ещё', text: 'Информация и настройки оформления.', href: '/more', icon: 'menu' },
] as const satisfies readonly { title: string; text: string; href: Href; icon: IconName }[];

function StatusCard({ message }: { message: string }) {
  const t = useTheme();
  return <Card style={{ gap: t.space[2], borderLeftWidth: 4, borderLeftColor: t.color.primary }}>
    <Text variant="overline" color="text-secondary">Скоро</Text>
    <Text variant="h3">Раздел подключается</Text>
    <Text variant="body">{message}</Text>
    <Text variant="body-s" color="text-secondary">Пока здесь нельзя отправить личные данные или заявку.</Text>
  </Card>;
}

export function PublicHome() {
  const t = useTheme();
  const router = useRouter();
  return <Screen>
    <View style={{gap: 2}}>
      <Text variant="body-s" color="text-secondary">Student Agency</Text>
      <Text variant="h1" role="header">Куда поедем?</Text>
    </View>
    <Card style={{ borderLeftWidth: 4, borderLeftColor: t.color.primary, gap: t.space[3] }}>
      <Text variant="overline" color="text-secondary">Первая версия приложения</Text>
      <Text variant="h3">Работа, стажировки и обучение за границей</Text>
      <Text variant="body-s">Готовим каталог программ и персональный подбор. Вы уже можете пользоваться навигацией и настроить оформление.</Text>
      <Button label="Открыть раздел подбора" onPress={() => router.push('/programs')} testID="shell-home-programs" />
    </Card>
    <Text variant="overline" color="text-secondary">Разделы приложения</Text>
    <ListGroup>{SECTIONS.map(s => <ListRow key={s.href} icon={s.icon} title={s.title} subtitle={s.text} onPress={() => router.push(s.href)} />)}</ListGroup>
    <Text variant="caption" color="text-secondary">Сервисы подключаются поэтапно. Реальные заявки пока не принимаются.</Text>
  </Screen>;
}

export function PublicMore() {
  const router = useRouter();
  return <Screen>
    <Text variant="h1" role="header">Ещё</Text>
    <ListGroup>{MORE_SECTIONS.map(s => <ListRow key={s.id} icon={s.icon} title={strings.more[s.id].title}
      subtitle={s.id === 'settings' ? 'Тема оформления' : 'Подключается'} onPress={() => router.push(s.href)} testID={`more-${s.id}`} />)}</ListGroup>
  </Screen>;
}

export function PublicPending({ title, message, tab = false }: { title: string; message: string; tab?: boolean }) {
  if (tab) return <Screen><Text variant="h1" role="header">{title}</Text><StatusCard message={message} /></Screen>;
  return <InfoScreen title={title}><StatusCard message={message} /></InfoScreen>;
}

export function PublicAbout() {
  const router = useRouter();
  const t = useTheme();
  return <InfoScreen title="О Student Agency">
    <Card style={{ gap: t.space[2] }}><Icon name="info" color={t.color.primary} />
      <Text variant="h3">Student Agency</Text>
      <Text>Приложение для работы, стажировок и обучения за границей.</Text>
      <Text variant="body-s" color="text-secondary">Каталог и сервисы ещё подключаются.</Text>
    </Card>
    <Button label="На главную" kind="secondary" onPress={() => router.replace('/')} />
  </InfoScreen>;
}

export function pendingScreen(title: string, message: string, tab = false): ComponentType {
  function PendingScreen() { return <PublicPending title={title} message={message} tab={tab} />; }
  return PendingScreen;
}

export function withPublicShell(mock: ComponentType, real: ComponentType): ComponentType {
  return isPublicShell ? real : mock;
}
