import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { View } from 'react-native';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Card, Text } from '@/ui';
import { InfoScreen } from '@/ui/info';

const S = strings.privacy;

/** Согласие и политика (152-ФЗ) — структура разделов; текст пишет юрист, до утверждения — заглушка. */
function PrivacyScreen() {
  const t = useTheme();
  return (
    <InfoScreen title={S.title}>
      <Text>{S.lead}</Text>
      <Text variant="body-s" color="warning" testID="privacy-legal">{S.legal}</Text>
      <View style={{ gap: t.space[2] }}>
        {S.sections.map((sec) => (
          <Card key={sec}>
            <Text variant="label" role="header">{sec}</Text>
            <Text variant="body-s" color="text-secondary">{strings.stub}</Text>
          </Card>
        ))}
      </View>
    </InfoScreen>
  );
}

export default withPublicShell(PrivacyScreen, pendingScreen('Согласие и политика', 'Документы будут предоставлены до подключения сбора персональных данных.'));
