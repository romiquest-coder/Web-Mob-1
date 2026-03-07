import React from 'react';
import Svg, { Rect, Circle, Path } from 'react-native-svg';

type Props = { size?: number; color?: string };

export default function FoodCardIcon({ size = 24, color = '#A1A1AA' }: Props) {
  // Portrait card shape (taller than wide) - like a polaroid/FoodCard
  const w = size;
  const h = size * 1.3;
  return (
    <Svg width={w} height={h} viewBox="0 0 20 26" fill="none">
      {/* Card outline - portrait rectangle */}
      <Rect x="1" y="1" width="18" height="24" rx="3" stroke={color} strokeWidth="2" />
      {/* Food plate circle */}
      <Circle cx="10" cy="10" r="4" stroke={color} strokeWidth="1.5" />
      {/* Fork tine inside plate */}
      <Path d="M10 7V13" stroke={color} strokeWidth="1" strokeLinecap="round" />
      {/* Caption line */}
      <Path d="M5 19H15" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      {/* Second caption line (shorter) */}
      <Path d="M7 22H13" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
    </Svg>
  );
}
