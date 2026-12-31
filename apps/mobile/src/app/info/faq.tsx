import { withPublicShell, pendingScreen } from '@/ui/public-shell';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { FAQ, FAQ_CATEGORIES, searchFaq, type FaqCategory } from '@/content/faq';
import { strings } from '@/strings';
import { MAX_FONT_SCALE, TOUCH_MIN, useTheme } from '@/theme';
import { BackButton, Button, Chip, Icon, Screen, Text } from '@/ui';

const S = strings.faq;

/** FAQ: поиск и категории. Ответы — заглушки (src/content/faq.ts). */
function FaqScreen() {
  const t = useTheme();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<FaqCategory | undefined>();
  const [open, setOpen] = useState<string | null>(null);
  const items = useMemo(() => searchFaq(FAQ, query, category), [query, category]);

  return (
    <Screen>
      <BackButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/more'))} />
      <Text variant="h1" role="header">{S.title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2], minHeight: Math.max(TOUCH_MIN, 52), paddingHorizontal: t.space[3], borderRadius: t.radius.md, borderWidth: 1.5, borderColor: t.color['border-strong'], backgroundColor: t.color.surface }}>
        <Icon name="search" size={20} color={t.color['text-secondary']} />
        <TextInput
          testID="faq-search"
          value={query}
          onChangeText={(v) => setQuery(v.slice(0, 80))}
          placeholder={S.search}
          placeholderTextColor={t.color['text-secondary']}
          accessibilityLabel={S.search}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          autoCorrect={false}
          style={[t.type('body'), { flex: 1, color: t.color.text, minHeight: TOUCH_MIN }]}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space[2] }}>
        <Chip label={S.all} selected={!category} onPress={() => setCategory(undefined)} />
        {FAQ_CATEGORIES.map((c) => (
          <Chip key={c} label={S.category[c]} selected={category === c} onPress={() => setCategory(category === c ? undefined : c)} />
        ))}
      </ScrollView>
      {items.length === 0 ? (
        <View style={{ gap: t.space[3] }}>
          <Text color="text-secondary" testID="faq-empty">{S.empty}</Text>
          <Button kind="secondary" icon="headset" label={S.ask} onPress={() => router.push('/contact')} />
        </View>
      ) : (
        <View style={{ gap: t.space[2] }} testID="faq-list">
          {items.map((i) => {
            const expanded = open === i.id;
            return (
              <View key={i.id} style={{ borderRadius: t.radius.md, backgroundColor: t.color.surface, borderWidth: 1, borderColor: t.color.border }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  accessibilityLabel={i.question}
                  onPress={() => setOpen(expanded ? null : i.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: t.space[2], minHeight: TOUCH_MIN, padding: t.space[3] }}
                >
                  <Text variant="label" style={{ flex: 1 }}>{i.question}</Text>
                  <Icon name="chev" size={18} color={t.color['text-secondary']} />
                </Pressable>
                {expanded ? (
                  <View style={{ paddingHorizontal: t.space[3], paddingBottom: t.space[3], gap: 4 }}>
                    <Text variant="caption" color="text-secondary">{S.category[i.category]}</Text>
                    <Text variant="body-s">{i.answer}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

export default withPublicShell(FaqScreen, pendingScreen('Частые вопросы', 'Проверенная база ответов подключается.'));
