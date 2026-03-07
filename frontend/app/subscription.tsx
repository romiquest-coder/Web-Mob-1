import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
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
          success_url: 'https://expo-quest-build.preview.emergentagent.com/',
          cancel_url: 'https://expo-quest-build.preview.emergentagent.com/',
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

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={s.headerRow}>
          <TouchableOpacity testID="sub-close-btn" onPress={() => router.back()} style={s.closeBtn}>
            <Ionicons name="close" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        {/* Title */}
        <View style={s.titleSection}>
          <View style={s.crownCircle}>
            <Ionicons name="diamond" size={32} color={COLORS.accent} />
          </View>
          <Text style={s.title}>FoodQuest Premium</Text>
          <Text style={s.subtitle}>Unlock the full food discovery experience</Text>
        </View>

        {/* Plans */}
        <View style={s.plansRow}>
          {PLANS.map(plan => (
            <TouchableOpacity
              key={plan.id}
              testID={`plan-${plan.id}`}
              style={[
                s.planCard,
                selectedPlan === plan.id && s.planCardActive,
                plan.popular && s.planCardPopular,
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
                <Text style={s.planName}>{plan.name}</Text>
                <View style={s.priceRow}>
                  <Text style={s.planPrice}>{plan.price}</Text>
                  <Text style={s.planPeriod}>{plan.period}</Text>
                </View>
              </View>
              <View style={s.featuresCol}>
                {plan.features.map((f, i) => (
                  <View key={i} style={s.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                    <Text style={s.featureText}>{f}</Text>
                  </View>
                ))}
              </View>
              {/* Select indicator */}
              <View style={[s.selectCircle, selectedPlan === plan.id && s.selectCircleActive]}>
                {selectedPlan === plan.id && <Ionicons name="checkmark" size={14} color={COLORS.white} />}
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
          {loading ? <ActivityIndicator color={COLORS.white} /> : (
            <>
              <Ionicons name="flash" size={18} color={COLORS.white} />
              <Text style={s.subscribeBtnText}>
                Subscribe to {selectedPlan === 'pro' ? 'Pro' : 'Basic'}
              </Text>
            </>
          )}
        </TouchableOpacity>

        {/* Footer */}
        <Text style={s.disclaimer}>
          Cancel anytime. No long-term commitment. Powered by Stripe.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgDark },
  scroll: { paddingHorizontal: SPACING.md, paddingBottom: SPACING.xxl },
  headerRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingVertical: SPACING.sm },
  closeBtn: { width: 40, height: 40, borderRadius: RADIUS.full, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  titleSection: { alignItems: 'center', marginVertical: SPACING.xl },
  crownCircle: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: 'rgba(244,196,48,0.15)',
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
  },
  title: { fontSize: 28, ...FONT.bold, color: COLORS.white },
  subtitle: { fontSize: 15, color: COLORS.gray400, marginTop: 4 },

  plansRow: { gap: SPACING.md, marginBottom: SPACING.lg },
  planCard: {
    backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xxl,
    padding: SPACING.lg, borderWidth: 2, borderColor: 'transparent',
  },
  planCardActive: { borderColor: COLORS.primary },
  planCardPopular: { },
  popularBadge: {
    alignSelf: 'flex-start', backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full, paddingHorizontal: 12, paddingVertical: 4, marginBottom: SPACING.sm,
  },
  popularText: { fontSize: 11, ...FONT.bold, color: COLORS.white },
  planHeader: { marginBottom: SPACING.md },
  planName: { fontSize: 20, ...FONT.bold, color: COLORS.white },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  planPrice: { fontSize: 32, ...FONT.extrabold, color: COLORS.primary },
  planPeriod: { fontSize: 14, color: COLORS.gray400, marginLeft: 4 },
  featuresCol: { gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  featureText: { fontSize: 14, color: COLORS.gray300 },
  selectCircle: {
    position: 'absolute', top: SPACING.lg, right: SPACING.lg,
    width: 24, height: 24, borderRadius: RADIUS.full,
    borderWidth: 2, borderColor: COLORS.gray600, alignItems: 'center', justifyContent: 'center',
  },
  selectCircleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  subscribeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 56, borderRadius: RADIUS.full, backgroundColor: COLORS.primary,
  },
  subscribeBtnText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  disclaimer: { fontSize: 12, color: COLORS.gray500, textAlign: 'center', marginTop: SPACING.md },
});
