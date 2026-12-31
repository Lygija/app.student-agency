import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { canApply } from '@/domain/fit';
import type { FitAnswers } from '@/data/schemas';
import { maskEmail, useApp } from '@/services/ServicesProvider';
import { ContactMethod, Phone } from '@/services/types';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { useOnline } from '@/state/connectivity';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Button, Card, Checkbox, Chip, Field, LoadState, Screen, Text } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.apply;
const METHODS = ContactMethod.options;

/** Ключ идемпотентности создаётся один раз на экран: повторное нажатие или повтор после сбоя не создаёт дубль. */
const newKey = () => `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

function answerLabel(key: keyof FitAnswers, value: string, options: { value: string; label: string }[] | undefined) {
  return options?.find((o) => o.value === value)?.label ?? value;
}

function ApplyScreen() {
  const t = useTheme();
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { services, session, recordApplicationSubmission } = useApp();
  const { complete } = useFitAnswers();
  const online = useOnline();
  const { state, retry } = useLoad(async (repo) => {
    const [program, questions] = await Promise.all([repo.getProgram(String(slug ?? '')), repo.getFitQuestions()]);
    return { program, questions };
  }, [slug]);
  const [method, setMethod] = useState<(typeof METHODS)[number]>('email');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ phone?: string; consent?: string; submit?: string }>({});
  const [busy, setBusy] = useState(false);
  const [key] = useState(newKey);

  // Набор «Скоро» или закрыт — формы нет, возвращаем на экран программы (и без входа: сначала узнаём программу).
  if (state.status === 'ready' && state.data.program && !canApply(state.data.program.recruitment)) {
    return <Redirect href={{ pathname: '/program/[slug]', params: { slug: state.data.program.slug } }} />;
  }
  const back = <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/programs'))} />;
  if (!session && state.status === 'loading') return <Screen>{back}<LoadState status="loading" onRetry={retry} /></Screen>;
  if (!session) return <Redirect href={{ pathname: '/login', params: { next: `/apply/${String(slug ?? '')}` } }} />;
  if (state.status !== 'ready') return <Screen>{back}<LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} /></Screen>;
  const { program, questions } = state.data;
  if (!program) return <Screen>{back}<Text variant="h2" role="header">{strings.program.notFound}</Text></Screen>;

  const submit = async () => {
    const next: typeof errors = {};
    const phoneTrim = phone.trim();
    if (phoneTrim && !Phone.safeParse(phoneTrim).success) next.phone = S.phoneError;
    if (method === 'phone' && !phoneTrim) next.phone = S.phoneRequired;
    if (!consent) next.consent = S.consentRequired;
    setErrors(next);
    if (Object.keys(next).length || !complete || busy) return;
    setBusy(true);
    try {
      const app = await services.account.submitApplication(
        session,
        {
          programSlug: program.slug,
          programTitle: program.title,
          contactMethod: method,
          ...(phoneTrim ? { phone: phoneTrim } : {}),
          answers: complete,
          consent: true,
        },
        key,
      );
      recordApplicationSubmission(session, app);
      router.replace({ pathname: '/application/[id]', params: { id: app.id } });
    } catch (e) {
      setErrors({ submit: errorText(e, S.error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={complete ? <Button label={busy ? S.sending : S.submit} onPress={submit} testID="apply-submit" /> : <Button label={S.toFit} onPress={() => router.push('/fit')} />}>
      {back}
      <Text variant="h1" role="header">{S.title}</Text>
      <Card>
        <Text variant="h3">{program.title}</Text>
        <Text variant="body-s" color="text-secondary">{`${program.flag} ${program.country} · ${program.term}`}</Text>
      </Card>

      <View style={{ gap: t.space[2] }}>
        <Text variant="h2" role="header">{S.answers}</Text>
        {complete ? (
          (Object.keys(S.answerLabels) as (keyof FitAnswers)[]).map((k) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text color="text-secondary">{S.answerLabels[k]}</Text>
              <Text variant="label" style={{ flexShrink: 1, textAlign: 'right' }}>{answerLabel(k, complete[k], questions.find((q) => q.key === k)?.options)}</Text>
            </View>
          ))
        ) : (
          <Text color="text-secondary">{S.noAnswers}</Text>
        )}
      </View>

      {complete ? (
        <View style={{ gap: t.space[4] }}>
          <View style={{ gap: 6 }}>
            <Text variant="label">{S.email}</Text>
            <Text color="text-secondary" testID="apply-email">{maskEmail(session.email)}</Text>
          </View>
          <View style={{ gap: 6 }}>
            <Text variant="label">{S.method}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {METHODS.map((m) => (
                <Chip key={m} label={S.methods[m]} selected={method === m} onPress={() => setMethod(m)} />
              ))}
            </View>
          </View>
          <Field label={S.phone} value={phone} onChangeText={(v) => setPhone(v.slice(0, 20))} keyboardType="phone-pad" autoComplete="tel" error={errors.phone} testID="apply-phone" />
          <View style={{ gap: 4 }}>
            <Checkbox label={S.consent} checked={consent} onPress={() => setConsent(!consent)} testID="apply-consent" />
            {errors.consent ? <Text variant="body-s" color="danger">{errors.consent}</Text> : null}
          </View>
          {errors.submit ? <Text color="danger" testID="apply-error">{errors.submit}</Text> : null}
          {!online ? <Text variant="body-s" color="warning">{strings.offline.action}</Text> : null}
        </View>
      ) : null}
    </Screen>
  );
}

export default withPublicShell(ApplyScreen, pendingScreen('Заявка', 'Приём заявок пока не открыт.'));
