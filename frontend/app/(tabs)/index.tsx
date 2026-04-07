import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Image,
  ActivityIndicator, Dimensions, FlatList, Modal, Animated, Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, ChevronDown, Sparkles, Lock, Dice3 } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import { usePrefetch } from '../../src/contexts/PrefetchContext';
import { apiFetch } from '../../src/utils/api';
import { C, T, S, themeColors, FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import LoadingScreen from '../../src/components/ui/LoadingScreen';
import { SkeletonList } from '../../src/components/ui/SkeletonCard';
import FadeInView from '../../src/components/ui/FadeInView';

const { width: W } = Dimensions.get('window');

const HERO_CTAS = [
  { line1: 'Find Your Table', line2Prefix: 'in ', line2UseCity: true, accent: '#FF6B35' },
  { line1: 'Order Delivered', line2Prefix: '', line2Text: 'to your door', line2UseCity: false, accent: '#8B5CF6' },
  { line1: 'Cook Tonight', line2Prefix: '', line2Text: 'at home', line2UseCity: false, accent: '#10B981' },
];

const VIBE_OPTIONS = [
  { value: '', label: 'Any Vibe' },
  { value: 'romantic', label: 'Romantic' },
  { value: 'casual', label: 'Casual' },
  { value: 'family', label: 'Family' },
  { value: 'trendy', label: 'Trendy' },
  { value: 'cozy', label: 'Cozy' },
];

const CUISINE_OPTIONS = [
  { value: '', label: 'Any Cuisine' },
  { value: 'italian', label: 'Italian' },
  { value: 'japanese', label: 'Japanese' },
  { value: 'mexican', label: 'Mexican' },
  { value: 'indian', label: 'Indian' },
  { value: 'chinese', label: 'Chinese' },
  { value: 'thai', label: 'Thai' },
  { value: 'mediterranean', label: 'Mediterranean' },
];

const DIET_OPTIONS = [
  { value: '', label: 'Any Diet' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten-free', label: 'Gluten Free' },
  { value: 'keto', label: 'Keto' },
  { value: 'halal', label: 'Halal' },
];

const MODE_OPTIONS = [
  { value: 'order-in', label: 'Order In' },
  { value: 'dine-out', label: 'Dine Out' },
  { value: 'prepare-it', label: 'Prepare It' },
];

const HIDDEN_GEMS = [
  { name: 'Vegan Gems', gradient: ['#F472B6', '#FF6B35'] as [string, string] },
  { name: 'Late-Night Spots', gradient: ['#8B5CF6', '#3B82F6'] as [string, string] },
  { name: 'Hole-in-the-Wall', gradient: ['#10B981', '#06B6D4'] as [string, string] },
  { name: 'Dessert Havens', gradient: ['#F59E0B', '#EF4444'] as [string, string] },
  { name: 'Brunch Spots', gradient: ['#F4C430', '#FF6B35'] as [string, string] },
];

/* ── Inline Dropdown ── */
function InlineDropdown({ label, options, value, onSelect }: {
  label: string; options: { value: string; label: string }[];
  value: string; onSelect: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find(o => o.value === value);
  return (
    <>
      <TouchableOpacity style={st.ddTrigger} onPress={() => setOpen(true)} activeOpacity={0.7}>
        <Text style={st.ddTriggerText}>{selected?.label || label}</Text>
        <ChevronDown size={13} color="rgba(255,255,255,0.7)" />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <TouchableOpacity style={st.ddOverlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={st.ddMenu}>
            <Text style={st.ddMenuTitle}>{label}</Text>
            {options.map(opt => {
              const active = value === opt.value;
              return (
                <TouchableOpacity key={opt.value} style={[st.ddItem, active && st.ddItemActive]}
                  onPress={() => { onSelect(opt.value); setOpen(false); }}>
                  <Text style={[st.ddItemText, active && st.ddItemTextActive]}>{opt.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

/* ── Post Card ── */
function PostCard({ item, tc }: { item: any; tc: any }) {
  const img = item.image_url || item.image || FALLBACK_IMG;
  return (
    <View style={[st.postCard, { backgroundColor: tc.card }]}>
      <Image source={{ uri: img }} style={st.postImg} />
      <View style={st.postBody}>
        <Text style={[st.postTitle, { color: tc.text }]} numberOfLines={1}>
          {item.caption || item.dish_name || 'Food Post'}
        </Text>
        <Text style={[st.postSub, { color: tc.textMuted }]} numberOfLines={1}>
          {item.location || item.restaurant || ''}
        </Text>
      </View>
    </View>
  );
}

/* ── Quest Card ── */
function QuestCard({ quest, tc }: { quest: any; tc: any }) {
  return (
    <View style={st.questCard}>
      <View style={[st.questBadge, {
        backgroundColor: quest.type === 'quest' ? C.error : quest.type === 'ai_pick' ? C.primary : C.success,
      }]}>
        <Text style={st.questBadgeText}>
          {quest.type === 'quest' ? 'Quest' : quest.type === 'ai_pick' ? 'AI Pick' : 'Challenge'}
        </Text>
      </View>
      <Text style={st.questTitle} numberOfLines={2}>{quest.title || quest.question || 'Daily Quest'}</Text>
      <Text style={st.questDesc} numberOfLines={2}>{quest.description || ''}</Text>
      <View style={st.questActions}>
        <TouchableOpacity style={st.questCta}>
          <Sparkles size={14} color="#FFF" />
          <Text style={st.questCtaText}>Verify & Repost</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ════════════════════════════════════════ */
/*           MAIN FEED SCREEN              */
/* ════════════════════════════════════════ */
export default function FeedScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const { user } = useAuth();
  const { getCached, setCached, prefetchForLocation } = usePrefetch();
  const tc = themeColors(isDark);

  const [city, setCity] = useState('Sydney, Australia');
  const [mode, setMode] = useState('dine-out');
  const [vibe, setVibe] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [diet, setDiet] = useState('');

  // ── Animated Hero CTA ──
  const [ctaIdx, setCtaIdx] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const accentWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(accentWidth, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const interval = setInterval(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: -18, duration: 350, useNativeDriver: true }),
      ]).start(() => {
        setCtaIdx(prev => (prev + 1) % HERO_CTAS.length);
        slideAnim.setValue(18);
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(slideAnim, { toValue: 0, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
      });
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const currentCta = HERO_CTAS[ctaIdx];
  const ctaLine2 = currentCta.line2UseCity ? `${currentCta.line2Prefix}${city.split(',')[0]}` : currentCta.line2Text;

  const [feed, setFeed] = useState<any[]>([]);
  const [quests, setQuests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    // Try cache first for instant load
    const cachedFeed = getCached(`home-feed:${city}`);
    const cachedQuests = getCached(`quests:${city}`);
    if (cachedFeed || cachedQuests) {
      if (cachedFeed) {
        const posts = cachedFeed.posts || cachedFeed.feed || [];
        setFeed(posts);
      }
      if (cachedQuests) {
        setQuests(cachedQuests.quests || []);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [feedRes, questRes] = await Promise.all([
        apiFetch('/api/home/foodie-feed', {
          method: 'POST',
          body: JSON.stringify({ location: city }),
        }),
        fetch(`${API_URL}/api/quests/daily?city=${encodeURIComponent(city)}`),
      ]);
      if (feedRes.ok) {
        const d = await feedRes.json();
        const posts = d.posts || d.feed || [];
        setFeed(posts);
        setCached(`home-feed:${city}`, d);
      }
      if (questRes.ok) {
        const d = await questRes.json();
        setQuests(d.quests || []);
        setCached(`quests:${city}`, d);
      }
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [city, getCached, setCached]);

  // Prefetch all pages when city changes
  useEffect(() => {
    prefetchForLocation(city);
  }, [city, prefetchForLocation]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <SafeAreaView style={[st.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* ═══ HERO SECTION ═══ */}
        <View style={[st.hero, { backgroundColor: isDark ? '#0A0A0A' : '#111111' }]}>
          {/* Subtle gradient accent */}
          <LinearGradient
            colors={[`${currentCta.accent}18`, 'transparent']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Animated Hero CTA Text */}
          <View style={st.heroContent}>
            <Animated.View style={[st.heroTextRow, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
              <Animated.View style={[st.heroAccent, { backgroundColor: currentCta.accent, transform: [{ scaleY: accentWidth }] }]} />
              <View style={st.heroTextBlock}>
                <Text style={st.heroLine1}>{currentCta.line1}</Text>
                <Text style={[st.heroLine2, { color: currentCta.accent }]}>{ctaLine2}</Text>
              </View>
            </Animated.View>
            <TouchableOpacity onPress={() => router.push('/surprise')} activeOpacity={0.8}>
              <LinearGradient
                colors={['rgba(255,107,53,0.18)', 'rgba(139,92,246,0.18)']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={st.aiBox}
              >
                <View style={st.aiBoxInner}>
                  <View style={st.aiIconWrap}>
                    <Dice3 size={18} color={C.secondary} />
                  </View>
                  <Text style={st.aiBoxText}>
                    Surprise Me — <Text style={st.aiBoxHighlight}>Let AI Suggest</Text>
                  </Text>
                  <Sparkles size={14} color={C.secondary} style={{ opacity: 0.7 }} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* ═══ SEARCH / FILTER PANEL ═══ */}
          <View style={st.searchPanel}>
            {/* Row 1: Mode + Location */}
            <View style={st.panelRow1}>
              <View style={st.modeLocationRow}>
                <Dice3 size={15} color="rgba(180,160,220,0.8)" />
                <InlineDropdown
                  label="Mode"
                  options={MODE_OPTIONS}
                  value={mode}
                  onSelect={setMode}
                />
                <Text style={st.dotSep}>·</Text>
                <MapPin size={15} color={C.primary} />
                <Text style={st.locationText} numberOfLines={1}>{city}</Text>
              </View>
            </View>

            {/* Divider line */}
            <View style={st.panelHLine} />

            {/* Row 2: Refine + Vibe + Promote + Discover */}
            <View style={st.panelRow2}>
              <Text style={st.refineLabel}>Refine:</Text>
              <InlineDropdown label="Vibe" options={VIBE_OPTIONS} value={vibe} onSelect={setVibe} />
              <View style={st.row2Buttons}>
                <TouchableOpacity style={st.promoteBtn} activeOpacity={0.7}>
                  <Lock size={12} color={C.secondary} />
                  <Text style={st.promoteBtnText}>Promote</Text>
                </TouchableOpacity>
                <TouchableOpacity style={st.discoverBtnWrap} onPress={() => router.push(`/recommendations?comfort=${mode}&location=${encodeURIComponent(city)}`)} activeOpacity={0.8}>
                  <LinearGradient colors={C.gradient} style={st.discoverBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                    <Sparkles size={12} color="#FFF" />
                    <Text style={st.discoverBtnText}>Discover</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>

            {/* Row 3: Cuisine + Diet */}
            <View style={st.panelRow3}>
              <InlineDropdown label="Cuisine" options={CUISINE_OPTIONS} value={cuisine} onSelect={setCuisine} />
              <Text style={st.dotSep}>·</Text>
              <InlineDropdown label="Diet" options={DIET_OPTIONS} value={diet} onSelect={setDiet} />
            </View>
          </View>
        </View>

        {/* ═══ FOODIE FEED ═══ */}
        <View style={st.section}>
          <View style={st.sectionHeader}>
            <View>
              <Text style={[st.sectionTitle, { color: tc.text }]}>Foodie Feed</Text>
              <Text style={[st.sectionSub, { color: tc.textMuted }]}>What foodies are eating now</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/foodie-feed')}>
              <Text style={st.seeAll}>See All &gt;</Text>
            </TouchableOpacity>
          </View>
          {loading ? (
            <SkeletonList count={2} dark={isDark} />
          ) : (
            <FlatList
              data={feed.slice(0, 10)}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.post_id || `feed-${i}`}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
              renderItem={({ item }) => <PostCard item={item} tc={tc} />}
              ListEmptyComponent={
                <Text style={[st.emptyText, { color: tc.textMuted }]}>No posts yet — be the first!</Text>
              }
            />
          )}
        </View>

        {/* ═══ AI DAILY QUESTS ═══ */}
        <View style={st.section}>
          <View style={st.sectionHeader}>
            <View>
              <Text style={[st.sectionTitle, { color: tc.text }]}>AI Daily Quests</Text>
              <Text style={[st.sectionSub, { color: tc.textMuted }]}>Daily food challenges & AI picks</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/quests')}>
              <Text style={st.seeAll}>See All &gt;</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={quests.slice(0, 5)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.quest_id || `quest-${i}`}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => <QuestCard quest={item} tc={tc} />}
            ListEmptyComponent={
              <Text style={[st.emptyText, { color: tc.textMuted }]}>No quests today</Text>
            }
          />
        </View>

        {/* ═══ HIDDEN GEMS ═══ */}
        <View style={st.section}>
          <View style={st.sectionHeader}>
            <View>
              <Text style={[st.sectionTitle, { color: tc.text }]}>Hidden Gems</Text>
              <Text style={[st.sectionSub, { color: tc.textMuted }]}>AI-curated niche picks you might love</Text>
            </View>
          </View>
          <FlatList
            data={HIDDEN_GEMS}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.name}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => (
              <TouchableOpacity style={st.gemCard} activeOpacity={0.8}>
                <LinearGradient colors={item.gradient} style={st.gemGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                  <Text style={st.gemName}>{item.name}</Text>
                  <Text style={st.gemExplore}>Explore →</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ════════════════════════════════════════ */
/*                 STYLES                  */
/* ════════════════════════════════════════ */
const st = StyleSheet.create({
  safe: { flex: 1 },

  /* ── Hero ── */
  hero: { position: 'relative', overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroImg: { width: '100%', height: 420, position: 'absolute', top: 0, left: 0 },
  heroContent: { paddingHorizontal: 22, paddingTop: 36, paddingBottom: 8, flexDirection: 'column' },
  heroTextRow: { flexDirection: 'row', alignItems: 'stretch', marginBottom: 18 },
  heroAccent: { width: 5, backgroundColor: C.primary, borderRadius: 3, marginRight: 14 },
  heroTextBlock: { flex: 1 },
  heroLine1: {
    fontSize: 34, fontWeight: '800', color: '#FFFFFF', lineHeight: 40,
    letterSpacing: -0.5,
  },
  heroLine2: {
    fontSize: 34, fontWeight: '800', color: C.secondary, lineHeight: 40,
    letterSpacing: -0.5,
  },
  aiBox: {
    borderRadius: 999, borderWidth: 1,
    borderColor: 'rgba(255,107,53,0.35)',
    overflow: 'hidden',
  },
  aiBoxInner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 10, paddingHorizontal: 16,
  },
  aiIconWrap: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(255,107,53,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  aiBoxText: {
    flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF',
  },
  aiBoxHighlight: {
    color: C.secondary, fontWeight: '700',
  },

  /* ── Search / Filter Panel ── */
  searchPanel: {
    marginHorizontal: 12,
    marginTop: 24,
    backgroundColor: 'rgba(30,30,30,0.55)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 0,
  },
  panelRow1: { marginBottom: 0 },
  modeLocationRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  dotSep: { fontSize: 16, color: 'rgba(255,255,255,0.3)', marginHorizontal: 2 },
  panelHLine: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 10,
  },
  panelDivider: {
    width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.15)', marginHorizontal: 4,
  },
  locationText: {
    fontSize: 14, color: '#FFFFFF', fontWeight: '500', flex: 1,
  },
  panelRow2: {
    flexDirection: 'row', alignItems: 'center',
    position: 'relative', minHeight: 36,
  },
  row2Buttons: {
    position: 'absolute', right: 0, top: 0, bottom: 0,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  refineLeftGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1,
  },
  refineRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap',
  },
  refineLabel: {
    fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.45)',
    marginRight: 2,
  },
  btnGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  panelRow3: {
    flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 8,
  },
  promoteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1.5, borderColor: 'rgba(200,170,80,0.5)',
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7,
  },
  promoteBtnText: {
    fontSize: 11, fontWeight: '700', color: C.secondary,
  },
  discoverBtnWrap: { borderRadius: 20, overflow: 'hidden' },
  discoverBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
  },
  discoverBtnText: { fontSize: 11, fontWeight: '700', color: '#FFF' },

  /* ── Inline Dropdown ── */
  ddTrigger: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 6, paddingHorizontal: 6,
  },
  ddTriggerText: {
    fontSize: 14, color: 'rgba(255,255,255,0.85)', fontWeight: '500',
  },
  ddOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center', alignItems: 'center', padding: 32,
  },
  ddMenu: {
    backgroundColor: '#1a1a1a', borderRadius: 20, width: '100%',
    paddingVertical: 12, maxHeight: 400,
  },
  ddMenuTitle: {
    fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.4)',
    textTransform: 'uppercase', letterSpacing: 1,
    paddingHorizontal: 20, paddingBottom: 8, marginBottom: 4,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  ddItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 20,
  },
  ddItemActive: { backgroundColor: 'rgba(255,107,53,0.12)' },
  ddItemText: { color: '#FFF', fontSize: 16 },
  ddItemTextActive: { color: C.primary, fontWeight: '600' },

  /* ── Sections ── */
  section: { marginTop: 24 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 16, marginBottom: 14,
  },
  sectionTitle: { fontSize: 20, fontWeight: '800' },
  sectionSub: { fontSize: 14, marginTop: 2 },
  seeAll: { fontSize: 14, color: C.primary, fontWeight: '600' },
  emptyText: { fontSize: 14, paddingHorizontal: 16, paddingVertical: 20 },

  /* ── Post Card ── */
  postCard: { width: 200, borderRadius: 16, overflow: 'hidden' },
  postImg: { width: 200, height: 140 },
  postBody: { padding: 10, gap: 2 },
  postTitle: { fontSize: 14, fontWeight: '700' },
  postSub: { fontSize: 12 },

  /* ── Quest Card ── */
  questCard: { width: 280, backgroundColor: '#2D3748', borderRadius: 16, padding: 16, gap: 8 },
  questBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  questBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  questTitle: { fontSize: 17, fontWeight: '700', color: '#FFF' },
  questDesc: { fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 18 },
  questActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  questCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.success, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
  },
  questCtaText: { fontSize: 13, fontWeight: '700', color: '#FFF' },

  /* ── Gem Cards ── */
  gemCard: { borderRadius: 16, overflow: 'hidden' },
  gemGradient: {
    width: 180, height: 100, justifyContent: 'center', alignItems: 'center',
    borderRadius: 16, gap: 4,
  },
  gemName: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  gemExplore: { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
});
