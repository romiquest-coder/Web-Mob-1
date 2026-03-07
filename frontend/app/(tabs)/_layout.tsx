import React from 'react';
import { Tabs } from 'expo-router';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Home, Sparkles, User } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Line } from 'react-native-svg';

const DARK_BG = '#09090B';
const PRIMARY = '#FF6B35';
const INACTIVE = 'rgba(255,255,255,0.5)';

// Custom FoodCard icon matching the design - plate with fork/knife inside orange border
function FoodCardTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <View style={[styles.foodCardIconWrap, focused && styles.foodCardIconFocused]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        {/* Plate circle */}
        <Circle cx="12" cy="12" r="9" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1.8" />
        {/* Fork (left) */}
        <Path d="M8 7V12" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M8 12V17" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M7 7V9" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1" strokeLinecap="round" />
        <Path d="M9 7V9" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1" strokeLinecap="round" />
        {/* Knife (right) */}
        <Path d="M15 7C16.5 7 17 8.5 17 10C17 11.5 16 12 15 12" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1.2" strokeLinecap="round" />
        <Path d="M15 12V17" stroke={focused ? PRIMARY : INACTIVE} strokeWidth="1.2" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

// Sparkle/Star icon for Surprise tab
function SurpriseTabIcon({ color, focused }: { color: string; focused: boolean }) {
  const c = focused ? PRIMARY : INACTIVE;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      {/* Main star */}
      <Path
        d="M12 2L13.09 8.26L19 9L14 13.14L15.18 20L12 16.77L8.82 20L10 13.14L5 9L10.91 8.26L12 2Z"
        stroke={c}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Small sparkle top-right */}
      <Path d="M19 2L19.5 4L21 4.5L19.5 5L19 7L18.5 5L17 4.5L18.5 4L19 2Z" fill={c} />
    </Svg>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: PRIMARY,
        tabBarInactiveTintColor: INACTIVE,
        tabBarStyle: {
          backgroundColor: DARK_BG,
          borderTopWidth: 1,
          borderTopColor: 'rgba(255,255,255,0.1)',
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Feed',
          tabBarTestID: 'bottom-nav-feed',
          tabBarIcon: ({ color, focused }) => (
            <Home size={24} color={focused ? PRIMARY : INACTIVE} strokeWidth={1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'FoodCard',
          tabBarTestID: 'bottom-nav-post-foodcard',
          tabBarIcon: ({ color, focused }) => (
            <FoodCardTabIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="surprise"
        options={{
          title: 'Surprise',
          tabBarTestID: 'bottom-nav-ai-search',
          tabBarIcon: ({ color, focused }) => (
            <SurpriseTabIcon color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarTestID: 'bottom-nav-profile',
          tabBarIcon: ({ color, focused }) => (
            <User size={24} color={focused ? PRIMARY : INACTIVE} strokeWidth={1.8} />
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
