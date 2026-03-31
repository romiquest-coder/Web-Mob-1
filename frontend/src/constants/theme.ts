/* ── FoodQuest Design Tokens ── */

export const COLORS = {
  // Primary brand
  primary: '#FF6B35',
  primaryDark: '#E85A24',
  primaryLight: '#FF8C5A',

  // Gradient endpoints
  gradientStart: '#FF6B35',
  gradientEnd: '#FFB347',

  // Accent
  accent: '#F4C430',
  accentDark: '#E5B52A',

  // Backgrounds
  bgDark: '#09090B',       // zinc-950
  bgCard: '#18181B',       // zinc-900
  bgGlass: 'rgba(0,0,0,0.45)',
  bgLight: '#FFFFFF',
  bgMuted: '#F4F4F5',      // zinc-100
  background: '#FFF5F0',

  // Legacy aliases
  white: '#FFFFFF',
  black: '#000000',

  // Zinc scale
  gray50: '#FAFAFA',
  gray100: '#F4F4F5',
  gray200: '#E4E4E7',
  gray300: '#D4D4D8',
  gray400: '#A1A1AA',
  gray500: '#71717A',
  gray600: '#52525B',
  gray700: '#3F3F46',
  gray800: '#27272A',
  gray900: '#18181B',

  // Semantic
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Social
  like: '#EF4444',
  repost: '#22C55E',
  bookmark: '#FF6B35',

  // Card / Glass
  glassBg: 'rgba(0,0,0,0.45)',
  cardShadow: 'rgba(0,0,0,0.06)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const FONT = {
  regular: { fontWeight: '400' as const },
  medium: { fontWeight: '500' as const },
  semibold: { fontWeight: '600' as const },
  bold: { fontWeight: '700' as const },
  extrabold: { fontWeight: '800' as const },
};

export const FALLBACK_IMG = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600&q=75';

// Production backend API - mobile app connects to existing FoodQuest backend
// This ensures user data consistency with FoodQuest.world production database
export const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://quest-dine-preview.preview.emergentagent.com';
