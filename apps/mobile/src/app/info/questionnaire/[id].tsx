import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { EnglishLevel, Period } from '@/data/schemas';
import { usePrefs } from '@/state/AppPrefs';
import { QuestionnaireId, type QuestionnaireFields, type RequiredField } from '@/state/questionnaire';
import { fmt, strings } from '@/strings';
import { useTheme } from '@/theme';
import { BackButton, Badge, Button, Chip, Field, Screen, Text } from '@/ui';
import { DemoNotice } from '@/ui/demo';

const S = strings.questionnaire;
/** Как назвать незаполненное поле в сообщении «Заполните: …». */
const MISSING_LABEL: Record<RequiredField, string> = {
  directionId: S.direction.toLowerCase(),
  period: S.period.toLowerCase(),
  english: S.english.toLowerCase(),
  student: S.studentShort,
};

/** Анкета (демо): черновик → «Отправить (демо)». Данные только в памяти приложения, никуда не уходят. */
function QuestionnaireScreen() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { questionnaires, updateQuestionnaire, sendQuestionnaire, removeQuestionnaire } = usePrefs();
  const q = QuestionnaireId.safeParse(id).success ? questionnaires.find((x) => x.id === id) : undefined;
  const directions = useLoad((repo) => repo.listDirections(), []);
  const [form, setForm] = useState<QuestionnaireFields>(() => ({
    directionId: q?.directionId,
    period: q?.period,
    english: q?.english,
    student: q?.student,
    comment: q?.comment ?? '',
  }));
  const [note, setNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const back = <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/info/questionnaire'))} />;

  if (!q)
    return (
      <Screen>
        {back}
        <Text variant="h1" role="header">{S.notFound}</Text>
      </Screen>
    );

  const sent = q.status === 'sent';
  const set = (patch: Partial<QuestionnaireFields>) => {
    setForm((f) => ({ ...f, ...patch }));
    setNote(null);
  };
  const save = () => {
    if (updateQuestionnaire(q.id, form)) setNote({ kind: 'ok', text: S.saved });
  };
  const send = () => {
    const r = sendQuestionnaire(q.id, form);
    if (r === true) setNote({ kind: 'ok', text: S.sent });
    else if (Array.isArray(r)) setNote({ kind: 'error', text: fmt(S.missing, { fields: r.map((k) => MISSING_LABEL[k]).join(', ') }) });
  };
  const remove = () => {
    removeQuestionnaire(q.id);
    router.replace('/info/questionnaire');
  };

  return (
    <Screen>
      {back}
      <View style={{ gap: 6 }}>
        <Text variant="h1" role="header">{fmt(S.editTitle, { n: q.n })}</Text>
        <Badge tone={sent ? 'good' : 'neutral'} label={S.status[q.status]} />
      </View>
      <DemoNotice />

      <Group label={S.direction}>
        {directions.state.status === 'ready'
          ? directions.state.data.map((d) => (
              <Chip key={d.id} label={d.title} selected={form.directionId === d.id} onPress={() => !sent && set({ directionId: d.id })} />
            ))
          : null}
      </Group>
      <Group label={S.period}>
        {Period.options.map((p) => (
          <Chip key={p} label={S.periods[p]} selected={form.period === p} onPress={() => !sent && set({ period: p })} />
        ))}
      </Group>
      <Group label={S.english}>
        {EnglishLevel.options.map((e) => (
          <Chip key={e} label={strings.english[e]} selected={form.english === e} onPress={() => !sent && set({ english: e })} />
        ))}
      </Group>
      <Group label={S.student}>
        <Chip label={S.yes} selected={form.student === true} onPress={() => !sent && set({ student: true })} />
        <Chip label={S.no} selected={form.student === false} onPress={() => !sent && set({ student: false })} />
      </Group>
      {sent ? (
        form.comment ? <Text color="text-secondary">{form.comment}</Text> : null
      ) : (
        <Field
          label={S.comment}
          value={form.comment}
          onChangeText={(v) => set({ comment: v.slice(0, 500) })}
          placeholder={S.commentPlaceholder}
          maxLength={500}
          multiline
          testID="questionnaire-comment"
        />
      )}

      {note ? (
        <View accessibilityRole="alert" testID={note.kind === 'ok' ? 'questionnaire-ok' : 'questionnaire-error'} style={{ padding: t.space[3], borderRadius: t.radius.md, backgroundColor: note.kind === 'ok' ? t.color['success-soft'] : t.color['danger-soft'] }}>
          <Text variant="body-s">{note.text}</Text>
        </View>
      ) : null}

      {sent ? null : (
        <View style={{ gap: t.space[2] }}>
          <Button label={S.send} icon="send" onPress={send} testID="questionnaire-send" />
          <Button kind="secondary" label={S.save} onPress={save} testID="questionnaire-save" />
        </View>
      )}
      <Button kind="ghost" label={S.remove} onPress={remove} testID="questionnaire-remove" />
    </Screen>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space[2] }} accessibilityLabel={label}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space[2] }}>{children}</View>
    </View>
  );
}

export default withPublicShell(QuestionnaireScreen, pendingScreen('Анкета', 'Заполнение и отправка анкеты пока недоступны.'));
