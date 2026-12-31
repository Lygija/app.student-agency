import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { usePrefs } from '@/state/AppPrefs';
import { fmt, fmtDate, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Badge, Button, Card, Screen, Text } from '@/ui';
import { DemoNotice } from '@/ui/demo';

const S = strings.questionnaire;

/** Анкета (демо): мои анкеты и создание новой. Ничего не отправляется и не сохраняется. */
function QuestionnaireListScreen() {
  const t = useTheme();
  const router = useRouter();
  const { questionnaires, createQuestionnaire } = usePrefs();
  const create = () => {
    const q = createQuestionnaire();
    router.push({ pathname: '/info/questionnaire/[id]', params: { id: q.id } });
  };
  return (
    <Screen>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))} />
      <Text variant="h1" role="header">{S.title}</Text>
      <DemoNotice />
      <Button label={S.create} icon="doc" onPress={create} testID="questionnaire-create" />
      <View style={{ gap: t.space[3] }}>
        <Text variant="overline" color="text-secondary">{S.mine}</Text>
        {questionnaires.length === 0 ? (
          <Text color="text-secondary" testID="questionnaire-none">{S.none}</Text>
        ) : (
          questionnaires.map((q) => (
            <Card
              key={q.id}
              onPress={() => router.push({ pathname: '/info/questionnaire/[id]', params: { id: q.id } })}
              accessibilityLabel={`${fmt(S.editTitle, { n: q.n })}. ${S.status[q.status]}`}
            >
              <Text variant="label">{fmt(S.editTitle, { n: q.n })}</Text>
              <Text variant="body-s" color="text-secondary">{fmtDate(new Date(q.updatedAt).toISOString())}</Text>
              <Badge tone={q.status === 'sent' ? 'good' : 'neutral'} label={S.status[q.status]} />
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}

export default withPublicShell(QuestionnaireListScreen, pendingScreen('Анкета', 'Заполнение и отправка анкеты пока недоступны.'));
