import React from 'react';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { Sparkles, User } from 'lucide-react-native';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { useTheme } from '../../src/contexts/ThemeContext';
import { C } from '../../src/constants/theme';

/* Custom SVG Icons matching web app */
function ChefHatIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <Path d="M6 19h12" />
      <Path d="M6 16h12v3H6z" />
      <Path d="M6 16c-2 0-3.5-1.5-3.5-3.5S4 9 6 9c0-2.5 2.5-4.5 6-4.5s6 2 6 4.5c2 0 3.5 1.5 3.5 3.5S20 16 18 16" />
    </Svg>
  );
}

function FoodCardIcon({ color, size = 24 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <Rect x="3" y="3" width="18" height="18" rx="3" />
      <Circle cx="12" cy="10" r="3" />
      <Path d="M8 17c0-2.2 1.8-4 4-4s4 1.8 4 4" />
      <Path d="M15 6h2" />
    </Svg>
  );
}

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
          tabBarIcon: ({ focused }) => <ChefHatIcon color={focused ? C.primary : inactive} size={24} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'FoodCard',
          tabBarIcon: ({ focused }) => <FoodCardIcon color={focused ? C.primary : inactive} size={24} />,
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
