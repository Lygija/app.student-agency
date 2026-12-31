import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { maskEmail, safeNext, useApp } from '@/services/ServicesProvider';
import type { LinkCandidate } from '@/services/types';
import { useLoad } from '@/data/RepositoryProvider';
import { fmt, fmtDate, strings } from '@/strings';
import { useTheme } from '@/theme';
import { Badge, Button, Card, Icon, LoadState, Screen, Text } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.link;

/** «Это ваша заявка?»: привязка прежней заявки только по явному подтверждению; данные не копируются. */
function LinkScreen() {
  const t = useTheme();
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const target = safeNext(next);
  const { services, session } = useApp();
  const { state, retry } = useLoad(async () => (session ? services.account.linkCandidates(session) : []), [session?.email]);
  const [error, setError] = useState<string | null>(null);

  if (!session) return <Redirect href="/login" />;
  if (state.status !== 'ready') return <Screen><LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} /></Screen>;
  const c: LinkCandidate | undefined = state.data[0];
  if (!c) return <Redirect href={target as never} />;

  const decide = async (yes: boolean) => {
    setError(null);
    try {
      await (yes ? services.account.confirmLink(session, c.id) : services.account.declineLink(session, c.id));
      router.replace(target as never);
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Screen
      footer={
        <>
          <Button label={S.yes} onPress={() => decide(true)} testID="link-yes" />
          <Button kind="secondary" label={S.no} onPress={() => decide(false)} testID="link-no" />
        </>
      }
    >
      <View style={{ gap: 8 }}>
        <Text variant="h1" role="header">{S.title}</Text>
        <Text color="text-secondary">{fmt(S.text, { email: maskEmail(session.email) })}</Text>
      </View>
      <Card>
        <Text variant="overline" color="text-secondary">{fmt(S.from, { date: fmtDate(c.createdAt) })}</Text>
        <Text variant="h3">{c.programTitle}</Text>
        <Badge tone={c.status === 'active' ? 'info' : 'neutral'} label={S.status[c.status]} />
      </Card>
      <View style={{ flexDirection: 'row', gap: 10, padding: t.space[3], backgroundColor: t.color['primary-soft'], borderRadius: t.radius.md }}>
        <Icon name="check" size={20} color={t.color.primary} />
        <Text variant="body-s" style={{ flex: 1 }}>{S.note}</Text>
      </View>
      {error ? <Text color="danger">{error}</Text> : null}
    </Screen>
  );
}

export default withPublicShell(LinkScreen, pendingScreen('Связь с заявкой', 'Авторизация и заявки пока недоступны.'));
