import { View } from 'react-native';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Icon, Text } from './index';

/** Плашка «Демо» для анкеты: ничего не отправляется и не сохраняется, личные данные не вводить. */
export function DemoNotice() {
  const t = useTheme();
  return (
    <View testID="questionnaire-demo" accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, padding: t.space[3], borderRadius: t.radius.md, backgroundColor: t.color['warning-soft'] }}>
      <Icon name="alert" size={20} color={t.color.warning} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text variant="label">{strings.questionnaire.demo}</Text>
        <Text variant="body-s">{strings.questionnaire.noPersonal}</Text>
      </View>
    </View>
  );
}
