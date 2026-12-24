import { Teko_600SemiBold } from '@expo-google-fonts/teko/600SemiBold';
import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { Icon } from '@/components/icon';
import { colors } from '@/theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Teko_600SemiBold });
  // If the font can't load, carry on with the system font.
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.action,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.panel, borderTopColor: colors.line },
          tabBarLabelStyle: { fontSize: 15, fontWeight: '700' },
          tabBarLabelPosition: 'beside-icon',
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: 'Play', tabBarIcon: ({ color }) => <Icon name="gamepad" color={String(color)} /> }}
        />
        <Tabs.Screen
          name="manage"
          options={{ title: 'Manage', tabBarIcon: ({ color }) => <Icon name="grid" color={String(color)} /> }}
        />
      </Tabs>
    </>
  );
}
