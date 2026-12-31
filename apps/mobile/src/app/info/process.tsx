import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { View } from 'react-native';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Card, Icon, Text } from '@/ui';
import { InfoScreen, StubNote } from '@/ui/info';

const S = strings.process;

/** Оформление: общие этапы и документы. Тексты — заглушка до утверждения командой. */
function ProcessScreen() {
  const t = useTheme();
  return (
    <InfoScreen title={S.title}>
      <StubNote />
      <Card>
        <Text variant="overline" color="text-secondary">{S.stepsTitle}</Text>
        {S.steps.map((step, i) => (
          <View key={step} style={{ flexDirection: 'row', gap: t.space[3], alignItems: 'center', minHeight: 36 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: t.color['primary-soft'] }}>
              <Text variant="label" color="primary">{String(i + 1)}</Text>
            </View>
            <Text style={{ flex: 1 }}>{step}</Text>
          </View>
        ))}
      </Card>
      <Card>
        <Text variant="overline" color="text-secondary">{S.docsTitle}</Text>
        <Text variant="body-s" color="text-secondary">{S.docsNote}</Text>
        {S.docs.map((d) => (
          <View key={d} style={{ flexDirection: 'row', gap: t.space[2], alignItems: 'center' }}>
            <Icon name="doc" size={18} color={t.color['text-secondary']} />
            <Text style={{ flex: 1 }}>{d}</Text>
          </View>
        ))}
      </Card>
    </InfoScreen>
  );
}

export default withPublicShell(ProcessScreen, pendingScreen('Оформление', 'Проверенные этапы и документы будут доступны после подключения каталога.'));
