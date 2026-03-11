import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { Home, User } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../src/contexts/ThemeContext';

const PRIMARY = '#FF6B35';

function SurpriseTabIcon({ focused }: { focused: boolean }) {
  const { isDark } = useTheme();
  const inactive = isDark ? 'rgba(255,255,255,0.5)' : '#A1A1AA';
  const c = focused ? PRIMARY : inactive;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2L13.09 8.26L19 9L14 13.14L15.18 20L12 16.77L8.82 20L10 13.14L5 9L10.91 8.26L12 2Z"
        stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      />
      <Path d="M19 2L19.5 4L21 4.5L19.5 5L19 7L18.5 5L17 4.5L18.5 4L19 2Z" fill={c} />
    </Svg>
  );
}

export default function TabLayout() {
  const { colors, isDark } = useTheme();
  const inactiveColor = isDark ? 'rgba(255,255,255,0.5)' : '#A1A1AA';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: inactiveColor,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopWidth: 1,
          borderTopColor: colors.tabBarBorder,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          elevation: 0,
        },
        sceneStyle: { backgroundColor: colors.background },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginTop: 2, letterSpacing: 0.3 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarIcon: ({ focused }) => (
            <Home size={24} color={focused ? PRIMARY : inactiveColor} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise Me',
          tabBarIcon: ({ focused }) => <SurpriseTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <User size={24} color={focused ? PRIMARY : inactiveColor} strokeWidth={2} />
          ),
        }}
      />
      {/* Hide FoodCard from tab bar but keep route accessible */}
      <Tabs.Screen name="create" options={{ href: null }} />
    </Tabs>
  );
}
