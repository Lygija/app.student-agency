import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  type ColorValue,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { MAX_FONT_SCALE, TOUCH_MIN, useTheme } from '@/theme';
import type { ColorRole, TypeStyle } from '@/theme/tokens.generated';
import { strings } from '@/strings';
import { useOnline } from '@/state/connectivity';

/* ---------- Текст ---------- */
export function Text({
  variant = 'body',
  color = 'text',
  style,
  children,
  role,
  numberOfLines,
  testID,
}: {
  variant?: TypeStyle;
  color?: ColorRole;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  role?: 'header';
  numberOfLines?: number;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <RNText
      accessibilityRole={role}
      testID={testID}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      numberOfLines={numberOfLines}
      style={[t.type(variant), { color: t.color[color] }, style]}
    >
      {children}
    </RNText>
  );
}

/* ---------- Кнопка: зона касания ≥ 44 pt ---------- */
export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  accessibilityHint,
  testID,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  accessibilityHint?: string;
  testID?: string;
}) {
  const t = useTheme();
  const fg = kind === 'primary' ? t.color['on-primary'] : t.color.primary;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: kind === 'ghost' ? TOUCH_MIN : Math.max(TOUCH_MIN, 52),
          borderRadius: t.radius.md,
          backgroundColor:
            kind === 'primary' ? (pressed ? t.color['primary-pressed'] : t.color.primary) : 'transparent',
          borderWidth: kind === 'secondary' ? 1.5 : 0,
          borderColor: t.color['border-strong'],
          opacity: pressed && kind !== 'primary' ? 0.7 : 1,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} style={[t.type('label'), { color: fg, textAlign: 'center' }]}>
        {label}
      </RNText>
    </Pressable>
  );
}

/* ---------- Назад: прижата к левому краю, зона касания ≥ 44 pt ---------- */
export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <View style={{ alignSelf: 'flex-start', marginLeft: -12 }}>
      <Button kind="ghost" icon="back" label={strings.common.back} onPress={onPress} />
    </View>
  );
}

