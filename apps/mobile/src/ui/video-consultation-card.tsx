import { useRouter } from 'expo-router';
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '@/theme';
import { Badge, Button, Card, Text } from '@/ui';

/** Separate from Vita and from the application/CRM flow. Feature stays informational until booking authority is available. */
export function VideoConsultationCard() {
  const t = useTheme();
  const router = useRouter();
  return (
    <Card style={{ gap: t.space[3] }}>
      <View testID="home-video-consultation" style={{ flexDirection:'row', alignItems:'center', gap:t.space[3] }}>
        <Svg width={28} height={28} viewBox="0 0 24 24" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Rect x={2} y={5} width={14} height={14} rx={3} stroke={t.color.primary} strokeWidth={1.8} fill="none" />
          <Path d="M16 9l5-3v12l-5-3" stroke={t.color.primary} strokeWidth={1.8} strokeLinejoin="round" fill="none" />
        </Svg>
        <View style={{ flex:1, gap:t.space[1] }}>
          <Text variant="label">Видеоконсультация</Text>
          <Text variant="body-s" color="text-secondary">Обсудите программы с менеджером Student Agency по видеосвязи.</Text>
        </View>
      </View>
      <Badge tone="neutral" label="По предварительной записи" />
      <Button kind="secondary" label="Запись на видеоконсультацию" testID="home-video-consultation-open" onPress={() => router.push('/info/video-consultation')} accessibilityHint="Открывает информацию о записи и подтверждении времени" />
    </Card>
  );
}
