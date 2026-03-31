import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Share2, RefreshCw, Fingerprint } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors } from '../src/constants/theme';
import LoadingScreen from '../src/components/ui/LoadingScreen';

const { width: W } = Dimensions.get('window');

function ScoreBar({ label, score, color, tc }: any) {
  return (
    <View style={s.scoreRow}>
      <Text style={[s.scoreLabel, { color: tc.text }]}>{label}</Text>
      <View style={[s.scoreBarBg, { backgroundColor: tc.surface }]}>
        <LinearGradient colors={[color, C.primary]} style={[s.scoreBarFill, { width: `${Math.min(score, 100)}%` }]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
      </View>
      <Text style={[s.scoreVal, { color: C.primary }]}>{score}</Text>
    </View>
  );
}

export default function TasteDnaScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => { fetchProfile(); }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try { const r = await apiFetch('/api/activity/taste-profile'); if (r.ok) setProfile(await r.json()); } catch {} finally { setLoading(false); }
  };

  const regenerate = async () => {
    setRegenerating(true);
    try { const r = await apiFetch('/api/activity/taste-profile'); if (r.ok) setProfile(await r.json()); } catch {} finally { setRegenerating(false); }
  };

  if (loading) return <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]}><LoadingScreen message="Analyzing your taste DNA..." dark={isDark} /></SafeAreaView>;

  const dna = profile?.taste_dna || profile || {};
  const scores = dna.foodie_scores || {};
  const cuisines = dna.cuisine_breakdown || [];
  const traits = dna.top_traits || [];

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>Your Taste DNA</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={regenerate} disabled={regenerating} style={s.regenBtn}>
          {regenerating ? <ActivityIndicator size="small" color={C.primary} /> : <><RefreshCw size={16} color={C.primary} /><Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>Regenerate</Text></>}
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Hero */}
        <LinearGradient colors={['#1a1a1a', '#0f0f0f']} style={s.dnaHero}>
          <LinearGradient colors={C.gradient} style={s.dnaIcon}><Fingerprint size={32} color="#FFF" /></LinearGradient>
          <Text style={s.dnaTitle}>{dna.personality_title || 'The Adventurous Explorer'}</Text>
          <Text style={s.dnaSub}>{dna.personality_subtitle || 'You love discovering new flavors'}</Text>
          <View style={s.dnaRow}>
            <View style={s.dnaChip}><Text style={s.dnaChipLabel}>Spirit Dish</Text><Text style={s.dnaChipVal}>{dna.spirit_dish || '🍜 Ramen'}</Text></View>
            <View style={s.dnaChip}><Text style={s.dnaChipLabel}>Food Motto</Text><Text style={s.dnaChipVal}>{dna.food_motto || 'Life is short, eat well'}</Text></View>
          </View>
        </LinearGradient>

        {/* Foodie Scores */}
        <View style={[s.section, { backgroundColor: tc.card }]}>
          <Text style={[s.sectionTitle, { color: tc.text }]}>Foodie Scores</Text>
          {Object.entries(scores).map(([key, val]) => <ScoreBar key={key} label={key.replace(/_/g, ' ')} score={val as number} color={C.secondary} tc={tc} />)}
          {Object.keys(scores).length === 0 && <Text style={{ color: tc.textMuted, textAlign: 'center', padding: 20 }}>Interact more to build your scores!</Text>}
        </View>

        {/* Cuisine Breakdown */}
        {cuisines.length > 0 && (
          <View style={[s.section, { backgroundColor: tc.card }]}>
            <Text style={[s.sectionTitle, { color: tc.text }]}>Cuisine Breakdown</Text>
            {cuisines.map((c: any, i: number) => (
              <View key={i} style={s.cuisineRow}>
                <Text style={{ fontSize: 20 }}>{c.emoji || '🍽'}</Text>
                <Text style={[{ flex: 1, fontSize: 14, fontWeight: '600' }, { color: tc.text }]}>{c.name}</Text>
                <View style={[s.cuisineBarBg, { backgroundColor: tc.surface }]}>
                  <View style={[s.cuisineBarFill, { width: `${c.percentage || 0}%` }]} />
                </View>
                <Text style={{ color: C.primary, fontSize: 13, fontWeight: '700' }}>{c.percentage}%</Text>
              </View>
            ))}
          </View>
        )}

        {/* Top Traits */}
        {traits.length > 0 && (
          <View style={[s.section, { backgroundColor: tc.card }]}>
            <Text style={[s.sectionTitle, { color: tc.text }]}>Top Traits</Text>
            {traits.map((t: string, i: number) => (
              <View key={i} style={[s.traitRow, { borderBottomColor: tc.borderSubtle }]}>
                <View style={[s.traitNum, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF7ED' }]}><Text style={{ color: C.primary, fontWeight: '700' }}>{i + 1}</Text></View>
                <Text style={[{ flex: 1, fontSize: 14 }, { color: tc.text }]}>{t}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Share Button */}
        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <TouchableOpacity>
            <LinearGradient colors={C.gradient} style={s.shareBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Share2 size={18} color="#FFF" /><Text style={s.shareBtnText}>Share Your Taste DNA</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  regenBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dnaHero: { padding: 24, alignItems: 'center', gap: 12 },
  dnaIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  dnaTitle: { fontSize: 24, fontWeight: '800', color: '#FFF', textAlign: 'center' },
  dnaSub: { fontSize: 15, color: 'rgba(255,255,255,0.7)', textAlign: 'center' },
  dnaRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  dnaChip: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: 12, alignItems: 'center', gap: 4 },
  dnaChipLabel: { fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: '600' },
  dnaChipVal: { fontSize: 14, color: '#FFF', fontWeight: '700', textAlign: 'center' },
  section: { marginHorizontal: 16, marginTop: 16, borderRadius: 16, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  scoreLabel: { width: 100, fontSize: 13, fontWeight: '500', textTransform: 'capitalize' },
  scoreBarBg: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  scoreBarFill: { height: 8, borderRadius: 4 },
  scoreVal: { width: 30, textAlign: 'right', fontSize: 14, fontWeight: '700' },
  cuisineRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cuisineBarBg: { width: 80, height: 6, borderRadius: 3, overflow: 'hidden' },
  cuisineBarFill: { height: 6, borderRadius: 3, backgroundColor: C.primary },
  traitRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  traitNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12 },
  shareBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
