import React from 'react';
import Svg, { Rect, Circle, Path } from 'react-native-svg';

type Props = { size?: number; color?: string };

export default function FoodCardIcon({ size = 24, color = '#A1A1AA' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Card outline */}
      <Rect x="4" y="2" width="16" height="20" rx="3" stroke={color} strokeWidth="2" />
      {/* Food symbol — small plate/circle */}
      <Circle cx="12" cy="10" r="4" stroke={color} strokeWidth="1.5" />
      {/* Caption line */}
      <Path d="M8 17H16" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}
