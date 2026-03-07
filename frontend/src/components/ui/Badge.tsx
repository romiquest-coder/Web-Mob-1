import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONT, RADIUS } from '../../constants/theme';

type BadgeVariant = 'primary' | 'success' | 'warning' | 'glass' | 'accent';

type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
  icon?: React.ReactNode;
};

const VARIANT_STYLES: Record<BadgeVariant, { bg: string; text: string }> = {
  primary: { bg: COLORS.primary, text: COLORS.white },
  success: { bg: COLORS.success, text: COLORS.white },
  warning: { bg: COLORS.warning, text: COLORS.white },
  glass: { bg: 'rgba(0,0,0,0.6)', text: COLORS.white },
  accent: { bg: COLORS.accent, text: '#18181B' },
};

export default function Badge({ label, variant = 'primary', icon }: BadgeProps) {
  const v = VARIANT_STYLES[variant];
  return (
    <View style={[styles.badge, { backgroundColor: v.bg }]}>
      {icon}
      <Text style={[styles.text, { color: v.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  text: { fontSize: 11, ...FONT.bold },
});
