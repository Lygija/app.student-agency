import { View } from 'react-native';
import type { Direction, Program } from '@/data/schemas';
import type { Reason, Verdict } from '@/domain/fit';
import { fmt, strings } from '@/strings';
import { useTheme } from '@/theme';
import { Badge, Card, Text } from './index';

const S = strings;

export function reasonText(r: Reason): string {
  switch (r.code) {
    case 'age_out':
    case 'age_partial':
      return fmt(S.reason[r.code], { min: r.min, max: r.max });
    case 'english_one_below':
    case 'english_below':
      return fmt(S.reason[r.code], { need: S.english[r.need], have: S.english[r.have] });
    default:
      return S.reason[r.code];
  }
}

const VERDICT_TONE: Record<Verdict, 'good' | 'maybe' | 'no'> = { good: 'good', maybe: 'maybe', no: 'no' };
const RECRUIT_TONE = { open: 'good', soon: 'info', waitlist: 'neutral', closed: 'neutral' } as const;

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return <Badge tone={VERDICT_TONE[verdict]} label={S.verdict[verdict]} />;
}

export function RecruitmentBadge({ status }: { status: Program['recruitment'] }) {
  return <Badge tone={RECRUIT_TONE[status]} label={S.recruitment[status]} />;
}

export function ProgramCard({
  program,
  direction,
  verdict,
  onPress,
}: {
  program: Program;
  direction?: Direction;
  verdict?: Verdict;
  onPress: () => void;
}) {
  const t = useTheme();
  const acc = t.accent(direction?.accent ?? 'blue');
  const facts = [`${program.flag} ${program.country}`, program.term, fmt(S.program.ageValue, { min: program.ageMin, max: program.ageMax })];
  return (
    <Card onPress={onPress} accessibilityLabel={`${program.title}. ${facts.join(', ')}. ${S.recruitment[program.recruitment]}`}>
      {direction ? (
        <View style={{ alignSelf: 'flex-start', backgroundColor: acc.soft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text variant="overline" style={{ color: acc.ink }}>
            {direction.title}
          </Text>
        </View>
      ) : null}
      <Text variant="h3">{program.title}</Text>
      <Text variant="body-s" color="text-secondary">
        {facts.join(' · ')}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <RecruitmentBadge status={program.recruitment} />
        {verdict ? <VerdictBadge verdict={verdict} /> : null}
      </View>
    </Card>
  );
}
