import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../src/contexts/AuthContext';
import { COLORS, SPACING, RADIUS, FONT } from '../src/constants/theme';

export default function AuthScreen() {
  const router = useRouter();
  const { login, register, loginWithGoogle, handleGoogleCallback } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
            .catch(() => Alert.alert('Error', 'Google sign-in failed'))
            .finally(() => setLoading(false));
        }
      }
    }
  }, []);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Close */}
          <TouchableOpacity testID="auth-close-btn" onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.gray500} />
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoBox}>
            <View style={styles.logoCircle}>
              <Ionicons name="restaurant" size={28} color={COLORS.white} />
            </View>
            <Text style={styles.logoText}>
              <Text style={{ color: COLORS.gray900 }}>Food</Text>
              <Text style={{ color: COLORS.primary }}>Quest</Text>
            </Text>
            <Text style={styles.logoSub}>Discover great food people love</Text>
          </View>

          {/* Toggle */}
          <View style={styles.toggleRow}>
            <TouchableOpacity
              testID="tab-login"
              style={[styles.toggleBtn, mode === 'login' && styles.toggleActive]}
              onPress={() => setMode('login')}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="tab-register"
              style={[styles.toggleBtn, mode === 'register' && styles.toggleActive]}
              onPress={() => setMode('register')}
            >
              <Text style={[styles.toggleText, mode === 'register' && styles.toggleTextActive]}>Register</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {mode === 'register' && (
              <View style={styles.inputBox}>
                <Ionicons name="person-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
                <TextInput
                  testID="input-name"
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor={COLORS.gray400}
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                />
              </View>
            )}
            <View style={styles.inputBox}>
              <Ionicons name="mail-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                testID="input-email"
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.gray400}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            <View style={styles.inputBox}>
              <Ionicons name="lock-closed-outline" size={20} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                testID="input-password"
                style={[styles.input, { flex: 1 }]}
                placeholder="Password"
                placeholderTextColor={COLORS.gray400}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.gray400} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              testID="auth-submit-btn"
              style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? <ActivityIndicator color={COLORS.white} /> : (
                <Text style={styles.submitText}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google OAuth */}
          <TouchableOpacity
            testID="google-signin-btn"
            style={styles.googleBtn}
            activeOpacity={0.7}
            onPress={loginWithGoogle}
          >
            <Ionicons name="logo-google" size={20} color={COLORS.gray700} />
            <Text style={styles.googleText}>Sign in with Google</Text>
          </TouchableOpacity>

          {/* Test hint */}
          <View style={styles.testHint}>
            <Text style={styles.testHintText}>Test: test@test.com / test</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.white },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
  closeBtn: { alignSelf: 'flex-end', padding: SPACING.sm, marginTop: SPACING.sm },
  logoBox: { alignItems: 'center', marginTop: SPACING.lg, marginBottom: SPACING.xl },
  logoCircle: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: COLORS.primary, borderWidth: 2, borderColor: COLORS.accent,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
  },
  logoText: { fontSize: 28, ...FONT.bold },
  logoSub: { fontSize: 14, color: COLORS.gray500, marginTop: 4 },
  toggleRow: {
    flexDirection: 'row', backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.lg, padding: 4, marginBottom: SPACING.lg,
  },
  toggleBtn: { flex: 1, paddingVertical: 12, borderRadius: RADIUS.md, alignItems: 'center' },
  toggleActive: {
    backgroundColor: COLORS.white,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  toggleText: { fontSize: 15, ...FONT.semibold, color: COLORS.gray400 },
  toggleTextActive: { color: COLORS.gray900 },
  form: { gap: 14 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.gray200,
    paddingHorizontal: SPACING.md, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: COLORS.gray900 },
  eyeBtn: { padding: 4 },
  submitBtn: {
    height: 52, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginTop: SPACING.sm,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.gray200 },
  dividerText: { marginHorizontal: SPACING.md, fontSize: 13, color: COLORS.gray400 },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 52, borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: COLORS.gray200, gap: 10,
    backgroundColor: COLORS.white,
  },
  googleText: { fontSize: 15, ...FONT.semibold, color: COLORS.gray700 },
  testHint: {
    alignItems: 'center', marginTop: SPACING.lg,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
  },
  testHintText: { fontSize: 12, color: COLORS.gray400 },
});
