import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT } from '../src/constants/theme';

const PLANS = [
  {
    id: 'basic',
    name: 'Basic',
    price: '$10',
    period: '/month',
    features: [
      'Promote 5 FoodCards/month',
      'Featured in local feed',
      'Priority AI recommendations',
      'Basic analytics dashboard',
    ],
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$20',
    period: '/month',
    features: [
      'Unlimited FoodCard promotions',
      'Featured in Trending section',
      'Advanced AI food insights',
      'Full analytics & reports',
      'Verified badge on profile',
      'Priority customer support',
    ],
    popular: true,
  },
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const [selectedPlan, setSelectedPlan] = useState('pro');
  const [loading, setLoading] = useState(false);

  const handleSubscribe = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/api/business/checkout', {
        method: 'POST',
        body: JSON.stringify({
          plan: selectedPlan,
          success_url: 'https://foodquest-mobile.preview.emergentagent.com/',
          cancel_url: 'https://foodquest-mobile.preview.emergentagent.com/',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.checkout_url) {
          await Linking.openURL(data.checkout_url);
        } else {
          Alert.alert('Info', 'Subscription checkout initiated');
        }
      } else {
        Alert.alert('Error', 'Could not start checkout. Please try again.');
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const cardBg = isDark ? '#18181B' : '#FFFFFF';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB';

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.headerRow}>
          <TouchableOpacity testID="sub-back-btn" onPress={() => router.back()} style={[s.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#F4F4F5' }]}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={s.titleSection}>
          <View style={[s.crownCircle, { backgroundColor: isDark ? 'rgba(244,196,48,0.15)' : '#FFFBEB' }]}>
            <Ionicons name="diamond" size={32} color={COLORS.accent} />
          </View>
          <Text style={[s.title, { color: colors.text }]}>FoodQuest Premium</Text>
          <Text style={[s.subtitle, { color: colors.textMuted }]}>Unlock the full food discovery experience</Text>
        </View>

        {/* Plans */}
        <View style={s.plansRow}>
          {PLANS.map(plan => (
            <TouchableOpacity
              key={plan.id}
              testID={`plan-${plan.id}`}
              style={[
                s.planCard,
                { backgroundColor: cardBg, borderColor: cardBorder },
                selectedPlan === plan.id && { borderColor: COLORS.primary },
              ]}
              onPress={() => setSelectedPlan(plan.id)}
              activeOpacity={0.8}
            >
              {plan.popular && (
                <View style={s.popularBadge}>
                  <Text style={s.popularText}>Most Popular</Text>
                </View>
              )}
              <View style={s.planHeader}>
                <Text style={[s.planName, { color: colors.text }]}>{plan.name}</Text>
                <View style={s.priceRow}>
                  <Text style={s.planPrice}>{plan.price}</Text>
                  <Text style={[s.planPeriod, { color: colors.textMuted }]}>{plan.period}</Text>
                </View>
              </View>
              <View style={s.featuresCol}>
                {plan.features.map((f, i) => (
                  <View key={i} style={s.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                    <Text style={[s.featureText, { color: colors.textSecondary }]}>{f}</Text>
                  </View>
                ))}
              </View>
              {/* Select indicator */}
              <View style={[s.selectCircle, { borderColor: colors.border }, selectedPlan === plan.id && s.selectCircleActive]}>
                {selectedPlan === plan.id && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Subscribe button */}
        <TouchableOpacity
          testID="subscribe-btn"
          style={[s.subscribeBtn, loading && { opacity: 0.6 }]}
          onPress={handleSubscribe}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? <ActivityIndicator color="#FFFFFF" /> : (
            <>
              <Ionicons name="flash" size={18} color="#FFFFFF" />
              <Text style={s.subscribeBtnText}>
                Subscribe to {selectedPlan === 'pro' ? 'Pro' : 'Basic'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <Text style={[s.disclaimer, { color: colors.textMuted }]}>
          Cancel anytime. No long-term commitment. Powered by Stripe.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.xxl },
  headerRow: { flexDirection: 'row', justifyContent: 'flex-start', paddingVertical: SPACING.sm },
  closeBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  titleSection: { alignItems: 'center', marginVertical: SPACING.xl },
  crownCircle: {
    width: 72, height: 72, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
  },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 15, marginTop: 4 },

  plansRow: { gap: SPACING.md, marginBottom: SPACING.lg },
  planCard: {
    borderRadius: 20,
    padding: SPACING.lg, borderWidth: 2,
  },
  popularBadge: {
    alignSelf: 'flex-start', backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full, paddingHorizontal: 12, paddingVertical: 4, marginBottom: SPACING.sm,
  },
  popularText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  planHeader: { marginBottom: SPACING.md },
  planName: { fontSize: 20, fontWeight: '800' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  planPrice: { fontSize: 32, fontWeight: '800', color: COLORS.primary },
  planPeriod: { fontSize: 14, marginLeft: 4 },
  featuresCol: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 14 },
  selectCircle: {
    position: 'absolute', top: SPACING.lg, right: SPACING.lg,
    width: 24, height: 24, borderRadius: RADIUS.full,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  selectCircleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  subscribeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 56, borderRadius: RADIUS.full, backgroundColor: COLORS.primary,
  },
  subscribeBtnText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  disclaimer: { fontSize: 12, textAlign: 'center', marginTop: SPACING.md },
});
