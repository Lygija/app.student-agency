import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { useApp } from '@/services/ServicesProvider';
import type { Application } from '@/services/types';
import { APPLICATION_STEPS as ORDER, currentStep } from '@/domain/application';
import { fmt, fmtDate, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Badge, Button, Card, Icon, LoadState, Screen, Text } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.application;

export default function ApplicationScreen() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, session } = useApp();
  const [override, setOverride] = useState<Application | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { state, retry } = useLoad(async () => (session ? services.account.getApplication(session, String(id ?? '')) : null), [id, session?.email]);

  if (!session) return <Redirect href={{ pathname: '/login', params: { next: '/cabinet' } }} />;
  const back = <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/cabinet'))} />;
  if (state.status !== 'ready') return <Screen>{back}<LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} /></Screen>;
  const app = override ?? state.data;
  if (!app) return <Screen>{back}<Text variant="h2" role="header">{S.notFound}</Text></Screen>;

  const cur = currentStep(app.status);
  const withdraw = async () => {
    setError(null);
    try {
      setOverride(await services.account.withdrawApplication(session, app.id));
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Screen>
      {back}
      <Text variant="h1" role="header">{S.title}</Text>
      <Card>
        <Text variant="h3">{app.programTitle}</Text>
        <Text variant="body-s" color="text-secondary">{fmt(S.sent, { date: fmtDate(app.createdAt) })}</Text>
        {app.linked ? <Badge tone="neutral" label={S.linked} /> : null}
      </Card>

      {cur < 0 ? (
        <Text testID="application-withdrawn" color="text-secondary">{S.withdrawn}</Text>
      ) : (
        <View accessibilityRole="list" testID="application-timeline">
          {ORDER.map((step, i) => {
            const done = i < cur;
            const now = i === cur;
            return (
              <View key={step} style={{ flexDirection: 'row', gap: 12 }} accessibilityLabel={`${S.steps[step]}${now ? ', текущий шаг' : done ? ', пройден' : ''}`}>
                <View style={{ alignItems: 'center' }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: done ? t.color.success : now ? t.color.primary : t.color.surface,
                      borderWidth: done || now ? 0 : 2,
                      borderColor: t.color['border-strong'],
                    }}
                  >
                    {done ? <Icon name="check" size={16} color={t.color.surface} /> : null}
                  </View>
                  {i < ORDER.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 20, backgroundColor: done ? t.color.success : t.color.border }} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: 16, gap: 2 }}>
                  <Text variant="label" testID={now ? 'application-current-step' : undefined}>{S.steps[step]}</Text>
                  {now && step !== 'form' ? <Text variant="body-s" color="text-secondary">{S.now[step]}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
      )}

      <View style={{ gap: t.space[2] }}>
        <Button kind="secondary" icon="chat" label={S.askVita} onPress={() => router.push('/vita')} />
        <Button kind="secondary" icon="headset" label={S.contact} onPress={() => router.push('/contact')} />
        {cur >= 0 ? <Button kind="ghost" label={S.withdraw} onPress={withdraw} /> : null}
        {error ? <Text color="danger">{error}</Text> : null}
      </View>
    </Screen>
  );
}
