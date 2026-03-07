import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import SectionHeader from '../../src/components/layout/SectionHeader';
import FilterDropdown from '../../src/components/ui/FilterDropdown';
import RecommendationCard from '../../src/components/cards/RecommendationCard';
import QuestCard from '../../src/components/cards/QuestCard';
import FoodPostCard from '../../src/components/cards/FoodPostCard';
import EventCard from '../../src/components/cards/EventCard';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const LOGO_URL = 'https://customer-assets.emergentagent.com/job_eats-quest-app/artifacts/pj326sbr_ChatGPT%20Image%20Mar%207%2C%202026%2C%2005_02_47%20PM.png';
const FOODCARD_ICON_URL = 'https://customer-assets.emergentagent.com/job_eats-quest-app/artifacts/0eobnu4b_image.png';

type FeedData = { restaurants: any[]; deals: any[]; events: any[] };

/* ── Dropdown Options ─────────────────────────── */
const COMFORT_OPTIONS = [
  { value: 'dine-out', label: '🍽️ Dine Out' },
  { value: 'order-in', label: '🛵 Order In' },
  { value: 'prepare-it', label: '👨‍🍳 Prepare It' },
];
const VIBE_OPTIONS = [
  { value: 'any', label: 'Any Vibe' },
  { value: 'romantic', label: '💕 Romantic' },
  { value: 'casual', label: '😊 Casual' },
  { value: 'family', label: '👨‍👩‍👧 Family' },
  { value: 'business', label: '💼 Business' },
  { value: 'quick-bite', label: '⚡ Quick Bite' },
  { value: 'late-night', label: '🌙 Late Night' },
];
const CUISINE_OPTIONS = [
  { value: 'any', label: 'Any Cuisine' },
  { value: 'italian', label: '🍝 Italian' },
  { value: 'japanese', label: '🍣 Japanese' },
  { value: 'mexican', label: '🌮 Mexican' },
  { value: 'indian', label: '🍛 Indian' },
  { value: 'chinese', label: '🥡 Chinese' },
  { value: 'thai', label: '🍜 Thai' },
  { value: 'american', label: '🍔 American' },
  { value: 'korean', label: '🥘 Korean' },
  { value: 'mediterranean', label: '🫒 Mediterranean' },
];
const DIET_OPTIONS = [
  { value: 'any', label: 'Any Diet' },
  { value: 'vegetarian', label: '🥬 Vegetarian' },
  { value: 'vegan', label: '🌱 Vegan' },
  { value: 'gluten-free', label: '🌾 Gluten-Free' },
  { value: 'keto', label: '🥑 Keto' },
  { value: 'halal', label: '☪️ Halal' },
  { value: 'dairy-free', label: '🥛 Dairy-Free' },
];

