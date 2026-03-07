import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { COLORS, FONT, RADIUS } from '../../constants/theme';

type AvatarProps = {
  uri?: string;
  name?: string;
  size?: number;
  borderColor?: string;
};

export default function Avatar({ uri, name, size = 40, borderColor = COLORS.primary }: AvatarProps) {
  const radius = size / 2;
  const fontSize = size * 0.4;
  const initials = (name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={[styles.img, { width: size, height: size, borderRadius: radius, borderColor }]}
      />
    );
  }

  return (
    <View style={[styles.fallback, { width: size, height: size, borderRadius: radius, borderColor }]}>
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img: { borderWidth: 2 },
  fallback: {
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  initials: { ...FONT.bold, color: COLORS.white },
});
