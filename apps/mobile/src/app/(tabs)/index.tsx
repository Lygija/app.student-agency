import { withPublicShell, PublicHome } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import type { Direction, Program } from '@/data/schemas';
import { evaluateAll } from '@/domain/fit';
import { SIDEBAR_MIN_WIDTH } from '@/navigation/tabs';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { PROGRAM_FORMS, fmt, plural, strings } from '@/strings';
import { useTheme } from '@/theme';
import { Button, Card, HorizontalRow, Icon, LoadState, Screen, Text } from '@/ui';
import { DirectionTile, ProgramCard } from '@/ui/program';
import { VideoConsultationCard } from '@/ui/video-consultation-card';

const S = strings.home;

function HomeScreen() {
  const t = useTheme();
  const router = useRouter();
  const wide = useWindowDimensions().width >= SIDEBAR_MIN_WIDTH;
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
            <HorizontalRow testID="home-directions-row">
              {state.data.directions.map((d) => (
                <DirectionTile key={d.id} direction={d} onPress={() => router.push({ pathname: '/programs', params: { direction: d.id } })} />
              ))}
            </HorizontalRow>
          </View>

          <View style={{ gap: t.space[3] }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="overline" color="text-secondary">{S.popular}</Text>
              <Button kind="ghost" label={S.all} onPress={() => router.push('/programs')} />
            </View>
            <PopularPrograms
              wide={wide}
              programs={state.data.programs}
              directions={state.data.directions}
              onSelect={(slug) => router.push({ pathname: '/program/[slug]', params: { slug } })}
            />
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

          <VideoConsultationCard />
          <Text variant="caption" color="text-secondary">{strings.common.mockNotice}</Text>
        </>
      )}
    </Screen>
  );
}

/** Узкий экран — карусель 250 pt из макета A, широкий — три карточки в строке. */
function PopularPrograms({ wide, programs, directions, onSelect }: {
  wide: boolean;
  programs: Program[];
  directions: Direction[];
  onSelect: (slug: string) => void;
}) {
  const t = useTheme();
  const popular = programs.filter((p) => p.popular);
  const card = (p: Program) => (
    <View key={p.slug} style={wide ? { flex: 1, minWidth: 0 } : { width: 250, flexShrink: 0 }}>
      <ProgramCard
        variant="featured"
        program={p}
        direction={directions.find((d) => d.id === p.directionId)}
        onPress={() => onSelect(p.slug)}
      />
    </View>
  );
  if (!wide) return <HorizontalRow testID="home-popular-row">{popular.map(card)}</HorizontalRow>;
  const rows = Array.from({ length: Math.ceil(popular.length / 3) }, (_, i) => popular.slice(i * 3, i * 3 + 3));
  return (
    <View testID="home-popular-grid" style={{ gap: t.space[3] }}>
      {rows.map((row) => (
        <View key={row[0]?.slug} style={{ flexDirection: 'row', gap: t.space[3] }}>
          {row.map(card)}
          {Array.from({ length: 3 - row.length }, (_, i) => <View key={`empty-${i}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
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

export default withPublicShell(HomeScreen, PublicHome);
