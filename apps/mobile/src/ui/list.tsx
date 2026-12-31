import { Pressable, View } from 'react-native';
import { TOUCH_MIN, useTheme } from '@/theme';
import { Icon, Text, type IconName } from './index';

/** Строка списка разделов: иконка, заголовок, подпись, шеврон. Вся строка — одна кнопка ≥ 44 pt. */
export function ListRow({ icon, title, subtitle, onPress, testID, fill = false }: { icon: IconName; title: string; subtitle?: string; onPress: () => void; testID?: string; fill?: boolean }) {
  const t = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space[3],
        minHeight: Math.max(TOUCH_MIN, 56),
        ...(fill ? {flexGrow:1} : {}),
        paddingHorizontal: t.space[4],
        paddingVertical: t.space[2],
        backgroundColor: pressed ? t.color['surface-sunken'] : t.color.surface,
      })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: t.color['primary-soft'] }}>
        <Icon name={icon} size={22} color={t.color.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="label">{title}</Text>
        {subtitle ? <Text variant="body-s" color="text-secondary">{subtitle}</Text> : null}
      </View>
      <Icon name="chev" size={20} color={t.color['text-secondary']} />
    </Pressable>
  );
}

/** Группа строк в карточке с разделителями. */
export function ListGroup({ children, fill = false }: { children: React.ReactNode; fill?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ borderRadius: t.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: t.color.border, backgroundColor: t.color.surface, gap: 1, ...(fill ? {flexGrow:1} : {}) }}>
      {children}
    </View>
  );
}
