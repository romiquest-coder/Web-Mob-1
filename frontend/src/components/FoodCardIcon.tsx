import React from 'react';
import { Image } from 'react-native';

type Props = { size?: number; color?: string };

const LOGO_IMAGE = require('../../assets/images/foodquest-logo.png');

export default function FoodCardIcon({ size = 24, color = '#A1A1AA' }: Props) {
  return (
    <Image
      source={LOGO_IMAGE}
      style={{ width: size, height: size }}
      resizeMode="contain"
    />
  );
}
