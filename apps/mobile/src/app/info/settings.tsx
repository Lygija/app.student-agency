import { View } from 'react-native';
import { usePrefs, type ThemePreference } from '@/state/AppPrefs';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Option, Text } from '@/ui';
import { InfoScreen } from '@/ui/info';

const S = strings.settings;
const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: S.themeSystem },
  { value: 'light', label: S.themeLight },
  { value: 'dark', label: S.themeDark },
];

/** Настройки: тема. Выбор только в памяти приложения. */
export default function SettingsScreen() {
  const t = useTheme();
  const { theme, setTheme } = usePrefs();
  return (
    <InfoScreen title={S.title}>
      <View style={{ gap: t.space[2] }} accessibilityRole="radiogroup" accessibilityLabel={S.theme}>
        <Text variant="label">{S.theme}</Text>
        {OPTIONS.map((o) => (
          <Option key={o.value} label={o.label} selected={theme === o.value} onPress={() => setTheme(o.value)} />
        ))}
      </View>
      <Text variant="body-s" color="text-secondary">{S.note}</Text>
    </InfoScreen>
  );
}
