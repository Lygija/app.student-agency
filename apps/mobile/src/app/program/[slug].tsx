import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { evaluateProgram, programAction } from '@/domain/fit';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { fmt, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Button, Icon, LoadState, Screen, Text } from '@/ui';
import { RecruitmentBadge, VerdictBadge, reasonText } from '@/ui/program';

const S = strings.program;

function ProgramScreen() {
  const t = useTheme();
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { complete } = useFitAnswers();
  // «Сообщить, когда откроется» в демо ничего не создаёт и не отправляет — только показывает пометку.
  const [notified, setNotified] = useState(false);
  // getProgram сам отклоняет некорректный slug (возвращает null).
  const { state, retry } = useLoad(async (repo) => {
    const program = await repo.getProgram(String(slug ?? ''));
    const directions = program ? await repo.listDirections() : [];
    return { program, direction: directions.find((d) => d.id === program?.directionId) };
  }, [slug]);

  const back = <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/programs'))} />;

  if (state.status !== 'ready') return <Screen>{back}<LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} /></Screen>;
  const { program: p, direction } = state.data;
  if (!p) return <Screen>{back}<Text variant="h2" role="header">{S.notFound}</Text></Screen>;

  const fit = complete ? evaluateProgram(p, complete) : null;
  const action = programAction(fit ? fit.verdict : null, p.recruitment);
  const acc = t.accent(direction?.accent ?? 'blue');
  const facts: [string, string][] = [
    [S.facts.country, `${p.flag} ${p.country}`],
    [S.facts.term, p.term],
    [S.facts.age, fmt(S.ageValue, { min: p.ageMin, max: p.ageMax })],
    [S.facts.english, strings.english[p.englishMin] + '+'],
  ];

  return (
    <Screen
      footer={
        action === 'apply' ? (
          <>
            <Button label={strings.apply.submit} onPress={() => router.push({ pathname: '/apply/[slug]', params: { slug: p.slug } })} testID="program-apply" />
            <Button kind="ghost" label={S.ctaContact} onPress={() => router.push('/contact')} />
          </>
        ) : action === 'notify' ? (
          <>
            {notified ? (
              <View accessibilityRole="alert" testID="program-notify-done" style={{ padding: t.space[3], borderRadius: t.radius.md, backgroundColor: t.color['primary-soft'] }}>
                <Text variant="body-s">{S.notifySoonDone}</Text>
              </View>
            ) : (
              <Button label={S.notifySoon} icon="bell" onPress={() => setNotified(true)} testID="program-notify" />
            )}
            <Button kind="ghost" label={S.ctaContact} onPress={() => router.push('/contact')} />
          </>
        ) : action === 'contact' ? (
          <Button label={S.ctaContact} icon="headset" onPress={() => router.push('/contact')} />
        ) : (
          <>
            <Button label={S.ctaFit} onPress={() => router.push('/fit')} testID="program-fit-cta" />
            <Button kind="ghost" label={S.ctaContact} onPress={() => router.push('/contact')} />
          </>
        )
      }
    >
      {back}
      <View style={{ gap: t.space[3] }}>
        {direction ? (
          <View style={{ alignSelf: 'flex-start', backgroundColor: acc.soft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text variant="overline" style={{ color: acc.ink }}>{direction.title}</Text>
          </View>
        ) : null}
        <Text variant="h1" role="header">{p.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <RecruitmentBadge status={p.recruitment} />
          {fit ? <VerdictBadge verdict={fit.verdict} /> : null}
        </View>
        {fit ? <Text variant="caption" color="text-secondary">{S.fitNote}</Text> : null}
        <Text>{p.summary}</Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>
        {facts.map(([k, v]) => (
          <View key={k} style={{ flexGrow: 1, flexBasis: '45%', backgroundColor: t.color['surface-sunken'], borderRadius: t.radius.md, padding: t.space[3] }}>
            <Text variant="caption" color="text-secondary">{k}</Text>
            <Text variant="label">{v}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: t.space[2] }}>
        <Text variant="h2" role="header">{S.who}</Text>
        <Text variant="body-s">{S.student[p.student]}</Text>
        {fit && fit.reasons.length > 0
          ? fit.reasons.map((r) => (
              <View key={r.code} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                <Icon name="alert" size={18} color={t.color[fit.verdict === 'no' ? 'danger' : 'warning']} />
                <Text variant="body-s" style={{ flex: 1 }}>{reasonText(r)}</Text>
              </View>
            ))
          : null}
      </View>

      <View style={{ gap: t.space[2] }}>
        <Text variant="h2" role="header">{S.how}</Text>
        {p.steps.map((s, i) => (
          <Text key={s} variant="body-s">{`${i + 1}. ${s}`}</Text>
        ))}
        <Text variant="body-s" color="text-secondary">{S.price}</Text>
      </View>
    </Screen>
  );
}

export default withPublicShell(ProgramScreen, pendingScreen('Программа', 'Актуальные программы появятся после подключения каталога.'));
