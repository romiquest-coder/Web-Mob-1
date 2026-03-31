import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { Sparkles, User } from 'lucide-react-native';
import { useTheme } from '../../src/contexts/ThemeContext';
import { C } from '../../src/constants/theme';
import { FeedIcon, FoodCardIcon } from '../../src/components/CustomIcons';

export default function TabLayout() {
  const { isDark } = useTheme();
  const inactive = isDark ? '#666666' : '#9CA3AF';
  const navBg = isDark ? '#1a1a1a' : '#FFFFFF';
  const borderColor = isDark ? '#2a2a2a' : '#F3F4F6';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: inactive,
        tabBarStyle: {
          backgroundColor: navBg,
          borderTopWidth: 1,
          borderTopColor: borderColor,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 6,
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          elevation: 0,
        },
        sceneStyle: { backgroundColor: isDark ? '#0f0f0f' : '#FAFAFA' },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: ({ focused }) => <FeedIcon color={focused ? C.primary : inactive} size={24} strokeWidth={focused ? 2 : 1.5} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'FoodCard',
          tabBarIcon: ({ focused }) => <FoodCardIcon size={24} active={focused} color={focused ? C.primary : inactive} />,
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise',
          tabBarIcon: ({ focused }) => <Sparkles size={24} color={focused ? C.primary : inactive} strokeWidth={focused ? 2 : 1.5} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <User size={24} color={focused ? C.primary : inactive} strokeWidth={focused ? 2 : 1.5} />,
        }}
      />
    </Tabs>
  );
}
