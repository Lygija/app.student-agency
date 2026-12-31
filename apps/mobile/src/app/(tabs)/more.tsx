import { withPublicShell, PublicMore } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { MORE_SECTIONS } from '@/navigation/more';
import { strings } from '@/strings';
import { Screen, Text } from '@/ui';
import { ListGroup, ListRow } from '@/ui/list';

const S = strings.more;

/** «Ещё»: список разделов. Состав — src/navigation/more.ts. */
function MoreScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Text variant="h1" role="header">{S.title}</Text>
      <ListGroup>
        {MORE_SECTIONS.map((s) => (
          <ListRow key={s.id} testID={`more-${s.id}`} icon={s.icon} title={S[s.id].title} subtitle={S[s.id].text} onPress={() => router.push(s.href)} />
        ))}
      </ListGroup>
      <Text variant="caption" color="text-secondary">{strings.common.mockNotice}</Text>
    </Screen>
  );
}

export default withPublicShell(MoreScreen, PublicMore);
