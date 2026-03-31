import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Dimensions, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, Sparkles, ChevronDown, Sun, Moon, Bell } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { C, T, S, themeColors, FALLBACK_IMG, API_URL } from '../../src/constants/theme';

const { width: W } = Dimensions.get('window');

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80',
  'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=1200&q=80',
];

const HIDDEN_GEMS = [
  { name: 'Vegan Gems', gradient: ['#F472B6', '#FF6B35'] },
  { name: 'Late-Night Spots', gradient: ['#8B5CF6', '#3B82F6'] },
  { name: 'Hole-in-the-Wall', gradient: ['#10B981', '#06B6D4'] },
  { name: 'Dessert Havens', gradient: ['#F59E0B', '#EF4444'] },
  { name: 'Brunch Spots', gradient: ['#F4C430', '#FF6B35'] },
];

function PostCard({ item, tc }: { item: any; tc: any }) {
  const img = item.image_url || item.image || FALLBACK_IMG;
  return (
    <View style={[s.postCard, { backgroundColor: tc.card }]}>
      <Image source={{ uri: img }} style={s.postImg} />
      <View style={s.postBody}>
        <Text style={[s.postTitle, { color: tc.text }]} numberOfLines={1}>{item.caption || item.dish_name || 'Food Post'}</Text>
        <Text style={[s.postSub, { color: tc.textMuted }]} numberOfLines={1}>{item.location || item.restaurant || ''}</Text>
      </View>
    </View>
  );
}

function QuestCard({ quest, tc }: { quest: any; tc: any }) {
  return (
    <View style={s.questCard}>
      <View style={[s.questBadge, { backgroundColor: quest.type === 'quest' ? C.error : quest.type === 'ai_pick' ? C.primary : C.success }]}>
        <Text style={s.questBadgeText}>{quest.type === 'quest' ? 'Quest' : quest.type === 'ai_pick' ? 'AI Pick' : 'Challenge'}</Text>
      </View>
      <Text style={s.questTitle} numberOfLines={2}>{quest.title || quest.question || 'Daily Quest'}</Text>
      <Text style={s.questDesc} numberOfLines={2}>{quest.description || ''}</Text>
      <View style={s.questActions}>
        <TouchableOpacity style={s.questCta}><Sparkles size={14} color="#FFF" /><Text style={s.questCtaText}>Verify & Repost</Text></TouchableOpacity>
      </View>
    </View>
  );
}

