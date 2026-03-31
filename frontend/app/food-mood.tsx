import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Dimensions, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Share2, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors, FALLBACK_IMG } from '../src/constants/theme';

const { width: W } = Dimensions.get('window');

const VIBES = [
  { emoji: '🌍', label: 'Adventurous' }, { emoji: '☕', label: 'Cozy' },
  { emoji: '⚡', label: 'Energetic' }, { emoji: '❤️', label: 'Romantic' },
  { emoji: '🏠', label: 'Nostalgic' }, { emoji: '🥦', label: 'Healthy' },
  { emoji: '🍰', label: 'Indulgent' }, { emoji: '🎉', label: 'Social' },
];

const CRAVINGS = [
  { emoji: '🌶️', label: 'Spicy' }, { emoji: '🍬', label: 'Sweet' },
  { emoji: '🧂', label: 'Savory' }, { emoji: '🥗', label: 'Fresh' },
  { emoji: '🧀', label: 'Rich' }, { emoji: '🍃', label: 'Light' },
  { emoji: '🥜', label: 'Crunchy' }, { emoji: '🍜', label: 'Comfort' },
];

export default function FoodMoodScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedVibe, setSelectedVibe] = useState('');
  const [selectedCraving, setSelectedCraving] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const generateMood = async () => {
    setLoading(true);
    try {
      const r = await apiFetch('/api/food-mood', { method: 'POST', body: JSON.stringify({ vibe: selectedVibe, craving: selectedCraving }) });
      if (r.ok) { setResult(await r.json()); setStep(3); }
    } catch {} finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => step > 1 ? setStep((step - 1) as 1 | 2) : router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>✨ Food Mood Quiz</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ color: tc.textMuted, fontSize: 13 }}>Step {step}/3</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        {step === 1 && (
          <>
            <Text style={[s.stepTitle, { color: tc.text }]}>How are you feeling?</Text>
            <Text style={[s.stepSub, { color: tc.textMuted }]}>Pick a vibe that matches your mood</Text>
            <View style={s.grid}>
              {[0, 1, 2, 3].map(row => (
                <View key={row} style={s.gridRow}>
                  {VIBES.slice(row * 2, row * 2 + 2).map(v => (
                    <TouchableOpacity key={v.label} style={[s.gridItem, { backgroundColor: tc.card, borderColor: selectedVibe === v.label ? C.primary : (isDark ? tc.borderSubtle : '#D1D5DB') }, selectedVibe === v.label && s.gridItemActive]} onPress={() => setSelectedVibe(v.label)}>
                      <Text style={s.gridEmoji}>{v.emoji}</Text>
                      <Text style={[s.gridLabel, { color: tc.text }]}>{v.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
            <TouchableOpacity style={[s.nextBtn, !selectedVibe && { opacity: 0.4 }]} onPress={() => selectedVibe && setStep(2)} disabled={!selectedVibe}>
              <LinearGradient colors={C.gradient} style={s.nextBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={s.nextBtnText}>Next</Text></LinearGradient>
            </TouchableOpacity>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={[s.stepTitle, { color: tc.text }]}>What are you craving?</Text>
            <Text style={[s.stepSub, { color: tc.textMuted }]}>Pick a flavor profile</Text>
            <View style={s.grid}>
              {[0, 1, 2, 3].map(row => (
                <View key={row} style={s.gridRow}>
                  {CRAVINGS.slice(row * 2, row * 2 + 2).map(c => (
                    <TouchableOpacity key={c.label} style={[s.gridItem, { backgroundColor: tc.card, borderColor: selectedCraving === c.label ? C.primary : (isDark ? tc.borderSubtle : '#D1D5DB') }, selectedCraving === c.label && s.gridItemActive]} onPress={() => setSelectedCraving(c.label)}>
                      <Text style={s.gridEmoji}>{c.emoji}</Text>
                      <Text style={[s.gridLabel, { color: tc.text }]}>{c.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}
            </View>
            <TouchableOpacity style={[s.nextBtn, !selectedCraving && { opacity: 0.4 }]} onPress={() => { if (selectedCraving) generateMood(); }} disabled={!selectedCraving || loading}>
              <LinearGradient colors={C.gradient} style={s.nextBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                {loading ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={s.nextBtnText}>Discover My Mood</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </>
        )}

        {step === 3 && result && (
          <View style={s.resultWrap}>
            <Text style={s.resultEmoji}>{result.emoji || '🌟'}</Text>
            <Text style={[s.resultTitle, { color: tc.text }]}>{result.mood_title || result.title || 'The Comfort Seeker'}</Text>
            <Text style={[s.resultDesc, { color: tc.textSec }]}>{result.description || 'AI-curated mood based on your picks'}</Text>
            {(result.recommendations || []).map((rec: any, i: number) => (
              <View key={i} style={[s.recCard, { backgroundColor: tc.card }]}>
                <Image source={{ uri: rec.image || FALLBACK_IMG }} style={s.recImg} />
                <View style={s.recBody}>
                  <Text style={[s.recName, { color: tc.text }]} numberOfLines={1}>{rec.name || rec.dish_name}</Text>
                  <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{rec.restaurant || rec.venue_name}</Text>
                </View>
              </View>
            ))}
            <TouchableOpacity style={s.shareBtn}>
              <LinearGradient colors={C.gradient} style={s.shareBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                <Share2 size={18} color="#FFF" /><Text style={s.shareBtnText}>Share My Food Mood</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  content: { padding: 24, gap: 16, paddingBottom: 100 },
  stepTitle: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  stepSub: { fontSize: 15, textAlign: 'center' },
  grid: { gap: 12, marginTop: 8 },
  gridRow: { flexDirection: 'row', gap: 12, justifyContent: 'center', height: 100 },
  gridItem: { flex: 1, maxWidth: 170, height: 100, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' },
  gridItemActive: { borderColor: C.primary, transform: [{ scale: 1.02 }] },
  gridEmoji: { fontSize: 36 },
  gridLabel: { fontSize: 16, fontWeight: '600' },
  nextBtn: { marginTop: 16, borderRadius: 12, overflow: 'hidden' },
  nextBtnGrad: { paddingVertical: 14, alignItems: 'center', borderRadius: 12 },
  nextBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  resultWrap: { alignItems: 'center', gap: 16 },
  resultEmoji: { fontSize: 60 },
  resultTitle: { fontSize: 26, fontWeight: '800', textAlign: 'center' },
  resultDesc: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  recCard: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', width: '100%' },
  recImg: { width: 80, height: 80 },
  recBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  recName: { fontSize: 15, fontWeight: '700' },
  shareBtn: { borderRadius: 12, overflow: 'hidden', width: '100%', marginTop: 8 },
  shareBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  shareBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
