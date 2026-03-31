import { Platform } from 'react-native';

/* ── Brand Colors ── */
export const C = {
  primary: '#FF6B35',
  secondary: '#F4C430',
  accent: '#FF8C42',
  deep: '#E85D04',
  burnt: '#E5592E',
  gradient: ['#F4C430', '#FF6B35'] as [string, string],
  hoverGradient: ['#FF6B35', '#E85D04'] as [string, string],

  // Backgrounds - Light
  bgPrimary: '#FAFAFA',
  bgCard: '#FFFFFF',
  bgWarm: '#FFF5F0',
  bgWarmLight: '#FFF9F0',

  // Backgrounds - Dark
  darkBg: '#0f0f0f',
  darkCard: '#1a1a1a',
  darkSurface: '#111111',
  darkElevated: '#222222',
  darkBorder: '#2a2a2a',

  // Text
  textPrimary: '#1a1a1a',
  textSecondary: '#4a4a4a',
  textMuted: '#6b7280',
  textLight: '#9CA3AF',
  textLink: '#FF6B35',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#e5e5e5',
  dkTextPrimary: '#f0f0f0',
  dkTextSecondary: '#d0d0d0',
  dkTextMuted: '#999999',

  // Status
  success: '#10B981',
  info: '#3B82F6',
  warning: '#F59E0B',
  error: '#EF4444',
  purple: '#8B5CF6',
  pink: '#F472B6',

  // Borders
  border: '#E5E7EB',
  borderSubtle: '#F3F4F6',
  borderDark: '#333333',

  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};

/* ── Typography ── */
export const T = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

/* ── Spacing ── */
export const S = {
  xs: 4,  sm: 8,  md: 12,  base: 16,  lg: 20,  xl: 24,  '2xl': 32,  '3xl': 40,  '4xl': 48,
  screen: 16,
  cardPad: 16,
  cardGap: 12,
  cardRadius: 16,
  bottomNav: 56,
  topNav: 52,
  touchMin: 44,
};

/* ── Shadows ── */
export const shadows = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 1 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 3 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 5 },
  brand: { shadowColor: '#FF6B35', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.2, shadowRadius: 24, elevation: 8 },
};

/* ── Radius ── */
export const R = { sm: 4, md: 8, lg: 12, xl: 16, '2xl': 20, full: 9999 };

/* ── Theme helper ── */
export function themeColors(isDark: boolean) {
  return {
    bg: isDark ? C.darkBg : C.bgPrimary,
    card: isDark ? C.darkCard : C.bgCard,
    surface: isDark ? C.darkSurface : '#F9FAFB',
    elevated: isDark ? C.darkElevated : C.white,
    text: isDark ? C.dkTextPrimary : C.textPrimary,
    textSec: isDark ? C.dkTextSecondary : C.textSecondary,
    textMuted: isDark ? C.dkTextMuted : C.textMuted,
    border: isDark ? C.darkBorder : C.border,
    borderSubtle: isDark ? C.darkBorder : C.borderSubtle,
    warm: isDark ? '#1a1210' : C.bgWarm,
    inputBg: isDark ? C.darkCard : C.white,
    inputBorder: isDark ? C.borderDark : C.border,
    navBg: isDark ? C.darkCard : C.white,
  };
}

export const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://quest-dine-preview.preview.emergentagent.com';
export const FALLBACK_IMG = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80';

/* ── Backward compat aliases for legacy screens ── */
export const COLORS = {
  primary: C.primary, secondary: C.secondary, accent: C.accent,
  success: C.success, error: C.error, warning: C.warning, info: C.info,
  gray100: '#F3F4F6', gray200: '#E5E7EB', gray300: '#D1D5DB', gray400: '#9CA3AF',
  gray500: '#6B7280', gray600: '#4B5563', gray700: '#374151', gray800: '#1F2937', gray900: '#111827',
  white: '#FFFFFF', black: '#000000',
};
export const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, '2xl': 32 };
export const RADIUS = { sm: 4, md: 8, lg: 12, xl: 16, full: 9999 };
export const FONT = { xs: 10, sm: 12, base: 14, md: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 28 };