export default function FeedScreen() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const tc = themeColors(isDark);
  const [city, setCity] = useState('New York');
  const [mode, setMode] = useState('dine-out');
  const [feed, setFeed] = useState<any[]>([]);
  const [quests, setQuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [feedRes, questRes] = await Promise.all([
        apiFetch('/api/home/foodie-feed', { method: 'POST', body: JSON.stringify({ location: city }) }),
        fetch(`${API_URL}/api/quests/daily?city=${encodeURIComponent(city)}`),
      ]);
      if (feedRes.ok) { const d = await feedRes.json(); setFeed(d.posts || d.feed || []); }
      if (questRes.ok) { const d = await questRes.json(); setQuests(d.quests || []); }
    } catch {} finally { setLoading(false); }
  }, [city]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* HERO */}
        <View style={s.hero}>
          <Image source={{ uri: HERO_IMAGES[0] }} style={s.heroImg} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={s.heroOverlay} />
          <View style={s.heroContent}>
            <View style={s.heroAccent} />
            <Text style={s.heroTitle}>Find Your Table{' '}<Text style={{ color: C.secondary }}>in {city}</Text></Text>
            <Text style={s.heroSub}>Discover great food people love. Build your food journey.</Text>
            <TouchableOpacity onPress={() => router.push('/surprise')}>
              <Text style={s.heroLink}><Text style={{ color: C.secondary }}>✨ Surprise Me — Let AI Suggest</Text></Text>
            </TouchableOpacity>
          </View>

          {/* Comfort Mode Picker */}
          <View style={s.comfortCard}>
            <View style={s.comfortRow}>
              <TouchableOpacity style={[s.modeBtn, mode === 'dine-out' && s.modeBtnActive]}>
                <Text style={[s.modeBtnText, mode === 'dine-out' && s.modeBtnTextActive]}>🍽 Dine Out</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.modeBtn, mode === 'order-in' && s.modeBtnActive]} onPress={() => setMode('order-in')}>
                <Text style={[s.modeBtnText, mode === 'order-in' && s.modeBtnTextActive]}>📦 Order In</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[s.modeBtn, mode === 'prepare-it' && s.modeBtnActive]} onPress={() => setMode('prepare-it')}>
                <Text style={[s.modeBtnText, mode === 'prepare-it' && s.modeBtnTextActive]}>🍳 Prepare It</Text>
              </TouchableOpacity>
            </View>
            <View style={s.comfortRow2}>
              <TouchableOpacity style={s.locationBtn}><MapPin size={14} color={C.primary} /><Text style={s.locationBtnText}>📍 {city}</Text></TouchableOpacity>
              <View style={{ flex: 1 }} />
              <TouchableOpacity style={s.discoverBtn} onPress={() => router.push('/recommendations')}>
                <LinearGradient colors={C.gradient} style={s.gradientBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={s.gradientBtnText}>Discover</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Location Banner */}
        <View style={[s.locBanner, { backgroundColor: tc.warm }]}>
          <MapPin size={18} color={C.primary} />
          <Text style={[s.locBannerText, { color: tc.text }]}>Set your location for personalized discoveries</Text>
        </View>

        {/* Foodie Feed */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View><Text style={[s.sectionTitle, { color: tc.text }]}>Foodie Feed</Text><Text style={[s.sectionSub, { color: tc.textMuted }]}>What foodies are eating now</Text></View>
            <TouchableOpacity><Text style={s.seeAll}>See All &gt;</Text></TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color={C.primary} style={{ paddingVertical: 40 }} /> : (
            <FlatList data={feed.slice(0, 10)} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.post_id || `feed-${i}`}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
              renderItem={({ item }) => <PostCard item={item} tc={tc} />}
              ListEmptyComponent={<Text style={[s.emptyText, { color: tc.textMuted }]}>No posts yet</Text>}
            />
          )}
        </View>

        {/* AI Daily Quests */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View><Text style={[s.sectionTitle, { color: tc.text }]}>AI Daily Quests</Text><Text style={[s.sectionSub, { color: tc.textMuted }]}>Daily food challenges & AI picks</Text></View>
            <TouchableOpacity><Text style={s.seeAll}>See All &gt;</Text></TouchableOpacity>
          </View>
          <FlatList data={quests.slice(0, 5)} horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.quest_id || `quest-${i}`}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => <QuestCard quest={item} tc={tc} />}
            ListEmptyComponent={<Text style={[s.emptyText, { color: tc.textMuted }]}>No quests today</Text>}
          />
        </View>

        {/* Hidden Gems */}
        <View style={s.section}>
          <View style={s.sectionHeader}>
            <View><Text style={[s.sectionTitle, { color: tc.text }]}>Hidden Gems</Text><Text style={[s.sectionSub, { color: tc.textMuted }]}>AI-curated niche picks you might love</Text></View>
          </View>
          <FlatList data={HIDDEN_GEMS} horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.name}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => (
              <TouchableOpacity style={s.gemCard}>
                <LinearGradient colors={item.gradient as any} style={s.gemGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Text style={s.gemName}>{item.name}</Text>
                  <Text style={s.gemExplore}>Explore</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  hero: { position: 'relative', minHeight: 360 },
  heroImg: { width: '100%', height: 360, position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject },
  heroContent: { padding: 20, paddingTop: 40 },
  heroAccent: { width: 4, height: 64, backgroundColor: C.primary, borderRadius: 2, marginBottom: 12 },
  heroTitle: { fontSize: 32, fontWeight: '800', color: '#FFF', lineHeight: 38 },
  heroSub: { fontSize: 15, color: 'rgba(255,255,255,0.8)', marginTop: 8, lineHeight: 22 },
  heroLink: { marginTop: 12, fontSize: 15, fontWeight: '600' },
  comfortCard: { margin: 16, marginTop: -20, backgroundColor: 'rgba(26,26,26,0.9)', borderRadius: 16, padding: 16, gap: 12 },
  comfortRow: { flexDirection: 'row', gap: 8 },
  modeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  modeBtnActive: { backgroundColor: '#333' },
  modeBtnText: { fontSize: 13, color: 'rgba(255,255,255,0.6)', fontWeight: '600' },
  modeBtnTextActive: { color: '#FFF' },
  comfortRow2: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)' },
  locationBtnText: { fontSize: 13, color: '#FFF', fontWeight: '500' },
  discoverBtn: { borderRadius: 12, overflow: 'hidden' },
  gradientBtn: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12 },
  gradientBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  locBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, padding: 14, borderRadius: 16 },
  locBannerText: { fontSize: 14, flex: 1 },
  section: { marginTop: 24 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 16, marginBottom: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionSub: { fontSize: 14, marginTop: 2 },
  seeAll: { fontSize: 14, color: C.primary, fontWeight: '600' },
  emptyText: { fontSize: 14, paddingHorizontal: 16, paddingVertical: 20 },
  postCard: { width: 200, borderRadius: 16, overflow: 'hidden' },
  postImg: { width: 200, height: 140 },
  postBody: { padding: 10, gap: 2 },
  postTitle: { fontSize: 14, fontWeight: '700' },
  postSub: { fontSize: 12 },
  questCard: { width: 280, backgroundColor: '#2D3748', borderRadius: 16, padding: 16, gap: 8 },
  questBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  questBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  questTitle: { fontSize: 17, fontWeight: '700', color: '#FFF' },
  questDesc: { fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 18 },
  questActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  questCta: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.success, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  questCtaText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  gemCard: { borderRadius: 16, overflow: 'hidden' },
  gemGradient: { width: 180, height: 100, justifyContent: 'center', alignItems: 'center', borderRadius: 16, gap: 4 },
  gemName: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  gemExplore: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
});
