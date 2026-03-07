import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin, Lock, Sparkles, ChevronDown, Home as HomeIcon, UtensilsCrossed, ChefHat } from 'lucide-react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';
import { useAuth } from '../../src/contexts/AuthContext';
import SectionHeader from '../../src/components/layout/SectionHeader';
import RecommendationCard from '../../src/components/cards/RecommendationCard';
import QuestCard from '../../src/components/cards/QuestCard';
import FoodPostCard from '../../src/components/cards/FoodPostCard';
import EventCard from '../../src/components/cards/EventCard';
import { COLORS, API_URL, FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const DARK_BG = '#000000';
const GLASS_BG = 'rgba(0,0,0,0.75)';
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';

type FeedData = { restaurants: any[]; deals: any[]; events: any[] };

// Dynamic hero content based on comfort mode
const HERO_CONTENT = {
  'order-in': { title: 'Order Delivered', subtitle: 'to your door', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=1200&q=80' },
  'dine-out': { title: 'Discover', subtitle: 'local gems tonight', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80' },
  'prepare-it': { title: 'Cook Like a Chef', subtitle: 'at home tonight', image: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80' },
};

/* ── FoodQuest Logo SVG ── */
function FoodQuestLogo() {
  return (
    <View style={nav.logoBox}>
      <Svg width={36} height={36} viewBox="0 0 40 40">
        <Rect x="2" y="2" width="36" height="36" rx="8" stroke={PRIMARY} strokeWidth="2" fill="none" />
        <Circle cx="20" cy="16" r="8" stroke="#00CED1" strokeWidth="1.5" fill="none" />
        <Path d="M10 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M8 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M12 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M30 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M30 10C32 10 33 12 33 14C33 16 31 17 30 17" stroke="#FFD700" strokeWidth="1" fill="none" />
        <Path d="M35 5V11" stroke={PRIMARY} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M32 8H38" stroke={PRIMARY} strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/* ── Top Navigation Bar ── */
function TopNavBar() {
  return (
    <View style={nav.bar}>
      <View style={nav.logoRow}>
        <FoodQuestLogo />
        <Text style={nav.logoText}>
          <Text style={nav.logoFood}>Food</Text>
          <Text style={nav.logoQuest}>Quest</Text>
        </Text>
      </View>
      <TouchableOpacity style={nav.phoneBtn}>
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Rect x="5" y="2" width="14" height="20" rx="2" stroke={PRIMARY} strokeWidth="2" fill="none" />
        </Svg>
      </TouchableOpacity>
    </View>
  );
}

const nav = StyleSheet.create({
  bar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARK_BG,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoBox: { width: 40, height: 40 },
  logoText: { fontSize: 22, fontWeight: '700', marginLeft: 8 },
  logoFood: { color: PRIMARY },
  logoQuest: { color: ACCENT },
  phoneBtn: { padding: 4 },
});

/* ── Main Home Screen ── */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [feed, setFeed] = useState<FeedData>({ restaurants: [], deals: [], events: [] });
  const [foodiePosts, setFoodiePosts] = useState<any[]>([]);
  const [dailyQuest, setDailyQuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [comfort, setComfort] = useState<'order-in' | 'dine-out' | 'prepare-it'>('order-in');

  const fetchAll = useCallback(async () => {
    try {
      const [feedRes, foodieRes, questRes] = await Promise.allSettled([
        fetch(`${API_URL}/api/home/feed`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'New York', user_preferences: {} }) }),
        fetch(`${API_URL}/api/home/foodie-feed`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'New York' }) }),
        fetch(`${API_URL}/api/quests/daily?city=New%20York`),
      ]);
      if (feedRes.status === 'fulfilled' && feedRes.value.ok) setFeed(await feedRes.value.json());
      if (foodieRes.status === 'fulfilled' && foodieRes.value.ok) { const d = await foodieRes.value.json(); setFoodiePosts(d.posts || []); }
      if (questRes.status === 'fulfilled' && questRes.value.ok) setDailyQuest(await questRes.value.json());
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const heroContent = HERO_CONTENT[comfort];

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={styles.loadingText}>Loading your feed...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopNavBar />

      <ScrollView
        style={{ flex: 1, backgroundColor: DARK_BG }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={PRIMARY} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HERO SECTION ── */}
        <View style={styles.heroContainer}>
          <Image source={{ uri: heroContent.image }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroGradient} />
          <View style={styles.orangeBar} />
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>{heroContent.title}</Text>
            <Text style={styles.heroSubtitle}>{heroContent.subtitle}</Text>
            <TouchableOpacity testID="surprise-me-pill" style={styles.surpriseMe} onPress={() => router.push('/(tabs)/surprise')}>
              <Text style={styles.surpriseIcon}>🎲</Text>
              <Text style={styles.surpriseText}>Surprise Me — Let AI decide</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── DARK GLASS PANEL ── */}
        <View style={styles.glassPanelWrap}>
          <View style={styles.glassPanel}>
            {/* ROW 1: Mode Selector & Location */}
            <View style={styles.gpRow}>
              <TouchableOpacity style={styles.modeSelector} onPress={() => {
                const modes: ('order-in' | 'dine-out' | 'prepare-it')[] = ['order-in', 'dine-out', 'prepare-it'];
                const nextIdx = (modes.indexOf(comfort) + 1) % 3;
                setComfort(modes[nextIdx]);
              }}>
                {comfort === 'order-in' ? <HomeIcon size={16} color={PRIMARY} /> : comfort === 'dine-out' ? <UtensilsCrossed size={16} color={PRIMARY} /> : <ChefHat size={16} color={PRIMARY} />}
                <Text style={styles.modeText}>{comfort === 'order-in' ? 'Order In' : comfort === 'dine-out' ? 'Dine Out' : 'Prepare It'}</Text>
                <ChevronDown size={14} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
              <View style={styles.verticalSeparator} />
              <TouchableOpacity style={styles.locationBtn}>
                <MapPin size={16} color="white" />
                <Text style={styles.locationText}>Set location</Text>
              </TouchableOpacity>
            </View>

            {/* HORIZONTAL DIVIDER */}
            <View style={styles.horizontalDivider} />

            {/* ROW 2: Refine Filters */}
            <View style={styles.refineRow}>
              <Text style={styles.refineLabel}>Refine:</Text>
              <TouchableOpacity style={styles.filterPill}>
                <Text style={styles.filterPillText}>Any Vibe</Text>
                <ChevronDown size={12} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
              <View style={styles.filterDot} />
              <TouchableOpacity style={styles.filterPill}>
                <Text style={styles.filterPillText}>Any Cuisine</Text>
                <ChevronDown size={12} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
            </View>

            {/* ROW 3: Diet + Action Buttons */}
            <View style={styles.actionRowWrap}>
              <TouchableOpacity style={styles.filterPill}>
                <Text style={styles.filterPillText}>Any Diet</Text>
                <ChevronDown size={12} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
              <View style={{ flex: 1 }} />
              <TouchableOpacity testID="promote-btn" style={styles.promoteBtn} onPress={() => router.push('/subscription')}>
                <Lock size={14} color={PRIMARY} />
                <Text style={styles.promoteBtnText}>Promote</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="discover-btn" style={styles.discoverBtn} onPress={() => router.push('/recommendations')}>
                <Sparkles size={14} color="white" />
                <Text style={styles.discoverBtnText}>Discover</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── LOCATION BANNER ── */}
        <TouchableOpacity testID="location-banner" style={styles.locationBanner}>
          <MapPin size={14} color={PRIMARY} />
          <Text style={styles.locationBannerText}>Set your location for personalized discoveries</Text>
        </TouchableOpacity>

        {/* ── 1. Foodie Feed ── */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating now" onSeeAll={() => router.push('/foodie-feed')} />
          <FlatList
            data={foodiePosts.slice(0, 8)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.post_id || item.id || `foodie-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <FoodPostCard
                post={item}
                compact
                onPress={() => item.post_id && router.push({ pathname: '/post-detail', params: { postId: item.post_id } })}
              />
            )}
            ListEmptyComponent={
              <View style={styles.emptyCarousel}>
                <Text style={styles.emptyText}>No foodie posts yet</Text>
              </View>
            }
          />
        </View>

        {/* ── 2. AI Daily Quests ── */}
        <View style={styles.section}>
          <SectionHeader title="AI Daily Quests" subtitle="Daily food challenges & AI picks" onSeeAll={() => router.push('/quests')} />
          <FlatList
            data={dailyQuest ? [
              { ...dailyQuest, _type: 'quest' },
              { title: `Hidden ${dailyQuest.title?.split(' ')[0] || 'Ramen'} Spot`, blurb: `Discover the best spot!`, _type: 'ai_pick' },
            ] : []}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => `quest-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <QuestCard
                quest={item}
                isAiPick={item._type === 'ai_pick'}
                onVerify={() => router.push('/(tabs)/create')}
                onSkip={() => {}}
              />
            )}
          />
        </View>

        {/* ── 3. Near You ── */}
        {feed.restaurants.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Near You" subtitle="Trending restaurants" onSeeAll={() => router.push('/recommendations')} />
            <FlatList
              data={feed.restaurants}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <RecommendationCard item={item} compact onPress={() => router.push('/recommendations')} />
              )}
            />
          </View>
        )}

        {/* ── 4. Today's Deals ── */}
        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated savings" onSeeAll={() => router.push('/recommendations')} />
            <FlatList
              data={feed.deals}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <RecommendationCard item={{ ...item, name: item.title }} compact onPress={() => router.push('/recommendations')} />
              )}
            />
          </View>
        )}

        {/* ── 5. Events ── */}
        {feed.events.length > 0 && (
          <View style={[styles.section, { marginBottom: 48 }]}>
            <SectionHeader title="This Week" subtitle="Festivals, classes & tastings" onSeeAll={() => router.push('/events')} />
            <FlatList
              data={feed.events}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `event-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <EventCard event={item} onPress={() => router.push('/events')} />}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DARK_BG },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: DARK_BG },
  loadingText: { marginTop: 16, fontSize: 14, color: '#71717A' },

  // Hero
  heroContainer: { position: 'relative', height: 320 },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: '70%',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  orangeBar: {
    position: 'absolute', left: 16, top: '30%',
    width: 4, height: 80, backgroundColor: PRIMARY, borderRadius: 2,
  },
  heroContent: { position: 'absolute', left: 28, top: '30%' },
  heroTitle: { fontSize: 28, fontWeight: '700', color: '#FFFFFF', fontStyle: 'italic' },
  heroSubtitle: { fontSize: 22, fontWeight: '400', color: ACCENT, fontStyle: 'italic' },
  surpriseMe: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  surpriseIcon: { fontSize: 16 },
  surpriseText: { fontSize: 14, color: ACCENT, marginLeft: 6 },

  // Glass panel
  glassPanelWrap: { marginTop: -60, paddingHorizontal: 16, zIndex: 10 },
  glassPanel: { backgroundColor: GLASS_BG, borderRadius: 20, padding: 16 },
  gpRow: { flexDirection: 'row', alignItems: 'center' },
  modeSelector: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  verticalSeparator: { width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 14 },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { color: '#FFFFFF', fontSize: 14 },
  horizontalDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: 12 },
  refineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refineLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
  filterPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  filterPillText: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  filterDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: 'rgba(255,255,255,0.3)' },
  actionRowWrap: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 },
  promoteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1.5, borderColor: PRIMARY, borderRadius: 24,
    paddingVertical: 10, paddingHorizontal: 16,
  },
  promoteBtnText: { color: PRIMARY, fontSize: 14, fontWeight: '600' },
  discoverBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: PRIMARY, borderRadius: 24,
    paddingVertical: 10, paddingHorizontal: 18,
  },
  discoverBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },

  // Location banner
  locationBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 16, marginVertical: 16,
    paddingVertical: 12, paddingHorizontal: 16,
    backgroundColor: '#FFF5EE', borderRadius: 999,
  },
  locationBannerText: { fontSize: 13, fontWeight: '500', color: PRIMARY },

  // Sections
  section: { marginBottom: 24 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },

  // Empty
  emptyCarousel: {
    width: SCREEN_W - 32, height: 160,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#18181B', borderRadius: 16,
  },
  emptyText: { fontSize: 13, color: '#71717A' },
});
