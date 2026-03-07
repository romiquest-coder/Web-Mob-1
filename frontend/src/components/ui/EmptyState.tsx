import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, SPACING } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import Button from './Button';

type EmptyStateProps = {
  icon?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({ icon = 'search-outline', title, subtitle, actionLabel, onAction }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon as any} size={48} color={colors.textMuted} />
      <Text style={[styles.title, { color: colors.textMuted }]}>{title}</Text>
      {subtitle && <Text style={[styles.sub, { color: colors.textMuted }]}>{subtitle}</Text>}
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} style={{ marginTop: SPACING.md }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl * 2,
    paddingHorizontal: SPACING.xl,
    gap: SPACING.sm,
  },
  title: { fontSize: 18, ...FONT.bold, textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
