import { Tabs } from 'expo-router/js-tabs';
import { useWindowDimensions, type ColorValue } from 'react-native';
import { appConfig } from '@/config/app-config';
import { tabBarPositionFor, tabsFor } from '@/navigation/tabs';
import { TOUCH_MIN, useTheme } from '@/theme';
import { Icon } from '@/ui';

export default function TabsLayout() {
  const t = useTheme();
  // Узкий экран — нижние вкладки; широкий (≥ SIDEBAR_MIN_WIDTH) — боковое меню слева.
  const position = tabBarPositionFor(useWindowDimensions().width);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: position,
        tabBarVariant: position === 'left' ? 'material' : 'uikit',
        tabBarLabelPosition: position === 'left' ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: t.color.primary,
        tabBarInactiveTintColor: t.color['text-secondary'],
        tabBarStyle: position === 'left'
          ? { backgroundColor: t.color.surface, borderRightColor: t.color.border, minWidth: 220 }
          : { backgroundColor: t.color.surface, borderTopColor: t.color.border, minHeight: TOUCH_MIN + 16 },
        tabBarItemStyle: { minHeight: TOUCH_MIN },
        tabBarLabelStyle: { ...t.type('caption') },
        tabBarAllowFontScaling: true,
        sceneStyle: { backgroundColor: t.color.bg },
      }}
    >
      {/* Список и видимость вкладок — src/navigation/tabs.ts; флаги — src/config/app-config.ts. */}
      {tabsFor(appConfig.features).map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarAccessibilityLabel: tab.title,
            tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => <Icon name={tab.icon} color={color} size={size} />,
            hidden: tab.hidden,
          }}
        />
      ))}
    </Tabs>
  );
}