/* ---------- Карточка ---------- */
export function Card({ children, style, onPress, accessibilityLabel }: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const base: ViewStyle = {
    backgroundColor: t.color.surface,
    borderRadius: t.radius.lg,
    padding: t.space[4],
    gap: t.space[2],
    borderWidth: t.name === 'dark' ? 1 : 0,
    borderColor: t.color.border,
    ...(t.name === 'light' ? { ...styles.shadow, shadowColor: t.color.text } : null),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, { minHeight: TOUCH_MIN, opacity: pressed ? 0.8 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

/* ---------- Бейдж статуса ---------- */
const BADGE: Record<'good' | 'maybe' | 'no' | 'info' | 'neutral', [ColorRole, ColorRole]> = {
  good: ['success-soft', 'success'],
  maybe: ['warning-soft', 'warning'],
  no: ['danger-soft', 'danger'],
  info: ['primary-soft', 'primary'],
  neutral: ['surface-sunken', 'text-secondary'],
};
export function Badge({ tone, label }: { tone: keyof typeof BADGE; label: string }) {
  const t = useTheme();
  const [bg, fg] = BADGE[tone];
  return (
    <View style={[styles.badge, { backgroundColor: t.color[bg], borderRadius: t.radius.sm }]}>
      <View style={[styles.dot, { backgroundColor: t.color[fg] }]} />
      <Text variant="caption" color={fg}>
        {label}
      </Text>
    </View>
  );
}

/* ---------- Чип-фильтр ---------- */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={(TOUCH_MIN - 36) / 2}
      style={[
        styles.chip,
        {
          borderRadius: t.radius.sm,
          backgroundColor: selected ? t.color['primary-soft'] : t.color.surface,
          borderColor: selected ? t.color.primary : t.color['border-strong'],
          borderWidth: selected ? 1.5 : 1,
        },
      ]}
    >
      {selected ? <Icon name="check" size={16} color={t.color.primary} /> : null}
      <Text variant="label" color={selected ? 'primary' : 'text'}>
        {label}
      </Text>
    </Pressable>
  );
}

/* ---------- Вариант ответа (радио) ---------- */
export function Option({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[
        styles.option,
        {
          minHeight: Math.max(TOUCH_MIN, 56),
          borderRadius: t.radius.md,
          backgroundColor: selected ? t.color['primary-soft'] : t.color.surface,
          borderColor: selected ? t.color.primary : t.color['border-strong'],
          borderWidth: selected ? 2 : 1.5,
        },
      ]}
    >
      <View
        style={[
          styles.radio,
          { borderColor: selected ? t.color.primary : t.color['border-strong'], borderWidth: selected ? 7 : 2 },
        ]}
      />
      <Text style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Экран: безопасные зоны, прокрутка, отступы ---------- */
export function Screen({ children, footer, scroll = true, fill = false }: { children: ReactNode; footer?: ReactNode; scroll?: boolean; fill?: boolean }) {
  const t = useTheme();
  // Без прокрутки содержимое занимает всю высоту (например, чат: список сообщений растягивается, поле ввода внизу).
  const content = <View style={{ padding: t.space[4], gap: t.space[6], ...(scroll ? (fill ? {flexGrow:1} : null) : { flex: 1 }) }}>{children}</View>;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <OfflineBanner />
      {scroll ? <ScrollView contentContainerStyle={fill ? {flexGrow:1} : {paddingBottom:t.space[6]}}>{content}</ScrollView> : content}
      {footer ? (
        <View style={{ padding: t.space[4], gap: t.space[2], backgroundColor: t.color.surface, borderTopWidth: 1, borderTopColor: t.color.border }}>
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

/** Ряд внутри Screen: прокрутка до краёв безопасной зоны, первый и последний элементы сохраняют поля экрана. */
export function HorizontalRow({ children, testID }: { children: ReactNode; testID?: string }) {
  const t = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
      style={{ marginHorizontal: -t.space[4], flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: t.space[4], gap: t.space[2] }}
    >
      {children}
    </ScrollView>
  );
}

/* ---------- Загрузка и ошибка ---------- */
export function LoadState({ status, onRetry, offline = false }: { status: 'loading' | 'error'; onRetry: () => void; offline?: boolean }) {
  const t = useTheme();
  if (status === 'loading')
    return (
      <View accessibilityLabel={strings.common.loading} style={{ padding: t.space[8], alignItems: 'center' }}>
        <ActivityIndicator color={t.color.primary} />
      </View>
    );
  return (
    <View accessibilityRole="alert" style={{ gap: t.space[3], padding: t.space[4], backgroundColor: t.color['warning-soft'], borderRadius: t.radius.md }}>
      <Text>{offline ? strings.offline.noCache : strings.common.error}</Text>
      <Button kind="secondary" label={strings.common.retry} onPress={onRetry} />
    </View>
  );
}

/* ---------- Баннер «нет связи»: сверху каждого экрана, только когда связи нет ---------- */
export function OfflineBanner() {
  const t = useTheme();
  const online = useOnline();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID="offline-banner"
      style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: t.space[3], paddingHorizontal: t.space[4], backgroundColor: t.color['warning-soft'] }}
    >
      <Icon name="alert" size={20} color={t.color.warning} />
      <Text variant="body-s" style={{ flex: 1 }}>{strings.offline.banner}</Text>
    </View>
  );
}

/* ---------- Поле ввода: подпись над полем, ошибка под ним, граница border-strong ---------- */
export function Field({
  label,
  value,
  onChangeText,
  error,
  keyboardType,
  autoComplete,
  maxLength,
  multiline,
  testID,
  placeholder,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string | null;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: 'email' | 'tel' | 'one-time-code' | 'off';
  maxLength?: number;
  multiline?: boolean;
  testID?: string;
  placeholder?: string;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label">{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={t.color['text-secondary']}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={maxLength}
        multiline={multiline}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        style={[
          t.type('body'),
          {
            color: t.color.text,
            backgroundColor: t.color.surface,
            borderWidth: error ? 2 : 1.5,
            borderColor: error ? t.color.danger : t.color['border-strong'],
            borderRadius: t.radius.md,
            paddingHorizontal: 14,
            paddingVertical: 12,
            minHeight: multiline ? 96 : Math.max(TOUCH_MIN, 52),
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
      />
      {error ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityRole="alert">
          <Icon name="alert" size={16} color={t.color.danger} />
          <Text variant="body-s" color="danger">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* ---------- Флажок согласия ---------- */
export function Checkbox({ label, checked, onPress, testID }: { label: string; checked: boolean; onPress: () => void; testID?: string }) {
  const t = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: TOUCH_MIN }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: checked ? t.color.primary : t.color.surface,
          borderWidth: checked ? 0 : 2,
          borderColor: t.color['border-strong'],
        }}
      >
        {checked ? <Icon name="check" size={16} color={t.color['on-primary']} /> : null}
      </View>
      <Text variant="body-s" style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

/* ---------- Иконки (собственные контуры 24×24) ---------- */
const ICONS = {
  home: ['M3 10.5 12 3l9 7.5', 'M5 9.5V20h5v-6h4v6h5V9.5'],
  compass: ['m15.5 8.5-2 5-5 2 2-5z'],
  chat: ['M4 5h16v11H9l-5 4z'],
  user: ['M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  back: ['M15 5 8 12l7 7'],
  chev: ['m9 5 7 7-7 7'],
  mail: ['M3 5h18v14H3z', 'm3 7 9 6 9-6'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1'],
  send: ['M4 12 20 4l-6 16-3-7z'],
  alert: ['M12 3 2 20h20z', 'M12 10v4M12 17h.01'],
  headset: ['M4 14v-2a8 8 0 0 1 16 0v2', 'M3 14h4v6H3zM17 14h4v6h-4z'],
  globe: ['M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18'],
  search: ['m20 20-4-4'],
  bell: ['M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z', 'M10 21h4'],
  menu: ['M4 7h16M4 12h16M4 17h16'],
  help: ['M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6', 'M12 17h.01'],
  doc: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M9 12h6M9 16h6'],
  list: ['M9 6h11M9 12h11M9 18h11', 'M4 6h.01M4 12h.01M4 18h.01'],
  info: ['M12 11v6', 'M12 7.5h.01'],
  shield: ['M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z', 'm9 12 2 2 4-4'],
  settings: ['M4 7h10M18 7h2M4 17h4M12 17h8', 'M14 5v4M8 15v4'],
} as const;
const CIRCLES: Partial<Record<keyof typeof ICONS, [number, number, number]>> = {
  compass: [12, 12, 9],
  user: [12, 8, 4],
  globe: [12, 12, 9],
  search: [11, 11, 7],
  help: [12, 12, 9],
  info: [12, 12, 9],
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: ColorValue }) {
  const c = CIRCLES[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no">
      {c ? <Circle cx={c[0]} cy={c[1]} r={c[2]} /> : null}
      {ICONS[name].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 10 },
  shadow: { shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  radio: { width: 22, height: 22, borderRadius: 11 },
});
