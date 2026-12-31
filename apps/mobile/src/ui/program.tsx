import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import type { Direction, Program } from '@/data/schemas';
import type { Reason, Verdict } from '@/domain/fit';
import { fmt, strings } from '@/strings';
import { TOUCH_MIN, useTheme } from '@/theme';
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

/** Фигура логотипа (голова + плечи) — декоративная, для экранных читалок скрыта. */
export function DirectionFigure({ color, size = 34 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={16} cy={7} r={5} fill={color} />
      <Path d="M6 30c0-9 4-15 10-15s10 6 10 15z" fill={color} />
    </Svg>
  );
}

/**
 * Плитка направления — направление «A. Ясный» (design-system/visual-directions.md):
 * мягкая заливка цвета направления, фигура логотипа, подпись цветом «ink». 100×104, зона касания ≥ 44 pt.
 * Ширина 100 (в макете 104): на 360 px при 104 три плитки занимают ровно всю строку и края четвёртой
 * не видно — непонятно, что ряд прокручивается. При 100 и отступе 10 место под подпись то же (80), край виден.
 */
export function DirectionTile({ direction, onPress }: { direction: Direction; onPress: () => void }) {
  const t = useTheme();
  const acc = t.accent(direction.accent);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction.title}
      testID={`direction-tile-${direction.id}`}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 100,
        minHeight: Math.max(104, TOUCH_MIN),
        padding: 10,
        gap: 8,
        borderRadius: t.radius.lg,
        backgroundColor: acc.soft,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <DirectionFigure color={acc.solid} />
      <Text variant="label" style={{ color: acc.ink, fontSize: !direction.title.includes(' ') && direction.title.length > 10 ? 13 : 14, lineHeight: 18 }}>
        {direction.title}
      </Text>
    </Pressable>
  );
}

export function ProgramCard({
  program,
  direction,
  verdict,
  variant = 'compact',
  onPress,
}: {
  program: Program;
  direction?: Direction;
  verdict?: Verdict;
  variant?: 'compact' | 'featured';
  onPress: () => void;
}) {
  const t = useTheme();
  const acc = t.accent(direction?.accent ?? 'blue');
  const facts = [`${program.flag} ${program.country}`, program.term, fmt(S.program.ageValue, { min: program.ageMin, max: program.ageMax })];
  return (
    <Card onPress={onPress} accessibilityLabel={`${program.title}. ${facts.join(', ')}. ${S.recruitment[program.recruitment]}`} style={variant === 'featured' ? { flex: 1, padding: t.space[3] } : undefined}>
      {variant === 'featured' ? (
        <View testID={`program-cover-${program.slug}`} style={{ aspectRatio: 16 / 9, backgroundColor: acc.soft, borderRadius: t.radius.md, overflow: 'hidden', padding: t.space[2], alignItems: 'flex-start' }}>
          {/* Обложка из макета A: фирменная фигура, без внешних изображений и новых данных. */}
          <Svg width="100%" height="100%" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" accessible={false} pointerEvents="none">
            <Circle cx={250} cy={40} r={70} fill={acc.solid} opacity={0.22} />
            <Circle cx={60} cy={170} r={80} fill={acc.solid} opacity={0.16} />
            <G transform="translate(150 50) scale(3.2)">
              <Circle cx={16} cy={7} r={5} fill={acc.solid} />
              <Path d="M6 30c0-9 4-15 10-15s10 6 10 15z" fill={acc.solid} />
            </G>
          </Svg>
          {direction ? (
            <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.sm, paddingHorizontal: t.space[2], paddingVertical: t.space[1], maxWidth: '100%' }}>
              <Text variant="overline" style={{ color: acc.ink }}>{direction.title}</Text>
            </View>
          ) : null}
        </View>
      ) : direction ? (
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
