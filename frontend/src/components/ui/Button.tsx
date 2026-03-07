import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { COLORS, FONT, RADIUS } from '../../constants/theme';

type ButtonVariant = 'primary' | 'secondary' | 'glass' | 'outline';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
  full?: boolean;
};

export default function Button({
  label, onPress, variant = 'primary', icon, loading, disabled, testID, style, textStyle, full,
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const btnStyle = [
    styles.base,
    variant === 'primary' && styles.primary,
    variant === 'secondary' && styles.secondary,
    variant === 'glass' && styles.glass,
    variant === 'outline' && styles.outline,
    full && styles.full,
    isDisabled && styles.disabled,
    style,
  ];

  const txtStyle = [
    styles.text,
    variant === 'primary' && styles.textPrimary,
    variant === 'secondary' && styles.textSecondary,
    variant === 'glass' && styles.textGlass,
    variant === 'outline' && styles.textOutline,
    textStyle,
  ];

  return (
    <TouchableOpacity
      testID={testID}
      style={btnStyle}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? COLORS.white : COLORS.primary} />
      ) : (
        <>
          {icon}
          <Text style={txtStyle}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: RADIUS.full,
    paddingHorizontal: 24,
  },
  full: { width: '100%' },
  disabled: { opacity: 0.5 },
  primary: { backgroundColor: COLORS.primary },
  secondary: { borderWidth: 2, borderColor: COLORS.primary, backgroundColor: 'transparent' },
  glass: { backgroundColor: 'rgba(255,255,255,0.15)' },
  outline: { borderWidth: 1, borderColor: COLORS.gray600, backgroundColor: 'transparent' },
  text: { fontSize: 16, ...FONT.semibold },
  textPrimary: { color: COLORS.white },
  textSecondary: { color: COLORS.primary },
  textGlass: { color: COLORS.white },
  textOutline: { color: COLORS.gray400 },
});
