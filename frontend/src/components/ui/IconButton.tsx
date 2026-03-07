import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, RADIUS } from '../../constants/theme';

type IconButtonProps = {
  icon: React.ReactNode;
  onPress: () => void;
  variant?: 'glass' | 'solid' | 'ghost';
  size?: number;
  testID?: string;
  style?: ViewStyle;
};

export default function IconButton({ icon, onPress, variant = 'ghost', size = 44, testID, style }: IconButtonProps) {
  return (
    <TouchableOpacity
      testID={testID}
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2 },
        variant === 'glass' && styles.glass,
        variant === 'solid' && styles.solid,
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  glass: { backgroundColor: 'rgba(255,255,255,0.15)' },
  solid: { backgroundColor: COLORS.primary },
});
