import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useApp } from '@/services/ServicesProvider';
import { ServiceError } from '@/services/types';
import { useOnline } from '@/state/connectivity';
import { strings } from '@/strings';
import { MAX_FONT_SCALE, TOUCH_MIN, useTheme } from '@/theme';
import { Button, Icon, Screen, Text } from '@/ui';
import { errorText } from '@/ui/errors';

const S = strings.vita;

interface Msg {
  id: number;
  from: 'me' | 'vita';
  text: string;
}

/**
 * Чат с Витой (мок). Сбой: сообщение не теряется, есть «Повторить» и «Написать менеджеру» —
 * вопрос передаётся на экран запроса менеджеру через состояние приложения, а не через адрес страницы.
 * Видимость вкладки — флаг vitaTab. История — только в памяти этого экрана.
 */
function VitaScreen() {
  const t = useTheme();
  const router = useRouter();
  const online = useOnline();
  const { services, session, setHandoffQuestion } = useApp();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<{ text: string; offline: boolean } | null>(null);
  const seq = useRef(0);
  const scroll = useRef<ScrollViewInstance>(null);

  if (!session)
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: t.space[4], marginTop: t.space[10] }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: t.color['primary-soft'] }}>
            <Icon name="chat" size={32} color={t.color.primary} />
          </View>
          <Text variant="h1" role="header" style={{ textAlign: 'center' }}>{S.guestTitle}</Text>
          <Text color="text-secondary" style={{ textAlign: 'center' }}>{S.guestText}</Text>
        </View>
        <Button label={S.signIn} onPress={() => router.push({ pathname: '/login', params: { next: '/vita' } })} testID="vita-sign-in" />
      </Screen>
    );

  const ask = async (text: string, alreadyShown: boolean) => {
    const value = text.trim();
    if (!value || busy) return;
    if (!alreadyShown) setMessages((m) => [...m, { id: ++seq.current, from: 'me', text: value }]);
    setDraft('');
    setFailed(null);
    setBusy(true);
    try {
      const reply = await services.vita.send(session, value);
      setMessages((m) => [...m, { id: ++seq.current, from: 'vita', text: reply.text }]);
    } catch (e) {
      setFailed({ text: value, offline: e instanceof ServiceError && e.code === 'offline' });
    } finally {
      setBusy(false);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  const toManager = () => {
    if (failed) setHandoffQuestion(failed.text);
    router.push({ pathname: '/contact', params: { from: 'vita' } });
  };

  return (
    <Screen
      scroll={false}
      footer={
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            testID="vita-input"
            value={draft}
            onChangeText={(v) => setDraft(v.slice(0, 2000))}
            placeholder={S.input}
            placeholderTextColor={t.color['text-secondary']}
            accessibilityLabel={S.inputLabel}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            onSubmitEditing={() => ask(draft, false)}
            style={[t.type('body'), { flex: 1, minHeight: TOUCH_MIN, borderRadius: TOUCH_MIN / 2, paddingHorizontal: 16, color: t.color.text, backgroundColor: t.color['surface-sunken'], borderWidth: 1.5, borderColor: t.color['border-strong'] }]}
          />
          <Pressable
            testID="vita-send"
            accessibilityRole="button"
            accessibilityLabel={S.send}
            onPress={() => ask(draft, false)}
            style={{ width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: TOUCH_MIN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: t.color.primary }}
          >
            <Icon name="send" size={20} color={t.color['on-primary']} />
          </Pressable>
        </View>
      }
    >
      <View style={{ gap: 2 }}>
        <Text variant="h1" role="header">{S.title}</Text>
        <Text variant="body-s" color="text-secondary">{S.subtitle}</Text>
        <Text variant="caption" color="text-secondary">{S.demo}</Text>
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} accessibilityLiveRegion="polite">
        {messages.map((m) => (
          <View
            key={m.id}
            accessibilityLabel={`${m.from === 'me' ? S.you : S.title}: ${m.text}`}
            style={{
              alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
              maxWidth: '85%',
              padding: 12,
              borderRadius: 18,
              backgroundColor: m.from === 'me' ? t.color.primary : t.color.surface,
              borderWidth: m.from === 'me' ? 0 : 1,
              borderColor: t.color.border,
            }}
          >
            <Text color={m.from === 'me' ? 'on-primary' : 'text'}>{m.text}</Text>
          </View>
        ))}
        {busy ? <Text variant="body-s" color="text-secondary">{S.thinking}</Text> : null}
      </ScrollView>
      {failed ? (
        <View accessibilityRole="alert" testID="vita-failure" style={{ gap: 10, padding: t.space[4], borderRadius: t.radius.md, backgroundColor: t.color['warning-soft'] }}>
          <Text variant="label">{failed.offline ? errorText(new ServiceError('offline')) : S.failTitle}</Text>
          {!failed.offline ? <Text variant="body-s">{S.failText}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button kind="secondary" label={S.retry} onPress={() => ask(failed.text, true)} testID="vita-retry" />
            <Button label={S.toManager} icon="headset" onPress={toManager} testID="vita-to-manager" />
          </View>
        </View>
      ) : null}
      {!online && !failed ? <Text variant="body-s" color="warning">{strings.offline.action}</Text> : null}
    </Screen>
  );
}

export default withPublicShell(VitaScreen, pendingScreen('Вита', 'ИИ-консультант ещё не подключён.', true));
