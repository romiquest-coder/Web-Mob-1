import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import Svg, { Path, Rect, Circle, Ellipse, Line } from 'react-native-svg';
import { Star } from 'lucide-react-native';

const LOGO_IMAGE = require('../../assets/images/foodquest-logo.png');

export { LOGO_IMAGE };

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
/*  Custom Icon 2: FoodCardIcon (Logo Image)  */
/* ═══════════════════════════════════════════ */
export const FoodCardIcon = ({ size = 24, active = false, color }) => (
  <Image
    source={LOGO_IMAGE}
    style={{
      width: size,
      height: size,
      opacity: active ? 1 : 0.65,
    }}
    resizeMode="contain"
  />
);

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
