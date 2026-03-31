import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Image,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { C, COLORS, SPACING, RADIUS, FONT } from '../src/constants/theme';

export default function AuthScreen() {
  const router = useRouter();
  const { login, register, loginWithGoogle, handleGoogleCallback } = useAuth();
  const { colors, isDark } = useTheme();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Refs for input focus chain
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  // Animated shake for error
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  // Handle Google OAuth callback on web
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash?.includes('session_id=')) {
        const params = new URLSearchParams(hash.slice(1));
        const sessionId = params.get('session_id');
        if (sessionId) {
          setLoading(true);
          handleGoogleCallback(sessionId)
            .then(() => {
              window.location.hash = '';
              router.replace('/(tabs)');
            })
            .catch(() => {
              setError('Google sign-in failed. Please try again.');
              triggerShake();
            })
            .finally(() => setLoading(false));
        }
      }
    }
  }, []);

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields');
      triggerShake();
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setError('Please enter your name');
      triggerShake();
      return;
    }

    setLoading(true);
    try {
      // Add timeout to prevent infinite hanging
      const loginPromise = mode === 'login'
        ? login(email.trim(), password)
        : register(name.trim(), email.trim(), password);

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timed out. Please try again.')), 15000)
      );

      await Promise.race([loginPromise, timeoutPromise]);

      // Show success state briefly before navigating
      setSuccess(true);
      setLoading(false);
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 400);
    } catch (e: any) {
      setLoading(false);
      setSuccess(false);
      setError(e.message || 'Something went wrong. Please try again.');
      triggerShake();
    }
  };

  const inputBg = isDark ? 'rgba(255,255,255,0.06)' : '#F9FAFB';
  const inputBorder = isDark ? 'rgba(255,255,255,0.1)' : '#E5E7EB';
  const iconColor = isDark ? '#71717A' : '#9CA3AF';
  const placeholderColor = isDark ? '#52525B' : '#9CA3AF';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Close */}
          <TouchableOpacity testID="auth-close-btn" onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.textMuted} />
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoBox}>
            <Image source={require('../assets/images/logo.png')} style={styles.logoImage} />
            <Text style={styles.logoText}>
              <Text style={{ color: colors.text }}>Food</Text>
              <Text style={{ color: COLORS.primary }}>Quest</Text>
            </Text>
            <Text style={[styles.logoSub, { color: colors.textMuted }]}>Discover great food people love</Text>
          </View>

          {/* Toggle */}
          <View style={[styles.toggleRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6' }]}>
            <TouchableOpacity
              testID="tab-login"
              style={[styles.toggleBtn, mode === 'login' && [styles.toggleActive, { backgroundColor: colors.card }]]}
              onPress={() => { setMode('login'); setError(''); }}
            >
              <Text style={[styles.toggleText, { color: colors.textMuted }, mode === 'login' && { color: colors.text, fontWeight: '700' }]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="tab-register"
              style={[styles.toggleBtn, mode === 'register' && [styles.toggleActive, { backgroundColor: colors.card }]]}
              onPress={() => { setMode('register'); setError(''); }}
            >
              <Text style={[styles.toggleText, { color: colors.textMuted }, mode === 'register' && { color: colors.text, fontWeight: '700' }]}>Register</Text>
            </TouchableOpacity>
          </View>

          {/* Error Message */}
          {error ? (
            <Animated.View style={[styles.errorBox, { transform: [{ translateX: shakeAnim }] }]}>
              <Ionicons name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </Animated.View>
          ) : null}

          {/* Form */}
          <View style={styles.form}>
            {mode === 'register' && (
              <View style={[styles.inputBox, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                <Ionicons name="person-outline" size={20} color={iconColor} style={styles.inputIcon} />
                <TextInput
                  testID="input-name"
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Full Name"
                  placeholderTextColor={placeholderColor}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                  editable={!loading}
                />
              </View>
            )}
            <View style={[styles.inputBox, { backgroundColor: inputBg, borderColor: inputBorder }]}>
              <Ionicons name="mail-outline" size={20} color={iconColor} style={styles.inputIcon} />
              <TextInput
                ref={emailRef}
                testID="input-email"
                style={[styles.input, { color: colors.text }]}
                placeholder="Email"
                placeholderTextColor={placeholderColor}
                value={email}
                onChangeText={(t) => { setEmail(t); setError(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                editable={!loading}
              />
            </View>
            <View style={[styles.inputBox, { backgroundColor: inputBg, borderColor: inputBorder }]}>
              <Ionicons name="lock-closed-outline" size={20} color={iconColor} style={styles.inputIcon} />
              <TextInput
                ref={passwordRef}
                testID="input-password"
                style={[styles.input, { flex: 1, color: colors.text }]}
                placeholder="Password"
                placeholderTextColor={placeholderColor}
                value={password}
                onChangeText={(t) => { setPassword(t); setError(''); }}
                secureTextEntry={!showPassword}
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
                editable={!loading}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={iconColor} />
              </TouchableOpacity>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              testID="auth-submit-btn"
              style={[styles.submitBtn, (loading || success) && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading || success}
              activeOpacity={0.8}
            >
              {loading || success ? (
                <View style={styles.loadingRow}>
                  {success ? (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                      <Text style={styles.submitText}>Success!</Text>
                    </>
                  ) : (
                    <>
                      <ActivityIndicator color="#FFFFFF" size="small" />
                      <Text style={styles.submitText}>
                        {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                      </Text>
                    </>
                  )}
                </View>
              ) : (
                <Text style={styles.submitText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB' }]} />
            <Text style={[styles.dividerText, { color: colors.textMuted }]}>or continue with</Text>
            <View style={[styles.dividerLine, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB' }]} />
          </View>

          {/* Google OAuth */}
          <TouchableOpacity
            testID="google-signin-btn"
            style={[styles.googleBtn, { 
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
              backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#FFFFFF',
            }]}
            activeOpacity={0.7}
            onPress={loginWithGoogle}
            disabled={loading}
          >
            <Ionicons name="logo-google" size={20} color={isDark ? '#FFFFFF' : COLORS.gray700} />
            <Text style={[styles.googleText, { color: isDark ? '#FFFFFF' : COLORS.gray700 }]}>Sign in with Google</Text>
          </TouchableOpacity>

          {/* Test hint */}
          <View style={[styles.testHint, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F9FAFB' }]}>
            <Text style={[styles.testHintText, { color: colors.textMuted }]}>Demo: test@test.com / test</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  closeBtn: { alignSelf: 'flex-end', padding: 12, marginTop: 8 },
  logoBox: { alignItems: 'center', marginTop: 24, marginBottom: 32 },
  logoImage: { width: 72, height: 72, borderRadius: 18, marginBottom: 16 },
  logoText: { fontSize: 30, fontWeight: '800' },
  logoSub: { fontSize: 14, marginTop: 6 },
  toggleRow: {
    flexDirection: 'row',
    borderRadius: 16, padding: 4, marginBottom: 20,
  },
  toggleBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  toggleActive: {
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  toggleText: { fontSize: 15, fontWeight: '600' },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16,
    marginBottom: 16,
  },
  errorText: { fontSize: 14, fontWeight: '600', color: '#EF4444', flex: 1 },
  form: { gap: 14 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 16, height: 54,
  },
  inputIcon: { marginRight: 12 },
  input: { flex: 1, fontSize: 16, fontWeight: '500' },
  eyeBtn: { padding: 6 },
  submitBtn: {
    height: 54, borderRadius: 999,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { marginHorizontal: 16, fontSize: 13 },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 54, borderRadius: 999,
    borderWidth: 1.5, gap: 10,
  },
  googleText: { fontSize: 15, fontWeight: '700' },
  testHint: {
    alignItems: 'center', marginTop: 24,
    paddingVertical: 10, paddingHorizontal: 16,
    borderRadius: 12,
  },
  testHintText: { fontSize: 12, fontWeight: '500' },
});
