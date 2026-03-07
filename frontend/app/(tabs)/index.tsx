import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import FoodCardIcon from '../../src/components/FoodCardIcon';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.7;
const CARD_W_SM = SCREEN_W * 0.55;
const LOGO_URL = 'https://customer-assets.emergentagent.com/job_eats-quest-app/artifacts/pj326sbr_ChatGPT%20Image%20Mar%207%2C%202026%2C%2005_02_47%20PM.png';

type FeedData = { restaurants: any[]; deals: any[]; events: any[] };

/* ── Top Navigation Bar ─────────────────────────── */
function TopNavBar({ user, onSignIn }: { user: any; onSignIn: () => void }) {
  const router = useRouter();
  return (
    <View style={nav.bar}>
      {/* LEFT: Logo */}
      <View style={nav.logoRow}>
        <View style={nav.logoIcon}>
          <Image source={{ uri: LOGO_URL }} style={nav.logoImg} resizeMode="contain" />
        </View>
        <Text style={nav.logoText}>FoodQuest</Text>
      </View>
      {/* RIGHT: FoodCard + Avatar */}
      <View style={nav.rightRow}>
        <TouchableOpacity testID="nav-foodcard-btn" style={nav.foodCardBtn} onPress={() => router.push('/(tabs)/create')}>
          <FoodCardIcon size={22} color="#71717A" />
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
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF',
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logoIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: '#FF6B35', overflow: 'hidden',
    justifyContent: 'center', alignItems: 'center',
  },
  logoImg: { width: 40, height: 40 },
  logoText: { fontSize: 22, fontWeight: '700', color: '#18181B', marginLeft: 10 },
  rightRow: { flexDirection: 'row', alignItems: 'center' },
  foodCardBtn: {
    width: 40, height: 40, borderWidth: 2, borderColor: '#E4E4E7',
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  avatar: {
    width: 40, height: 40, backgroundColor: '#FF6B35',
    borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  avatarText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
});

/* ── Carousel Card ──────────────────────────────── */
function CarouselCard({ item, width }: { item: any; width: number }) {
  return (
    <TouchableOpacity
      testID={`carousel-card-${item.id || item.name}`}
      style={[cs.card, { width }]}
      activeOpacity={0.85}
    >
      <Image source={{ uri: item.image || item.image_url || FALLBACK_IMG }} style={cs.img} />
      {item.rating && (
        <View style={cs.ratingPill}>
          <Ionicons name="star" size={12} color={COLORS.accent} />
          <Text style={cs.ratingText}>{item.rating}</Text>
          {item.priceRange && <><Text style={cs.dot}>·</Text><Text style={cs.ratingText}>{item.priceRange}</Text></>}
        </View>
      )}
      {item.discount && (
        <View style={cs.discountBadge}><Text style={cs.discountText}>{item.discount}% OFF</Text></View>
      )}
      <View style={cs.bottom}>
        <Text style={cs.title} numberOfLines={1}>{item.name || item.title || item.caption?.split(/[.!?,]/)[0] || 'Dish'}</Text>
        {(item.restaurantName || item.venue) && <Text style={cs.sub} numberOfLines={1}>{item.restaurantName || item.venue}</Text>}
        {(item.address || item.location || item.locationArea) && (
          <View style={cs.locRow}>
            <Ionicons name="location-outline" size={10} color={COLORS.gray400} />
            <Text style={cs.locText} numberOfLines={1}>{(item.address || item.location || item.locationArea || '').split(',')[0]}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const cs = StyleSheet.create({
  card: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  img: { width: '100%', height: 170, backgroundColor: '#E4E4E7' },
  ratingPill: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  ratingText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  dot: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  discountBadge: { position: 'absolute', top: 10, left: 10, backgroundColor: '#EF4444', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  discountText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  bottom: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 },
  title: { fontSize: 13, fontWeight: '700', color: '#18181B' },
  sub: { fontSize: 11, fontWeight: '500', color: '#52525B', marginTop: 1 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  locText: { fontSize: 10, color: '#A1A1AA' },
});

/* ── Section Header ─────────────────────────────── */
function SectionHeader({ title, subtitle, onSeeAll }: { title: string; subtitle?: string; onSeeAll?: () => void }) {
  return (
    <View style={sh.wrap}>
      <View style={{ flex: 1 }}>
        <Text style={sh.title}>{title}</Text>
        {subtitle && <Text style={sh.sub}>{subtitle}</Text>}
      </View>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll} style={sh.seeAll}>
          <Text style={sh.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const sh = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 8 },
  title: { fontSize: 20, fontWeight: '600', color: '#18181B' },
  sub: { fontSize: 13, color: '#71717A', marginTop: 2 },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { fontSize: 13, fontWeight: '600', color: '#FF6B35' },
});

/* ── Quest Card (dark) ──────────────────────────── */
function QuestCard({ quest, isAiPick, onVerify }: { quest: any; isAiPick?: boolean; onVerify: () => void }) {
  return (
    <View style={qc.card}>
      <View style={[qc.badge, isAiPick ? qc.badgeAi : qc.badgeQuest]}>
        <Text style={qc.badgeText}>{isAiPick ? 'AI Pick' : 'Quest'}</Text>
      </View>
      <TouchableOpacity style={qc.commentBtn}><Ionicons name="chatbubble-outline" size={16} color="rgba(255,255,255,0.5)" /></TouchableOpacity>
      <Text style={qc.title}>{quest.title || 'Local Food Explorer'}</Text>
      <Text style={qc.blurb} numberOfLines={3}>{quest.blurb || quest.description || 'Discover something new today!'}</Text>
      <Text style={qc.disclaimer}>{quest.disclosure || 'AI-suggested idea only. Verify with your own experience!'}</Text>
      <View style={qc.actionRow}>
        <TouchableOpacity testID="quest-verify-btn" style={qc.verifyBtn} onPress={onVerify}>
          <Ionicons name="camera-outline" size={16} color="#FFF" />
          <Text style={qc.verifyText}>Verify & Repost</Text>
        </TouchableOpacity>
        <TouchableOpacity style={qc.skipBtn}><Text style={qc.skipText}>Skip</Text></TouchableOpacity>
        <TouchableOpacity style={qc.skipBtn}><Text style={qc.skipText}>Unsure</Text></TouchableOpacity>
      </View>
      <View style={qc.footer}>
        <Ionicons name="sparkles" size={12} color={COLORS.accent} />
        <Text style={qc.footerText}>AI-generated · Tap to try</Text>
      </View>
    </View>
  );
}

const qc = StyleSheet.create({
  card: { width: SCREEN_W * 0.82, backgroundColor: '#18181B', borderRadius: 20, padding: 16, marginRight: 16 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
  badgeQuest: { backgroundColor: '#FF6B35' },
  badgeAi: { backgroundColor: '#F4C430' },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  commentBtn: { position: 'absolute', top: 16, right: 16 },
  title: { fontSize: 17, fontWeight: '700', color: '#FFF', marginBottom: 6 },
  blurb: { fontSize: 13, color: 'rgba(255,255,255,0.75)', lineHeight: 18, marginBottom: 6 },
  disclaimer: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 12 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  verifyBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#22C55E', borderRadius: 12, paddingVertical: 10 },
  verifyText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  skipBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)' },
  skipText: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.7)' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerText: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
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
      {/* TOP NAV */}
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
          {/* Gradient overlay */}
          <View style={styles.heroGradient} />

          {/* Orange accent bar */}
          <View style={styles.orangeBar} />

          {/* Hero text */}
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>Cook Like a Chef</Text>
            <Text style={styles.heroSubtitle}>at home tonight</Text>
            <TouchableOpacity testID="surprise-me-pill" style={styles.surpriseMe} onPress={() => router.push('/(tabs)/surprise')}>
              <Text style={styles.surpriseIcon}>🎲</Text>
              <Text style={styles.surpriseText}>Surprise Me — Let AI decide</Text>
            </TouchableOpacity>
          </View>

          {/* ── DARK GLASS PANEL ── */}
          <View style={styles.glassPanel}>
            {/* Row 1: Mode + Location */}
            <View style={styles.gpRow}>
              <TouchableOpacity style={styles.modeSelector}>
                <Text style={styles.modeEmoji}>👨‍🍳</Text>
                <Text style={styles.modeText}>Prepare It</Text>
                <Ionicons name="chevron-down" size={16} color="white" />
              </TouchableOpacity>
              <Text style={styles.gpDot}>·</Text>
              <TouchableOpacity style={styles.locationBtn}>
                <Ionicons name="settings-outline" size={18} color="white" />
                <Text style={styles.locationText}>Set location</Text>
              </TouchableOpacity>
            </View>

            {/* Refine label */}
            <Text style={styles.refineLabel}>Refine:</Text>

            {/* Row 2: Filter dropdowns */}
            <View style={styles.filtersRow}>
              {['Any Vibe', 'Any Cuisine', 'Any Diet'].map(f => (
                <TouchableOpacity key={f} style={styles.filterBtn}>
                  <Text style={styles.filterText}>{f}</Text>
                  <Ionicons name="chevron-down" size={14} color="white" />
                </TouchableOpacity>
              ))}
            </View>

            {/* Row 3: Action buttons */}
            <View style={styles.actionsRow}>
              <TouchableOpacity testID="promote-btn" style={styles.promoteBtn}>
                <Ionicons name="lock-closed-outline" size={16} color="#FF6B35" />
                <Text style={styles.promoteBtnText}>Promote</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="discover-btn" style={styles.discoverBtn} onPress={() => router.push('/(tabs)/surprise')}>
                <Ionicons name="sparkles" size={16} color="white" />
                <Text style={styles.discoverBtnText}>Discover</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Spacer for glass panel overlap */}
        <View style={{ height: 70 }} />

        {/* ── LOCATION BANNER ── */}
        <TouchableOpacity testID="location-banner" style={styles.locationBanner}>
          <Ionicons name="settings-outline" size={16} color="#FF6B35" />
          <Text style={styles.locationBannerText}>Set your location for personalized discoveries</Text>
        </TouchableOpacity>

        {/* ── 1. Foodie Feed ── */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating now" onSeeAll={() => {}} />
          <FlatList
            data={foodiePosts.slice(0, 8)}
            horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.id || `foodie-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => <CarouselCard item={item} width={CARD_W_SM} />}
            ListEmptyComponent={<View style={styles.emptyCarousel}><Ionicons name="restaurant-outline" size={32} color="#D4D4D8" /><Text style={styles.emptyText}>No foodie posts yet</Text></View>}
          />
        </View>

        {/* ── 2. AI Daily Quests ── */}
        <View style={styles.section}>
          <SectionHeader title="AI Daily Quests" subtitle="Daily food challenges & AI picks" onSeeAll={() => {}} />
          <FlatList
            data={dailyQuest ? [{ ...dailyQuest, _type: 'quest' }, { title: `Hidden ${dailyQuest.title?.split(' ')[0] || 'Ramen'} Spot`, blurb: `Discover the best ${dailyQuest.title?.split(' ')[0] || 'ramen'} in town.`, _type: 'ai_pick', disclosure: 'AI-suggested idea · Tap to try' }] : []}
            horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => `quest-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => <QuestCard quest={item} isAiPick={item._type === 'ai_pick'} onVerify={() => router.push('/(tabs)/create')} />}
          />
        </View>

        {/* ── 3. Near You ── */}
        {feed.restaurants.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Near You in New York" subtitle="Trending restaurants nearby" onSeeAll={() => {}} />
            <FlatList data={feed.restaurants} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(item, i) => item.id || `rest-${i}`} contentContainerStyle={styles.carousel} renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />} />
          </View>
        )}

        {/* ── 4. Deals ── */}
        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated for New York" onSeeAll={() => {}} />
            <FlatList data={feed.deals} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(item, i) => item.id || `deal-${i}`} contentContainerStyle={styles.carousel} renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />} />
          </View>
        )}

        {/* ── 5. Events ── */}
        {feed.events.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="This Week in New York" subtitle="Festivals, classes & tastings" onSeeAll={() => {}} />
            <FlatList data={feed.events} horizontal showsHorizontalScrollIndicator={false} keyExtractor={(item, i) => item.id || `event-${i}`} contentContainerStyle={styles.carousel} renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />} />
          </View>
        )}

        {/* ── 6. Hidden Gems ── */}
        <View style={[styles.section, { marginBottom: 48 }]}>
          <SectionHeader title="Hidden Gems" subtitle="AI-curated niche picks" onSeeAll={() => {}} />
          <FlatList
            data={[
              { name: 'Vegan Gems', color: '#F43F5E' },
              { name: 'Late-Night Spots', color: '#6366F1' },
              { name: 'Hole-in-the-Wall', color: '#22C55E' },
              { name: 'Dessert Havens', color: '#F59E0B' },
              { name: 'Brunch Spots', color: '#3B82F6' },
            ]}
            horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.name}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <TouchableOpacity style={[styles.gemCard, { backgroundColor: item.color }]} activeOpacity={0.8}>
                <Text style={styles.gemText}>{item.name}</Text>
                <Text style={styles.gemExplore}>Explore</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/* ── Styles (pixel-perfect to reference) ────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  loadingText: { marginTop: 16, fontSize: 14, color: '#71717A' },

  // Hero
  heroContainer: { position: 'relative', height: 400 },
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

  // Glass panel
  glassPanel: {
    position: 'absolute', bottom: -60, left: 16, right: 16,
    backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 16, padding: 16,
  },
  gpRow: { flexDirection: 'row', alignItems: 'center' },
  modeSelector: { flexDirection: 'row', alignItems: 'center' },
  modeEmoji: { fontSize: 20 },
  modeText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600', marginLeft: 6, marginRight: 4 },
  gpDot: { color: 'rgba(255,255,255,0.5)', marginHorizontal: 12, fontSize: 16 },
  locationBtn: { flexDirection: 'row', alignItems: 'center' },
  locationText: { color: '#FFFFFF', fontSize: 16, fontWeight: '500', marginLeft: 6 },
  refineLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 12, marginBottom: 8 },
  filtersRow: { flexDirection: 'row', flexWrap: 'wrap' },
  filterBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 16, marginBottom: 8 },
  filterText: { color: '#FFFFFF', fontSize: 15, marginRight: 4 },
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
  section: { marginBottom: 24 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 16 },

  // Hidden gems
  gemCard: { width: 160, height: 120, borderRadius: 20, alignItems: 'center', justifyContent: 'center', padding: 16 },
  gemText: { fontSize: 15, fontWeight: '700', color: '#FFF', textAlign: 'center' },
  gemExplore: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  // Empty
  emptyCarousel: { width: SCREEN_W - 32, height: 180, alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F4F4F5', borderRadius: 20 },
  emptyText: { fontSize: 13, color: '#A1A1AA' },
});
