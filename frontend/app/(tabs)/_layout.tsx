import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import { Home, Sparkles, User } from 'lucide-react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../src/contexts/ThemeContext';

const PRIMARY = '#FF6B35';

// Custom FoodCard icon - plate with fork/knife
function FoodCardTabIcon({ focused }: { focused: boolean }) {
  const { isDark } = useTheme();
  const inactive = isDark ? 'rgba(255,255,255,0.5)' : '#A1A1AA';
  const color = focused ? PRIMARY : inactive;
  return (
    <View style={[styles.foodCardIconWrap, focused && styles.foodCardIconFocused]}>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="8" stroke={color} strokeWidth="1.5" />
        <Path d="M9 8V12" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M9 12V16" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M8 8V10" stroke={color} strokeWidth="1" strokeLinecap="round" />
        <Path d="M10 8V10" stroke={color} strokeWidth="1" strokeLinecap="round" />
        <Path d="M15 8C16 8 16.5 9 16.5 10.5C16.5 12 15.5 12.5 15 12.5" stroke={color} strokeWidth="1.2" />
        <Path d="M15 12.5V16" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

// Sparkle/Star icon for Surprise tab
function SurpriseTabIcon({ focused }: { focused: boolean }) {
  const { isDark } = useTheme();
  const inactive = isDark ? 'rgba(255,255,255,0.5)' : '#A1A1AA';
  const c = focused ? PRIMARY : inactive;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2L13.09 8.26L19 9L14 13.14L15.18 20L12 16.77L8.82 20L10 13.14L5 9L10.91 8.26L12 2Z"
        stroke={c}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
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
          bottom: 0,
          left: 0,
          right: 0,
          elevation: 0,
        },
        sceneStyle: {
          backgroundColor: colors.background,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
          letterSpacing: 0.3,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarTestID: 'bottom-nav-feed',
          tabBarIcon: ({ focused }) => (
            <Home size={24} color={focused ? PRIMARY : inactiveColor} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'FoodCard',
          tabBarTestID: 'bottom-nav-post-foodcard',
          tabBarIcon: ({ focused }) => <FoodCardTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise',
          tabBarTestID: 'bottom-nav-ai-search',
          tabBarIcon: ({ focused }) => <SurpriseTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarTestID: 'bottom-nav-profile',
          tabBarIcon: ({ focused }) => (
            <User size={24} color={focused ? PRIMARY : inactiveColor} strokeWidth={2} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  foodCardIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodCardIconFocused: {
    borderColor: PRIMARY,
  },
});
