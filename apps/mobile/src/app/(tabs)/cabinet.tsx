import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { maskEmail, useApp } from '@/services/ServicesProvider';
import type { ApplicationStatusT } from '@/services/types';
import { fmtDate, strings } from '@/strings';
import { useTheme } from '@/theme';
import { Badge, Button, Card, Icon, LoadState, Screen, Text } from '@/ui';

const S = strings.cabinet;
const TONE: Record<ApplicationStatusT, 'info' | 'good' | 'neutral'> = {
  submitted: 'info',
  manager: 'info',
  processing: 'info',
  ready: 'good',
  withdrawn: 'neutral',
};

/** Кабинет: без входа — объяснение и вход; со входом — заявки и их статусы. Видимость вкладки — флаг cabinetTab. */
function CabinetScreen() {
  const t = useTheme();
  const router = useRouter();
  const { services, session, signOut } = useApp();
  const { state, retry } = useLoad(async () => (session ? services.account.listApplications(session) : []), [session?.email]);

  if (!session)
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: t.space[4], marginTop: t.space[10] }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: t.color['primary-soft'] }}>
            <Icon name="user" size={32} color={t.color.primary} />
          </View>
          <Text variant="h1" role="header" style={{ textAlign: 'center' }}>{S.guestTitle}</Text>
          <Text color="text-secondary" style={{ textAlign: 'center' }}>{S.guestText}</Text>
        </View>
        <Button label={S.signIn} onPress={() => router.push({ pathname: '/login', params: { next: '/cabinet' } })} testID="cabinet-sign-in" />
      </Screen>
    );

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Text variant="h1" role="header">{S.title}</Text>
        <Text variant="body-s" color="text-secondary">{maskEmail(session.email)}</Text>
      </View>
      <View style={{ gap: t.space[3] }}>
        <Text variant="overline" color="text-secondary">{S.applications}</Text>
        {state.status !== 'ready' ? (
          <LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} />
        ) : state.data.length === 0 ? (
          <>
            <Text color="text-secondary">{S.none}</Text>
            <Button kind="secondary" label={S.toFit} onPress={() => router.push('/fit')} />
          </>
        ) : (
          state.data.map((a) => (
            <Card key={a.id} onPress={() => router.push({ pathname: '/application/[id]', params: { id: a.id } })} accessibilityLabel={`${a.programTitle}. ${S.status[a.status]}`}>
              <Text variant="label">{a.programTitle}</Text>
              <Text variant="body-s" color="text-secondary">{fmtDate(a.createdAt)}</Text>
              <Badge tone={TONE[a.status]} label={S.status[a.status]} />
            </Card>
          ))
        )}
      </View>
      <Button kind="secondary" icon="headset" label={S.contact} onPress={() => router.push('/contact')} />
      <Button kind="ghost" label={S.signOut} onPress={signOut} />
    </Screen>
  );
}

export default withPublicShell(CabinetScreen, pendingScreen('Кабинет', 'Вход и история заявок пока недоступны.', true));
