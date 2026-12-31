import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { appConfig, type Contact } from '@/config/app-config';
import { useApp } from '@/services/ServicesProvider';
import { ContactMethod, ContactRequestSchema, type ContactTicket } from '@/services/types';
import { useOnline } from '@/state/connectivity';
import { fmt, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Button, Card, Chip, Field, Screen, Text, type IconName } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.contact;
const ICON: Record<Contact['kind'], IconName> = { email: 'mail', telegram: 'send', phone: 'phone', site: 'globe' };
const METHODS = ContactMethod.options;

/**
 * «Связаться с менеджером»: запрос менеджеру (мок) и внешние ссылки из конфигурации.
 * Из чата с Витой вопрос приходит через состояние приложения (handoffQuestion), а не через адрес страницы.
 */
function ContactScreen() {
  const t = useTheme();
  const router = useRouter();
  const online = useOnline();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { services, session, handoffQuestion, setHandoffQuestion } = useApp();
  const fromVita = from === 'vita' && !!handoffQuestion;
  const [method, setMethod] = useState<(typeof METHODS)[number]>('email');
  const [question, setQuestion] = useState(fromVita ? handoffQuestion! : '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ question?: string; email?: string; phone?: string; submit?: string }>({});
  const [ticket, setTicket] = useState<ContactTicket | null>(null);
  const [linkFailed, setLinkFailed] = useState<Contact | null>(null);

  const submit = async () => {
    const draft = {
      method,
      question,
      origin: fromVita ? ('vita' as const) : ('general' as const),
      ...(session ? {} : { email }),
      ...(phone.trim() ? { phone: phone.trim() } : {}),
    };
    const parsed = ContactRequestSchema.safeParse(draft);
    if (!parsed.success || (!session && !email.trim())) {
      const paths = new Set(parsed.success ? [] : parsed.error.issues.map((i) => String(i.path[0])));
      setErrors({
        question: paths.has('question') ? S.questionError : undefined,
        email: paths.has('email') || (!session && !email.trim()) ? strings.auth.emailError : undefined,
        phone: paths.has('phone') ? strings.apply.phoneRequired : undefined,
      });
      return;
    }
    setErrors({});
    try {
      setTicket(await services.contact.createRequest(session, parsed.data));
      setHandoffQuestion(null);
    } catch (e) {
      setErrors({ submit: errorText(e, S.error) });
    }
  };

  const open = async (c: Contact) => {
    setLinkFailed(null);
    try {
      await Linking.openURL(c.url);
    } catch {
      setLinkFailed(c);
    }
  };

  return (
    <Screen footer={ticket ? undefined : <Button label={S.send} onPress={submit} testID="contact-send" />}>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Text variant="h1" role="header">{S.title}</Text>
      <Text color="text-secondary">{S.text}</Text>

      {ticket ? (
        <Card>
          <Text variant="h3" testID="contact-sent">{S.sent}</Text>
          <Text variant="body-s" color="text-secondary">{fmt(S.sentText, { id: ticket.id })}</Text>
        </Card>
      ) : (
        <View style={{ gap: t.space[4] }}>
          <Text variant="h2" role="header">{S.formTitle}</Text>
          {fromVita ? <Text variant="body-s" color="text-secondary" testID="contact-from-vita">{S.fromVita}</Text> : null}
          <View style={{ gap: 6 }}>
            <Text variant="label">{S.method}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {METHODS.map((m) => (
                <Chip key={m} label={strings.apply.methods[m]} selected={method === m} onPress={() => setMethod(m)} />
              ))}
            </View>
          </View>
          {!session ? <Field label={S.emailGuest} value={email} onChangeText={(v) => setEmail(v.slice(0, 120))} keyboardType="email-address" autoComplete="email" error={errors.email} /> : null}
          {method === 'phone' ? <Field label={S.phone} value={phone} onChangeText={(v) => setPhone(v.slice(0, 20))} keyboardType="phone-pad" autoComplete="tel" error={errors.phone} /> : null}
          <Field label={S.question} value={question} onChangeText={(v) => setQuestion(v.slice(0, 500))} multiline maxLength={500} error={errors.question} testID="contact-question" />
          {errors.submit ? <Text color="danger">{errors.submit}</Text> : null}
          {!online ? <Text variant="body-s" color="warning">{strings.offline.action}</Text> : null}
        </View>
      )}

      <View style={{ gap: t.space[2] }}>
        <Text variant="overline" color="text-secondary">{S.other}</Text>
        {appConfig.contacts.map((c) => (
          <Button key={c.url} kind="secondary" icon={ICON[c.kind]} label={c.label} onPress={() => open(c)} />
        ))}
        {linkFailed ? <Text color="warning">{fmt(S.openFailed, { value: linkFailed.label })}</Text> : null}
      </View>
    </Screen>
  );
}

export default withPublicShell(ContactScreen, pendingScreen('Связь с менеджером', 'Контакты и форма связи пока не подключены.'));
