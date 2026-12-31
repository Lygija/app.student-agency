import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import type { FitAnswers, FitQuestion } from '@/data/schemas';
import { evaluateAll, resultNotice, type ProgramFit } from '@/domain/fit';
import { useFitAnswers } from '@/state/FitAnswersContext';
import { fmt, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Button, Card, LoadState, Option, Screen, Text } from '@/ui';
import { VerdictBadge, reasonText } from '@/ui/program';

const S = strings.fit;

/** Гостевой подбор «за 2 минуты»: один вопрос на экран, без регистрации и без отправки данных. */
function FitScreen() {
  const router = useRouter();
  const fit = useFitAnswers();
  const { state, retry } = useLoad(async (repo) => {
    const [questions, programs] = await Promise.all([repo.getFitQuestions(), repo.listPrograms()]);
    return { questions, programs };
  }, []);
  const [step, setStep] = useState(fit.complete ? -1 : 0);

  const back = (
    <BackButton onPress={() => (step > 0 ? setStep(step - 1) : router.back())} />
  );
  if (state.status !== 'ready') return <Screen>{back}<LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} /></Screen>;
  const { questions, programs } = state.data;

  if (step === -1 && fit.complete) {
    return (
      <Result
        result={evaluateAll(programs, fit.complete)}
        onOpen={(slug) => router.push({ pathname: '/program/[slug]', params: { slug } })}
        onRestart={() => {
          fit.reset();
          setStep(0);
        }}
        onPrograms={() => router.replace('/programs')}
      />
    );
  }

  const q = questions[Math.max(0, step)] as FitQuestion;
  const selected = fit.answers[q.key as keyof FitAnswers];
  const last = step >= questions.length - 1;
  return (
    <Screen
      footer={
        <>
          <Button
            label={last ? S.show : S.next}
            testID="fit-next"
            onPress={() => {
              if (!selected) return;
              setStep(last ? -1 : step + 1);
            }}
          />
          <Text variant="caption" color="text-secondary" style={{ textAlign: 'center' }}>{S.privacy}</Text>
        </>
      }
    >
      {back}
      <Text variant="overline" color="text-secondary">{S.title}</Text>
      <Progress n={step + 1} total={questions.length} />
      <View style={{ gap: 6 }}>
        <Text variant="h1" role="header">{q.title}</Text>
        <Text variant="body-s" color="text-secondary">{q.hint}</Text>
      </View>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {q.options.map((o) => (
          <Option key={o.value} label={o.label} selected={selected === o.value} onPress={() => fit.setAnswer(q.key, o.value)} />
        ))}
      </View>
    </Screen>
  );
}

function Progress({ n, total }: { n: number; total: number }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="caption" color="text-secondary">{fmt(S.progress, { n, total })}</Text>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: total, now: n }}
        style={{ height: 6, borderRadius: 3, backgroundColor: t.color['surface-sunken'], overflow: 'hidden' }}
      >
        <View style={{ width: `${(n / total) * 100}%`, height: '100%', backgroundColor: t.color.primary }} />
      </View>
    </View>
  );
}

function Result({
  result,
  onOpen,
  onRestart,
  onPrograms,
}: {
  result: ReturnType<typeof evaluateAll>;
  onOpen: (slug: string) => void;
  onRestart: () => void;
  onPrograms: () => void;
}) {
  const t = useTheme();
  // Пояснение при пустом «Подходит»: мягче, если ниже есть «Возможно» или «Скоро откроются».
  const notice = resultNotice(result);
  // «Скоро откроются» — ниже «Подходит» и «Возможно»; пустые группы не показываются.
  // Сообщение «подходящих нет» и счётчик «Подходит» — только по result.good (программы «Скоро» туда не входят).
  const groups: [key: keyof typeof result, title: string, items: ProgramFit[]][] = [
    ['good', S.groupGood, result.good],
    ['maybe', S.groupMaybe, result.maybe],
    ['soon', S.groupSoon, result.soon],
    ['no', S.groupNo, result.no],
  ];
  return (
    <Screen footer={<><Button label={S.toPrograms} onPress={onPrograms} /><Button kind="ghost" label={S.restart} onPress={onRestart} /></>}>
      <Text variant="h1" role="header">{S.resultTitle}</Text>
      <Text variant="body-s" color="text-secondary" testID="fit-disclaimer">{S.disclaimer}</Text>
      {notice ? <Text color="text-secondary" testID="fit-result-notice">{notice === 'noneWithOptions' ? S.resultNoneWithOptions : S.resultNone}</Text> : null}
      {groups.map(([key, title, items]) =>
        items.length === 0 ? null : (
          <View key={key} style={{ gap: t.space[3] }} testID={`fit-group-${key}`}>
            <Text variant="overline" color="text-secondary">{`${title} · ${items.length}`}</Text>
            {items.map(({ program, verdict, reasons }) => (
              <Card
                key={program.slug}
                onPress={() => onOpen(program.slug)}
                accessibilityLabel={`${program.title}. ${strings.verdict[verdict]}${key === 'soon' ? `. ${S.soonNote}` : ''}`}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                  <Text variant="label" style={{ flex: 1 }}>{program.title}</Text>
                  <VerdictBadge verdict={verdict} />
                </View>
                {key === 'soon' ? <Text variant="body-s" color="text-secondary" testID="fit-soon-note">{S.soonNote}</Text> : null}
                {reasons.map((r) => (
                  <Text key={r.code} variant="body-s" color={verdict === 'no' ? 'danger' : 'warning'}>{reasonText(r)}</Text>
                ))}
              </Card>
            ))}
          </View>
        ),
      )}
    </Screen>
  );
}

export default withPublicShell(FitScreen, pendingScreen('Подбор программы', 'Персональный подбор пока недоступен.'));
