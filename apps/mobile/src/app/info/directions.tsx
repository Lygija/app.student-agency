import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { useLoad } from '@/data/RepositoryProvider';
import { strings } from '@/strings';
import { useTheme } from '@/theme';
import { Card, LoadState, Text } from '@/ui';
import { InfoScreen } from '@/ui/info';

const S = strings.directions;

/** Программы и направления: описания из источника данных (сейчас — вымышленные мок-данные). */
function DirectionsScreen() {
  const t = useTheme();
  const router = useRouter();
  const { state, retry } = useLoad(async (repo) => {
    const [directions, programs] = await Promise.all([repo.listDirections(), repo.listPrograms()]);
    return { directions, programs };
  }, []);
  return (
    <InfoScreen title={S.title}>
      <Text variant="body-s" color="text-secondary">{S.note}</Text>
      {state.status !== 'ready' ? (
        <LoadState status={state.status} offline={state.status === 'error' && state.offline} onRetry={retry} />
      ) : (
        state.data.directions.map((d) => {
          const list = state.data.programs.filter((p) => p.directionId === d.id);
          return (
            <View key={d.id} style={{ gap: t.space[2] }} testID={`direction-${d.id}`}>
              <Text variant="h3" role="header">{d.title}</Text>
              {list.map((p) => (
                <Card key={p.slug} onPress={() => router.push({ pathname: '/program/[slug]', params: { slug: p.slug } })} accessibilityLabel={p.title}>
                  <Text variant="label">{p.title}</Text>
                  <Text variant="body-s" color="text-secondary">{`${p.flag} ${p.country} · ${p.term}`}</Text>
                  <Text variant="body-s">{p.summary}</Text>
                </Card>
              ))}
            </View>
          );
        })
      )}
    </InfoScreen>
  );
}

export default withPublicShell(DirectionsScreen, pendingScreen('Программы и направления', 'Актуальный каталог ещё подключается.'));
