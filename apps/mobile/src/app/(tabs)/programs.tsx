import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { Slug } from '@/data/schemas';
import { evaluateProgram } from '@/domain/fit';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { strings } from '@/strings';
import { MAX_FONT_SCALE, TOUCH_MIN, useTheme } from '@/theme';
import { Button, Card, Chip, HorizontalRow, Icon, LoadState, Screen, Text } from '@/ui';
import { ProgramCard } from '@/ui/program';

const S = strings.programs;

function ProgramsScreen() {
  const t = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ direction?: string }>();
  // Параметр из ссылки проверяется: некорректное значение игнорируется.
  const initialDirection = Slug.safeParse(params.direction).success ? params.direction : undefined;
  const [direction, setDirection] = useState<string | undefined>(initialDirection);
  const [query, setQuery] = useState('');
  const [studentsOnly, setStudentsOnly] = useState(false);
  const { complete } = useFitAnswers();

  const filter = useMemo(
    () => ({ query: query.trim() || undefined, directionId: direction, studentsOnly: studentsOnly || undefined }),
    [query, direction, studentsOnly],
  );
  const directions = useLoad((repo) => repo.listDirections(), []);
  const programs = useLoad((repo) => repo.listPrograms(filter), [filter]);
  const reset = () => {
    setQuery('');
    setDirection(undefined);
    setStudentsOnly(false);
  };

  return (
    <Screen>
      <Text variant="h1" role="header">{S.title}</Text>
      {/* Подбор: начать или вернуться к предварительному результату; ниже — каталог с отметками. */}
      <Card style={{ borderLeftWidth: 4, borderLeftColor: t.color.primary, gap: t.space[2] }}>
        <Text variant="h3">{complete ? S.fitDoneTitle : S.fitStartTitle}</Text>
        <Text variant="body-s" color="text-secondary">{complete ? S.fitDoneText : S.fitStartText}</Text>
        <Button label={complete ? S.fitDoneCta : S.fitStartCta} onPress={() => router.push('/fit')} testID="programs-fit-cta" />
      </Card>
      <Text variant="overline" color="text-secondary">{S.catalog}</Text>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2], minHeight: Math.max(TOUCH_MIN, 52), paddingHorizontal: t.space[3], borderRadius: t.radius.md, borderWidth: 1.5, borderColor: t.color['border-strong'], backgroundColor: t.color.surface }}
      >
        <Icon name="search" size={20} color={t.color['text-secondary']} />
        <TextInput
          value={query}
          onChangeText={(v) => setQuery(v.slice(0, 80))}
          placeholder={S.search}
          placeholderTextColor={t.color['text-secondary']}
          accessibilityLabel={S.searchLabel}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          autoCorrect={false}
          style={[t.type('body'), { flex: 1, color: t.color.text, minHeight: TOUCH_MIN }]}
        />
      </View>

      <HorizontalRow testID="programs-filters-row">
        <Chip label={S.allDirections} selected={!direction} onPress={() => setDirection(undefined)} />
        {directions.state.status === 'ready'
          ? directions.state.data.map((d) => (
              <Chip key={d.id} label={d.title} selected={direction === d.id} onPress={() => setDirection(direction === d.id ? undefined : d.id)} />
            ))
          : null}
        <Chip label={S.studentsOnly} selected={studentsOnly} onPress={() => setStudentsOnly(!studentsOnly)} />
      </HorizontalRow>

      {programs.state.status !== 'ready' ? (
        <LoadState status={programs.state.status} offline={programs.state.status === 'error' && programs.state.offline} onRetry={programs.retry} />
      ) : programs.state.data.length === 0 ? (
        <View style={{ gap: t.space[3] }}>
          <Text color="text-secondary">{S.empty}</Text>
          <Button kind="secondary" label={S.reset} onPress={reset} />
        </View>
      ) : (
        <View style={{ gap: t.space[3] }}>
          {programs.state.data.map((p) => (
            <ProgramCard
              key={p.slug}
              program={p}
              direction={directions.state.status === 'ready' ? directions.state.data.find((d) => d.id === p.directionId) : undefined}
              verdict={complete ? evaluateProgram(p, complete).verdict : undefined}
              onPress={() => router.push({ pathname: '/program/[slug]', params: { slug: p.slug } })}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

export default withPublicShell(ProgramsScreen, pendingScreen('Подбор', 'Актуальный каталог программ и персональный подбор ещё не подключены.', true));