/* ── Top Navigation Bar ─────────────────────────── */
function TopNavBar({ user, onSignIn }: { user: any; onSignIn: () => void }) {
  const router = useRouter();
  return (
    <View style={nav.bar}>
      <View style={nav.logoRow}>
        <View style={nav.logoIcon}>
          <Image source={{ uri: LOGO_URL }} style={nav.logoImg} resizeMode="contain" />
        </View>
        <Text style={nav.logoText}>
          <Text style={nav.logoFood}>Food</Text>
          <Text style={nav.logoQuest}>Quest</Text>
        </Text>
      </View>
      <View style={nav.rightRow}>
        <TouchableOpacity testID="nav-foodcard-btn" style={nav.foodCardBtn} onPress={() => router.push('/(tabs)/create')}>
          <Image source={{ uri: FOODCARD_ICON_URL }} style={nav.foodCardImg} resizeMode="contain" />
        </TouchableOpacity>
        {user ? (
          <TouchableOpacity testID="nav-avatar" style={nav.avatar} onPress={() => router.push('/(tabs)/profile')}>
            <Text style={nav.avatarText}>{(user.name || 'U')[0]}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity testID="nav-signin-btn" style={nav.avatar} onPress={onSignIn}>
            <Ionicons name="person" size={18} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const nav = StyleSheet.create({
  bar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#F4F4F5',
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoIcon: { width: 42, height: 42, borderRadius: 10, overflow: 'hidden' },
  logoImg: { width: 42, height: 42 },
  logoText: { fontSize: 22, fontWeight: '700', marginLeft: 10 },
  logoFood: { color: '#FF6B35' },
  logoQuest: { color: '#FFB347' },
  rightRow: { flexDirection: 'row', alignItems: 'center' },
  foodCardBtn: { width: 38, height: 38, borderRadius: 10, overflow: 'hidden' },
  foodCardImg: { width: 38, height: 38 },
  avatar: {
    width: 38, height: 38, backgroundColor: '#FF6B35',
    borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginLeft: 10,
  },
  avatarText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
});

/* ── Main Home Screen ───────────────────────────── */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [feed, setFeed] = useState<FeedData>({ restaurants: [], deals: [], events: [] });
  const [foodiePosts, setFoodiePosts] = useState<any[]>([]);
  const [dailyQuest, setDailyQuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter state for glass panel dropdowns
  const [comfort, setComfort] = useState('prepare-it');
  const [vibe, setVibe] = useState('any');
  const [cuisine, setCuisine] = useState('any');
  const [diet, setDiet] = useState('any');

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

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={styles.loadingText}>Loading your feed...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TopNavBar user={user} onSignIn={() => router.push('/auth')} />

      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor="#FF6B35" />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HERO SECTION ── */}
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80' }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.heroGradient} />
          <View style={styles.orangeBar} />
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>Cook Like a Chef</Text>
            <Text style={styles.heroSubtitle}>at home tonight</Text>
            <TouchableOpacity testID="surprise-me-pill" style={styles.surpriseMe} onPress={() => router.push('/(tabs)/surprise')}>
              <Text style={styles.surpriseIcon}>🎲</Text>
              <Text style={styles.surpriseText}>Surprise Me — Let AI decide</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── DARK GLASS PANEL (outside hero for proper touch handling) ── */}
        <View style={styles.glassPanelWrap}>
          <View style={styles.glassPanel}>
            {/* ROW 1: Mode & Location with VERTICAL SEPARATOR */}
            <View style={styles.gpRow}>
              <FilterDropdown
                testID="filter-comfort"
                label="Comfort"
                options={COMFORT_OPTIONS}
                value={comfort}
                onSelect={setComfort}
              />
              <View style={styles.verticalSeparator} />
              <TouchableOpacity style={styles.locationBtn}>
                <Ionicons name="settings-outline" size={18} color="white" />
                <Text style={styles.locationText}>Set location</Text>
              </TouchableOpacity>
            </View>

            {/* HORIZONTAL DIVIDER */}
            <View style={styles.horizontalDivider} />

            {/* ROW 2: Refine Filters with VERTICAL SEPARATORS */}
            <Text style={styles.refineLabel}>Refine:</Text>
            <View style={styles.filtersRow}>
              <FilterDropdown
                testID="filter-vibe"
                label="Vibe"
                options={VIBE_OPTIONS}
                value={vibe}
                onSelect={setVibe}
              />
              <View style={styles.filterSeparator} />
              <FilterDropdown
                testID="filter-cuisine"
                label="Cuisine"
                options={CUISINE_OPTIONS}
                value={cuisine}
                onSelect={setCuisine}
              />
              <View style={styles.filterSeparator} />
              <FilterDropdown
                testID="filter-diet"
                label="Diet"
                options={DIET_OPTIONS}
                value={diet}
                onSelect={setDiet}
              />
            </View>

            {/* HORIZONTAL DIVIDER */}
            <View style={styles.horizontalDivider} />

            {/* ROW 3: Action Buttons */}
            <View style={styles.actionsRow}>
              <TouchableOpacity testID="promote-btn" style={styles.promoteBtn} onPress={() => router.push('/subscription')}>
                <Ionicons name="lock-closed-outline" size={16} color="#FF6B35" />
                <Text style={styles.promoteBtnText}>Promote</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="discover-btn" style={styles.discoverBtn} onPress={() => router.push({ pathname: '/recommendations', params: { comfort, vibe, cuisine, diet } })}>
                <Ionicons name="sparkles" size={16} color="white" />
                <Text style={styles.discoverBtnText}>Discover</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── LOCATION BANNER ── */}
        <TouchableOpacity testID="location-banner" style={styles.locationBanner}>
          <Ionicons name="settings-outline" size={16} color="#FF6B35" />
          <Text style={styles.locationBannerText}>Set your location for personalized discoveries</Text>
        </TouchableOpacity>

        {/* ── 1. Foodie Feed ── */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating now" onSeeAll={() => router.push({ pathname: '/foodie-feed', params: { tab: 'feed' } })} />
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
                <Ionicons name="restaurant-outline" size={32} color="#D4D4D8" />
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
              { title: `Hidden ${dailyQuest.title?.split(' ')[0] || 'Ramen'} Spot`, blurb: `Discover the best ${dailyQuest.title?.split(' ')[0] || 'ramen'} in town. AI thinks you'll love it!`, _type: 'ai_pick', disclosure: 'AI-suggested idea · Tap to explore' },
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
            <SectionHeader title="Near You" subtitle="Trending restaurants nearby" onSeeAll={() => router.push({ pathname: '/recommendations', params: { sort: 'distance' } })} />
            <FlatList
              data={feed.restaurants}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <RecommendationCard item={item} compact onPress={() => router.push({ pathname: '/recommendations', params: { sort: 'distance' } })} />
              )}
            />
          </View>
        )}

        {/* ── 4. Today's Deals ── */}
        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated savings for you" onSeeAll={() => router.push({ pathname: '/recommendations', params: { sort: 'deals' } })} />
            <FlatList
              data={feed.deals}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <RecommendationCard item={{ ...item, name: item.title }} compact onPress={() => router.push({ pathname: '/recommendations', params: { sort: 'deals' } })} />
              )}
            />
          </View>
        )}

        {/* ── 5. Events Near You ── */}
        {feed.events.length > 0 && (
          <View style={styles.section}>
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

        {/* ── 6. Hidden Gems ── */}
        <View style={[styles.section, { marginBottom: 48 }]}>
          <SectionHeader title="Hidden Gems" subtitle="AI-curated niche picks" onSeeAll={() => router.push({ pathname: '/recommendations', params: { sort: 'hidden-gems' } })} />
          <FlatList
            data={[
              { name: 'Vegan Gems', color: '#F43F5E', icon: 'leaf-outline' },
              { name: 'Late-Night', color: '#6366F1', icon: 'moon-outline' },
              { name: 'Hole-in-Wall', color: '#22C55E', icon: 'storefront-outline' },
              { name: 'Desserts', color: '#F59E0B', icon: 'ice-cream-outline' },
              { name: 'Brunch', color: '#3B82F6', icon: 'sunny-outline' },
            ]}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.name}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <TouchableOpacity style={[styles.gemCard, { backgroundColor: item.color }]} activeOpacity={0.8}>
                <Ionicons name={item.icon as any} size={28} color="rgba(255,255,255,0.9)" />
                <Text style={styles.gemText}>{item.name}</Text>
                <Text style={styles.gemExplore}>Explore →</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ── Styles ────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  loadingText: { marginTop: 16, fontSize: 14, color: '#71717A' },

  // Hero
  heroContainer: { position: 'relative', height: 340 },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  orangeBar: {
    position: 'absolute', left: 16, top: '35%',
    width: 4, height: 80, backgroundColor: '#FF6B35', borderRadius: 2,
  },
  heroContent: { position: 'absolute', left: 28, top: '35%' },
  heroTitle: { fontSize: 32, fontWeight: '700', color: '#FFFFFF' },
  heroSubtitle: { fontSize: 24, fontWeight: '400', color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  surpriseMe: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  surpriseIcon: { fontSize: 18 },
  surpriseText: { fontSize: 16, color: 'rgba(255,255,255,0.8)', marginLeft: 6 },

  // Glass panel - pulled out of hero, overlaps with negative margin
  glassPanelWrap: {
    marginTop: -50,
    paddingHorizontal: 16,
    zIndex: 10,
    marginBottom: 8,
  },
  glassPanel: {
    backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 16, padding: 16,
  },
  gpRow: { flexDirection: 'row', alignItems: 'center' },
  verticalSeparator: {
    width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 16,
  },
  locationBtn: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  locationText: { color: '#FFFFFF', fontSize: 16, fontWeight: '500', marginLeft: 8 },
  horizontalDivider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.15)', marginVertical: 12,
  },
  refineLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginBottom: 10 },
  filtersRow: { flexDirection: 'row', alignItems: 'center' },
  filterSeparator: {
    width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.25)', marginHorizontal: 14,
  },
  actionsRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16 },
  promoteBtn: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 2, borderColor: '#FF6B35', borderRadius: 9999,
    paddingVertical: 12, paddingHorizontal: 20, marginRight: 12,
  },
  promoteBtnText: { color: '#FF6B35', fontSize: 16, fontWeight: '600', marginLeft: 6 },
  discoverBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FF6B35', borderRadius: 9999,
    paddingVertical: 12, paddingHorizontal: 24,
  },
  discoverBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginLeft: 6 },

  // Location banner
  locationBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 16, marginVertical: 16,
    paddingVertical: 12, paddingHorizontal: 16,
    backgroundColor: '#FFF0E6', borderRadius: 999,
    borderWidth: 1, borderColor: 'rgba(255,107,53,0.15)',
  },
  locationBannerText: { fontSize: 13, fontWeight: '500', color: '#FF6B35' },

  // Sections
  section: { marginBottom: 28 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 16 },

  // Hidden gems
  gemCard: {
    width: 130, height: 130, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center', padding: 16, gap: 6,
  },
  gemText: { fontSize: 14, fontWeight: '700', color: '#FFF', textAlign: 'center' },
  gemExplore: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },

  // Empty
  emptyCarousel: {
    width: SCREEN_W - 32, height: 180,
    alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#F4F4F5', borderRadius: 20,
  },
  emptyText: { fontSize: 13, color: '#A1A1AA' },
});
