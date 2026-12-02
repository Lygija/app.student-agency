import { useRouter } from 'expo-router';
import { strings } from '@/strings';
import { Button, Screen, Text } from '@/ui';

export default function NotFound() {
  const router = useRouter();
  return (
    <Screen>
      <Text variant="h1" role="header">{strings.notFound.title}</Text>
      <Button label={strings.notFound.cta} onPress={() => router.replace('/')} />
    </Screen>
  );
}
