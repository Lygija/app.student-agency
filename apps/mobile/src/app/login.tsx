import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { PublicAdminPasswordScreen } from '@/ui/PublicAdminPasswordScreen';
import { PublicOtpLoginScreen } from '@/ui/PublicOtpLoginScreen';
import { usePublicAuth } from '@/services/PublicAuthProvider';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { DEMO_CODE, DEMO_LINK_EMAIL } from '@/services/mock/mockServices';
import { maskEmail, safeNext, useApp } from '@/services/ServicesProvider';
import { Email, OtpCode, ServiceError } from '@/services/types';
import { useOnline } from '@/state/connectivity';
import { fmt, strings } from '@/strings';
import { BackButton, Button, Field, Screen, Text } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.auth;

/** Вход по одноразовому коду на e-mail (мок): e-mail → код → «Это ваша заявка?» (если есть) → next. */
function LoginScreen() {
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const target = safeNext(next);
  const { services, signIn } = useApp();
  const online = useOnline();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const requestCode = async () => {
    const parsed = Email.safeParse(email);
    if (!parsed.success) return setError(S.emailError);
    setBusy(true);
    setError(null);
    try {
      const r = await services.auth.requestCode(parsed.data);
      setEmail(parsed.data);
      setResendIn(r.resendInSec);
      setStep('code');
    } catch (e) {
      // Повторный запрос раньше времени: код уже отправлен — переходим к вводу.
      if (e instanceof ServiceError && e.code === 'too_soon') {
        setEmail(parsed.data);
        setResendIn(e.details.retryInSec ?? 60);
        setStep('code');
      } else setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!OtpCode.safeParse(code).success) return setError(S.codeError);
    setBusy(true);
    setError(null);
    try {
      const session = await services.auth.verifyCode(email, code);
      signIn(session);
      const candidates = await services.account.linkCandidates(session).catch(() => []);
      router.replace(candidates.length > 0 ? { pathname: '/link', params: { next: target } } : (target as never));
    } catch (e) {
      setError(errorText(e));
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  const back = <BackButton onPress={() => (step === 'code' ? setStep('email') : router.canGoBack() ? router.back() : router.replace('/'))} />;

  if (step === 'email')
    return (
      <Screen footer={<Button label={S.getCode} onPress={requestCode} testID="login-get-code" />}>
        {back}
        <View style={{ gap: 8 }}>
          <Text variant="h1" role="header">{S.title}</Text>
          <Text color="text-secondary">{S.text}</Text>
        </View>
        <Field label={S.email} value={email} onChangeText={(v) => setEmail(v.slice(0, 120))} keyboardType="email-address" autoComplete="email" error={error} testID="login-email" />
        <Text variant="caption" color="text-secondary">{S.privacy}</Text>
        <Text variant="caption" color="text-secondary">{fmt(S.demoHint, { code: DEMO_CODE, email: DEMO_LINK_EMAIL })}</Text>
        {busy ? <Text variant="body-s" color="text-secondary">{strings.common.loading}</Text> : null}
        {!online ? <Text variant="body-s" color="warning">{strings.offline.action}</Text> : null}
      </Screen>
    );

  return (
    <Screen footer={<Button label={S.signIn} onPress={verify} testID="login-verify" />}>
      {back}
      <View style={{ gap: 8 }}>
        <Text variant="h1" role="header">{S.codeTitle}</Text>
        <Text color="text-secondary">{fmt(S.codeText, { email: maskEmail(email) })}</Text>
      </View>
      <Field label={S.code} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} error={error} testID="login-code" />
      {resendIn > 0 ? (
        <Text variant="body-s" color="text-secondary">{fmt(S.resendIn, { sec: resendIn })}</Text>
      ) : (
        <Button kind="ghost" label={S.resend} onPress={requestCode} />
      )}
      <Button kind="ghost" label={S.changeEmail} onPress={() => setStep('email')} />
    </Screen>
  );
}

const PendingLogin = pendingScreen('Вход', 'Авторизация пока не подключена.');
function PublicLoginRoute() {
  const { enabled, passwordPilot } = usePublicAuth();
  return enabled ? (passwordPilot ? <PublicAdminPasswordScreen /> : <PublicOtpLoginScreen />) : <PendingLogin />;
}

export default withPublicShell(LoginScreen, PublicLoginRoute);
