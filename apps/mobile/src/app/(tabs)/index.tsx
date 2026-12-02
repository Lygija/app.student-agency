import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { evaluateAll } from '@/domain/fit';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { PROGRAM_FORMS, fmt, plural, strings } from '@/strings';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Icon, LoadState, Screen, Text } from '@/ui';
import { ProgramCard } from '@/ui/program';

const S = strings.home;

export default function HomeScreen() {
  const t = useTheme();
  const router = useRouter();
  const { complete } = useFitAnswers();
  const { state, retry } = useLoad(
    async (repo) => {
      const [directions, programs, questions] = await Promise.all([repo.listDirections(), repo.listPrograms(), repo.getFitQuestions()]);
      return { directions, programs, questionCount: questions.length };
    },
    [],
  );

  return (
    <Screen>
      <View style={{ gap: 2 }}>
        <Text variant="body-s" color="text-secondary">{S.subtitle}</Text>
        <Text variant="h1" role="header">{S.title}</Text>
      </View>

      {state.status !== 'ready' ? (
        <LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} />
      ) : (
        <>
          <NextStep
            questionCount={state.data.questionCount}
            goodCount={complete ? evaluateAll(state.data.programs, complete).good.length : null}
            onStart={() => router.push('/fit')}
          />

          <View style={{ gap: t.space[3] }}>
            <Text variant="overline" color="text-secondary">{S.directions}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space[2] }}>
              {state.data.directions.map((d) => (
                <Chip key={d.id} label={d.title} selected={false} onPress={() => router.push({ pathname: '/programs', params: { direction: d.id } })} />
              ))}
            </ScrollView>
          </View>

          <View style={{ gap: t.space[3] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="overline" color="text-secondary">{S.popular}</Text>
              <Button kind="ghost" label={S.all} onPress={() => router.push('/programs')} />
            </View>
            {state.data.programs
              .filter((p) => p.popular)
              .map((p) => (
                <ProgramCard
                  key={p.slug}
                  program={p}
                  direction={state.data.directions.find((d) => d.id === p.directionId)}
                  onPress={() => router.push({ pathname: '/program/[slug]', params: { slug: p.slug } })}
                />
              ))}
          </View>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[3] }}>
              <Icon name="headset" color={t.color.primary} />
              <View style={{ flex: 1 }}>
                <Text variant="label">{S.askTitle}</Text>
                <Text variant="body-s" color="text-secondary">{S.askText}</Text>
              </View>
            </View>
            <Button kind="secondary" label={S.askCta} onPress={() => router.push('/contact')} />
          </Card>

          <Text variant="caption" color="text-secondary">{strings.common.mockNotice}</Text>
        </>
      )}
    </Screen>
  );
}

function NextStep({ questionCount, goodCount, onStart }: { questionCount: number; goodCount: number | null; onStart: () => void }) {
  const t = useTheme();
  const done = goodCount !== null;
  return (
    <Card style={{ borderLeftWidth: 4, borderLeftColor: t.color.primary, gap: t.space[3] }}>
      <Text variant="overline" color="text-secondary">{done ? S.resultOverline : S.startOverline}</Text>
      <Text variant="h3">
        {done
          ? goodCount > 0
            ? fmt(S.resultTitle, { count: goodCount, programs: plural(goodCount, PROGRAM_FORMS) })
            : S.resultTitleNone
          : S.startTitle}
      </Text>
      {done ? null : <Text variant="body-s" color="text-secondary">{fmt(S.startText, { count: questionCount })}</Text>}
      <Button label={done ? S.resultCta : S.startCta} onPress={onStart} testID="home-fit-cta" />
    </Card>
  );
}
