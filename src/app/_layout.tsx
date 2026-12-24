import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '@/theme';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.free,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
          tabBarIconStyle: { display: 'none' },
          tabBarLabelStyle: { fontSize: 16, fontWeight: '600' },
          tabBarLabelPosition: 'beside-icon',
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Play' }} />
        <Tabs.Screen name="manage" options={{ title: 'Manage' }} />
      </Tabs>
    </>
  );
}
