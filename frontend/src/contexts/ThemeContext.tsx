import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'fq_theme_mode';

export type ThemeMode = 'dark' | 'light';

// Dark theme colors
const DARK = {
  primary: '#FF6B35',
  accent: '#FFB347',
  background: '#000000',
  surface: '#0A0A0A',
  card: '#18181B',
  glass: 'rgba(0,0,0,0.75)',
  text: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.7)',
  textMuted: '#71717A',
  border: 'rgba(255,255,255,0.1)',
  tabBar: '#09090B',
  tabBarBorder: 'rgba(255,255,255,0.1)',
};

// Light theme colors
const LIGHT = {
  primary: '#FF6B35',
  accent: '#FFB347',
  background: '#FFFFFF',
  surface: '#F4F4F5',
  card: '#FFFFFF',
  glass: 'rgba(255,255,255,0.9)',
  text: '#18181B',
  textSecondary: '#52525B',
  textMuted: '#A1A1AA',
  border: '#E4E4E7',
  tabBar: '#FFFFFF',
  tabBarBorder: '#E4E4E7',
};

type ThemeColors = typeof DARK;

type ThemeContextType = {
  mode: ThemeMode;
  colors: ThemeColors;
  toggleTheme: () => void;
  isDark: boolean;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    // Load saved theme preference
    AsyncStorage.getItem(THEME_KEY).then(savedTheme => {
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setMode(savedTheme);
      }
    });
  }, []);

  const toggleTheme = async () => {
    const newMode = mode === 'dark' ? 'light' : 'dark';
    setMode(newMode);
    await AsyncStorage.setItem(THEME_KEY, newMode);
  };

  const colors = mode === 'dark' ? DARK : LIGHT;
  const isDark = mode === 'dark';

  return (
    <ThemeContext.Provider value={{ mode, colors, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be inside ThemeProvider');
  return ctx;
};
