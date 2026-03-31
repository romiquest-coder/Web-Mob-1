import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Rect, Circle, Ellipse, Line } from 'react-native-svg';
import { Star } from 'lucide-react-native';

/* ═══════════════════════════════════════════ */
/*  Custom Icon 1: ChefHat Feed Icon (Tab)    */
/* ═══════════════════════════════════════════ */
export const FeedIcon = ({ size = 24, color = '#9CA3AF', strokeWidth = 1.5 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M6 19h12" />
    <Path d="M6 16h12v3H6z" />
    <Path d="M6 16c-2 0-3.5-1.5-3.5-3.5S4 9 6 9c0-2.5 2.5-4.5 6-4.5s6 2 6 4.5c2 0 3.5 1.5 3.5 3.5S20 16 18 16" />
  </Svg>
);

/* ═══════════════════════════════════════════ */
/*  Custom Icon 2: FoodCardIcon (Globe+Fork)  */
/* ═══════════════════════════════════════════ */
export const FoodCardIcon = ({ size = 24, active = false, color }) => {
  const green = active ? '#1B8A2E' : (color || '#2D9F40');
  const gold = '#D4A017';
  const blue = '#4A90D9';
  const landGreen = '#5EAD5E';
  const sw = active ? 2.5 : 2;

  return (
    <Svg width={size} height={size * 0.75} viewBox="0 0 40 30" fill="none">
      <Rect x="1.5" y="1.5" width="33" height="27" rx="4" ry="4" stroke={green} strokeWidth={sw} fill="none" />
      <Circle cx="18" cy="14" r="6" fill={blue} />
      <Ellipse cx="18" cy="14" rx="3.2" ry="6" fill="none" stroke={landGreen} strokeWidth="0.8" />
      <Line x1="12" y1="14" x2="24" y2="14" stroke={landGreen} strokeWidth="0.8" />
      <Path d="M13.5 10.5c1.5 0.5 3 0.7 5.5 0 1.5-0.4 3 0 3.5 0.3" stroke={landGreen} strokeWidth="1" fill="none" strokeLinecap="round" />
      <Path d="M14 17c1.2-0.3 2.5-0.5 4 0.2 1.2 0.4 2.5 0.2 3.5-0.2" stroke={landGreen} strokeWidth="1" fill="none" strokeLinecap="round" />
      <Line x1="7.5" y1="7" x2="7.5" y2="11.5" stroke={gold} strokeWidth="1.2" strokeLinecap="round" />
      <Line x1="9.5" y1="7" x2="9.5" y2="11.5" stroke={gold} strokeWidth="1.2" strokeLinecap="round" />
      <Path d="M7 11.5c0 1.2 0.7 2 1.5 2s1.5-0.8 1.5-2" stroke={gold} strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <Line x1="8.5" y1="13.5" x2="8.5" y2="22" stroke={gold} strokeWidth="1.3" strokeLinecap="round" />
      <Ellipse cx="27.5" cy="9.5" rx="2.2" ry="3" fill={gold} />
      <Line x1="27.5" y1="12.5" x2="27.5" y2="22" stroke={gold} strokeWidth="1.3" strokeLinecap="round" />
      <Rect x="30" y="23" width="7" height="3" rx="1.2" fill={gold} />
      <Rect x="32" y="21" width="3" height="7" rx="1.2" fill={gold} />
    </Svg>
  );
};

/* ═══════════════════════════════════════════ */
/*  Custom Icon 3: Repost Icon                */
/* ═══════════════════════════════════════════ */
export const RepostIcon = ({ size = 14, color = '#9CA3AF' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M17 1l4 4-4 4" />
    <Path d="M3 11V9a4 4 0 014-4h14" />
    <Path d="M7 23l-4-4 4-4" />
    <Path d="M21 13v2a4 4 0 01-4 4H3" />
  </Svg>
);

/* ═══════════════════════════════════════════ */
/*  Custom Icon 4: Google "G" Reviews Badge   */
/* ═══════════════════════════════════════════ */
export const GoogleGBadge = ({ size = 24 }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <Star size={size} color="#FBBF24" fill="#FBBF24" />
    <Text style={{
      position: 'absolute',
      fontSize: size * 0.35,
      fontWeight: '900',
      color: '#FFFFFF',
    }}>G</Text>
  </View>
);
