import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.7;
const CARD_W_SM = SCREEN_W * 0.55;

type FeedData = { restaurants: any[]; deals: any[]; events: any[] };

/* ── Logo Component ─────────────────────────────── */
function FQLogoHeader({ user, onSignIn }: { user: any; onSignIn: () => void }) {
  return (
    <View style={h.bar}>
      {/* Logo */}
      <View style={h.logoRow}>
        <View style={h.logoIcon}>
          <Ionicons name="restaurant" size={18} color={COLORS.white} />
        </View>
        <Text style={h.logoLabel}>
          <Text style={h.logoFood}>Food</Text>
          <Text style={h.logoQuest}>Quest</Text>
        </Text>
      </View>
      {/* Right actions */}
      <View style={h.rightRow}>
        <TouchableOpacity testID="header-mobile-icon" style={h.deviceBtn}>
          <Ionicons name="phone-portrait-outline" size={18} color={COLORS.primary} />
        </TouchableOpacity>
        {!user ? (
          <TouchableOpacity testID="header-signin-btn" style={h.signInBtn} onPress={onSignIn}>
            <Text style={h.signInText}>Sign In</Text>
          </TouchableOpacity>
        ) : (
          <View style={h.avatarSmall}>
            <Text style={h.avatarChar}>{(user.name || 'U')[0]}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const h = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoIcon: {
    width: 36, height: 36, borderRadius: 10,
    borderWidth: 2, borderColor: COLORS.accent,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  logoLabel: { fontSize: 20, letterSpacing: -0.5 },
  logoFood: { ...FONT.bold, color: COLORS.gray900 },
  logoQuest: { ...FONT.bold, color: COLORS.primary },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  deviceBtn: {
    width: 36, height: 36, borderRadius: 10,
    borderWidth: 1.5, borderColor: COLORS.gray200,
    alignItems: 'center', justifyContent: 'center',
  },
  signInBtn: {
    paddingHorizontal: 18, paddingVertical: 8, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  signInText: { fontSize: 13, ...FONT.bold, color: COLORS.white },
  avatarSmall: {
    width: 32, height: 32, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarChar: { fontSize: 14, ...FONT.bold, color: COLORS.white },
});

/* ── Carousel Card ──────────────────────────────── */
function CarouselCard({ item, width }: { item: any; width: number }) {
  return (
    <TouchableOpacity
      testID={`carousel-card-${item.id || item.name}`}
      style={[styles.carouselCard, { width }]}
      activeOpacity={0.85}
    >
      <Image
        source={{ uri: item.image || item.image_url || FALLBACK_IMG }}
        style={styles.carouselImg}
      />
      {item.rating && (
        <View style={styles.ratingPill}>
          <Ionicons name="star" size={12} color={COLORS.accent} />
          <Text style={styles.ratingText}>{item.rating}</Text>
          {item.priceRange && (
            <>
              <Text style={styles.dotSep}>·</Text>
              <Text style={styles.ratingText}>{item.priceRange}</Text>
            </>
          )}
        </View>
      )}
      {item.discount && (
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>{item.discount}% OFF</Text>
        </View>
      )}
      <View style={styles.cardBottom}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {item.name || item.title || item.caption?.split(/[.!?,]/)[0] || 'Delicious Dish'}
        </Text>
        {(item.restaurantName || item.venue) && (
          <Text style={styles.cardSub} numberOfLines={1}>{item.restaurantName || item.venue}</Text>
        )}
        {(item.address || item.location || item.locationArea) && (
          <View style={styles.locRow}>
            <Ionicons name="location-outline" size={10} color={COLORS.gray400} />
            <Text style={styles.locText} numberOfLines={1}>
              {(item.address || item.location || item.locationArea || '').split(',')[0]}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

/* ── Section Header ─────────────────────────────── */
function SectionHeader({ title, subtitle, onSeeAll }: { title: string; subtitle?: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}
      </View>
      {onSeeAll && (
        <TouchableOpacity onPress={onSeeAll} style={styles.seeAllBtn}>
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ── Quest Card (dark card style matching screenshot) ── */
function QuestCard({ quest, isAiPick, onVerify }: { quest: any; isAiPick?: boolean; onVerify: () => void }) {
  return (
    <View style={q.card}>
      {/* Badge */}
      <View style={[q.badge, isAiPick ? q.badgeAi : q.badgeQuest]}>
        <Text style={q.badgeText}>{isAiPick ? 'AI Pick' : 'Quest'}</Text>
      </View>
      {/* Comment icon top right */}
      <TouchableOpacity style={q.commentIcon}>
        <Ionicons name="chatbubble-outline" size={16} color="rgba(255,255,255,0.5)" />
      </TouchableOpacity>
      {/* Content */}
      <Text style={q.title}>{quest.title || 'Local Food Explorer'}</Text>
      <Text style={q.blurb} numberOfLines={3}>
        {quest.blurb || quest.description || 'Discover something new in your city today — try a dish you\'ve never had before. Upload a photo...'}
      </Text>
      <Text style={q.disclaimer}>
        {quest.disclosure || 'AI-suggested idea only - not representative of any real dish. Verify with your own experience!'}
      </Text>
      {/* Action buttons */}
      <View style={q.actionRow}>
        <TouchableOpacity testID="quest-verify-btn" style={q.verifyBtn} onPress={onVerify}>
          <Ionicons name="camera-outline" size={16} color={COLORS.white} />
          <Text style={q.verifyText}>Verify & Repost</Text>
        </TouchableOpacity>
        <TouchableOpacity style={q.skipBtn}>
          <Text style={q.skipText}>Skip</Text>
        </TouchableOpacity>
        <TouchableOpacity style={q.skipBtn}>
          <Text style={q.skipText}>Unsure</Text>
        </TouchableOpacity>
      </View>
      {/* Footer */}
      <View style={q.footer}>
        <Ionicons name="sparkles" size={12} color={COLORS.accent} />
        <Text style={q.footerText}>AI-generated · Tap to try</Text>
      </View>
    </View>
  );
}

const q = StyleSheet.create({
  card: {
    width: SCREEN_W * 0.82, backgroundColor: '#1A1A2E', borderRadius: RADIUS.xl,
    padding: SPACING.md, marginRight: SPACING.md,
  },
  badge: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: RADIUS.sm, marginBottom: 8,
  },
  badgeQuest: { backgroundColor: COLORS.primary },
  badgeAi: { backgroundColor: COLORS.accent },
  badgeText: { fontSize: 11, ...FONT.bold, color: COLORS.white },
  commentIcon: { position: 'absolute', top: SPACING.md, right: SPACING.md },
  title: { fontSize: 17, ...FONT.bold, color: COLORS.white, marginBottom: 6 },
  blurb: { fontSize: 13, color: 'rgba(255,255,255,0.75)', lineHeight: 18, marginBottom: 6 },
  disclaimer: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontStyle: 'italic', marginBottom: 12 },
  actionRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  verifyBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#10B981', borderRadius: RADIUS.lg, paddingVertical: 10,
  },
  verifyText: { fontSize: 13, ...FONT.bold, color: COLORS.white },
  skipBtn: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  skipText: { fontSize: 13, ...FONT.medium, color: 'rgba(255,255,255,0.7)' },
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
  const [activeMode, setActiveMode] = useState<'discover' | 'promote'>('discover');

  const fetchAll = useCallback(async () => {
    try {
      const [feedRes, foodieRes, questRes] = await Promise.allSettled([
        fetch(`${API_URL}/api/home/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ location: 'New York', user_preferences: {} }),
        }),
        fetch(`${API_URL}/api/home/foodie-feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ location: 'New York' }),
        }),
        fetch(`${API_URL}/api/quests/daily?city=New%20York`),
      ]);
      if (feedRes.status === 'fulfilled' && feedRes.value.ok) setFeed(await feedRes.value.json());
      if (foodieRes.status === 'fulfilled' && foodieRes.value.ok) {
        const d = await foodieRes.value.json();
        setFoodiePosts(d.posts || []);
      }
      if (questRes.status === 'fulfilled' && questRes.value.ok) setDailyQuest(await questRes.value.json());
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading your feed...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Top Header Bar (Logo + Sign In) ── */}
      <FQLogoHeader user={user} onSignIn={() => router.push('/auth')} />

      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor={COLORS.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero Section ── */}
        <View style={styles.hero}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80' }}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.heroOverlay} />

          {/* Hero text */}
          <View style={styles.heroContent}>
            <View style={styles.heroAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Cook Like a Chef</Text>
              <Text style={styles.heroGold}>at home tonight</Text>
              <TouchableOpacity
                testID="surprise-me-pill"
                style={styles.surprisePill}
                onPress={() => router.push('/(tabs)/surprise')}
              >
                <Text style={styles.surprisePillText}>🎲 Surprise Me — Let AI decide</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Glass Filter Bar ── */}
          <View style={styles.glassBar}>
            {/* Row 1: Mode + Location */}
            <View style={styles.glassRow1}>
              <TouchableOpacity style={styles.glassChip}>
                <Text style={styles.glassChipIcon}>👨‍🍳</Text>
                <Text style={styles.glassChipText}>Prepare It</Text>
                <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.6)" />
              </TouchableOpacity>
              <Text style={styles.glassDot}>·</Text>
              <TouchableOpacity style={styles.glassChip}>
                <Ionicons name="settings-outline" size={14} color="rgba(255,255,255,0.6)" />
                <Text style={styles.glassChipText}>Set location</Text>
              </TouchableOpacity>
            </View>
            {/* Row 2: Filters + Actions */}
            <View style={styles.glassRow2}>
              <View style={styles.filterCol}>
                <Text style={styles.refineLabel}>Refine:</Text>
                {['Any Vibe', 'Any Cuisine', 'Any Diet'].map(f => (
                  <TouchableOpacity key={f} style={styles.filterChip}>
                    <Text style={styles.filterText}>{f}</Text>
                    <Ionicons name="chevron-down" size={12} color="rgba(255,255,255,0.5)" />
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.actionCol}>
                <TouchableOpacity testID="promote-btn" style={styles.promoteBtn}>
                  <Ionicons name="lock-closed-outline" size={14} color={COLORS.accent} />
                  <Text style={styles.promoteText}>Promote</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  testID="discover-btn"
                  style={styles.discoverBtn}
                  onPress={() => router.push('/(tabs)/surprise')}
                >
                  <Ionicons name="sparkles" size={14} color={COLORS.white} />
                  <Text style={styles.discoverBtnText}>Discover</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>

        {/* ── Location Banner (orange) ── */}
        <TouchableOpacity testID="location-banner" style={styles.locationBanner}>
          <Ionicons name="settings-outline" size={16} color={COLORS.primary} />
          <Text style={styles.locationBannerText}>Set your location for personalized discoveries</Text>
        </TouchableOpacity>

        {/* ── 1. Foodie Feed ── */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating now" onSeeAll={() => {}} />
          <FlatList
            data={foodiePosts.slice(0, 8)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.id || `foodie-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => <CarouselCard item={item} width={CARD_W_SM} />}
            ListEmptyComponent={
              <View style={styles.emptyCarousel}>
                <Ionicons name="restaurant-outline" size={32} color={COLORS.gray300} />
                <Text style={styles.emptyText}>No foodie posts yet</Text>
              </View>
            }
          />
        </View>

        {/* ── 2. AI Daily Quests (dark cards with action buttons) ── */}
        <View style={styles.section}>
          <SectionHeader title="AI Daily Quests" subtitle="Daily food challenges & AI picks" onSeeAll={() => {}} />
          <FlatList
            data={dailyQuest ? [
              { ...dailyQuest, _type: 'quest' },
              { title: `Hidden ${dailyQuest.title?.split(' ')[0] || 'Ramen'} Spot`, blurb: `Discover the best creamy, unforgettable ${dailyQuest.title?.split(' ')[0] || 'ramen'} in town.`, _type: 'ai_pick', disclosure: 'AI-suggested idea · Tap to try' },
            ] : []}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => `quest-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <QuestCard
                quest={item}
                isAiPick={item._type === 'ai_pick'}
                onVerify={() => router.push('/(tabs)/create')}
              />
            )}
          />
        </View>

        {/* ── 3. Near You ── */}
        {feed.restaurants.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Near You in New York" subtitle="Trending restaurants nearby" onSeeAll={() => {}} />
            <FlatList
              data={feed.restaurants}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />}
            />
          </View>
        )}

        {/* ── 4. Today's Deals ── */}
        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated for New York" onSeeAll={() => {}} />
            <FlatList
              data={feed.deals}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />}
            />
          </View>
        )}

        {/* ── 5. Events ── */}
        {feed.events.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="This Week in New York" subtitle="Festivals, classes & tastings" onSeeAll={() => {}} />
            <FlatList
              data={feed.events}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `event-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <CarouselCard item={item} width={CARD_W} />}
            />
          </View>
        )}

        {/* ── 6. Hidden Gems ── */}
        <View style={[styles.section, { marginBottom: SPACING.xxl }]}>
          <SectionHeader title="Hidden Gems" subtitle="AI-curated niche picks you might love" onSeeAll={() => {}} />
          <FlatList
            data={[
              { name: 'Vegan Gems', color: '#F43F5E' },
              { name: 'Late-Night Spots', color: '#6366F1' },
              { name: 'Hole-in-the-Wall', color: '#10B981' },
              { name: 'Dessert Havens', color: '#F59E0B' },
              { name: 'Brunch Spots', color: '#3B82F6' },
            ]}
            horizontal
            showsHorizontalScrollIndicator={false}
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

/* ── Styles ──────────────────────────────────────── */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: SPACING.md, fontSize: 14, color: COLORS.gray500 },

  // Hero
  hero: { height: 420, justifyContent: 'flex-end', paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  heroContent: { flexDirection: 'row', marginBottom: SPACING.md },
  heroAccent: { width: 3, borderRadius: 2, backgroundColor: COLORS.primary, marginRight: SPACING.md },
  heroTitle: { fontSize: 26, ...FONT.bold, color: COLORS.white },
  heroGold: { fontSize: 22, ...FONT.semibold, color: COLORS.accent },
  surprisePill: { marginTop: 6 },
  surprisePillText: { fontSize: 13, ...FONT.medium, color: COLORS.accent },

  // Glass Filter Bar
  glassBar: {
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: RADIUS.xl,
    padding: SPACING.md, gap: 10,
  },
  glassRow1: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  glassChip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  glassChipIcon: { fontSize: 16 },
  glassChipText: { fontSize: 13, ...FONT.semibold, color: COLORS.white },
  glassDot: { fontSize: 18, color: 'rgba(255,255,255,0.3)' },
  glassRow2: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  filterCol: { gap: 4 },
  refineLabel: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  filterText: { fontSize: 13, ...FONT.medium, color: 'rgba(255,255,255,0.7)' },
  actionCol: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  promoteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1.5, borderColor: COLORS.accent, borderRadius: RADIUS.xl,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  promoteText: { fontSize: 13, ...FONT.bold, color: COLORS.accent },
  discoverBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl,
    paddingHorizontal: 18, paddingVertical: 10,
  },
  discoverBtnText: { fontSize: 13, ...FONT.bold, color: COLORS.white },

  // Location banner
  locationBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: SPACING.md, marginVertical: SPACING.md,
    paddingVertical: 12, paddingHorizontal: SPACING.md,
    backgroundColor: '#FFF0E6', borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: 'rgba(255,107,53,0.15)',
  },
  locationBannerText: { fontSize: 13, ...FONT.medium, color: COLORS.primary },

  // Sections
  section: { marginBottom: SPACING.lg },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 20, ...FONT.bold, color: COLORS.gray900 },
  sectionSub: { fontSize: 13, color: COLORS.gray500, marginTop: 2 },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllText: { fontSize: 13, ...FONT.semibold, color: COLORS.primary },

  // Carousel
  carousel: { paddingLeft: SPACING.md, paddingRight: SPACING.sm, gap: SPACING.md },
  carouselCard: {
    borderRadius: RADIUS.xl, overflow: 'hidden',
    backgroundColor: COLORS.white,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  carouselImg: { width: '100%', height: 170, backgroundColor: COLORS.gray200 },
  ratingPill: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: RADIUS.full,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  ratingText: { fontSize: 11, ...FONT.semibold, color: COLORS.white },
  dotSep: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  discountBadge: {
    position: 'absolute', top: 10, left: 10,
    backgroundColor: COLORS.error, borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  discountText: { fontSize: 11, ...FONT.bold, color: COLORS.white },
  cardBottom: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 },
  cardTitle: { fontSize: 13, ...FONT.bold, color: COLORS.gray900 },
  cardSub: { fontSize: 11, ...FONT.medium, color: COLORS.gray600, marginTop: 1 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  locText: { fontSize: 10, color: COLORS.gray400 },

  // Hidden Gems
  gemCard: {
    width: 160, height: 120, borderRadius: RADIUS.xl,
    alignItems: 'center', justifyContent: 'center', padding: SPACING.md,
  },
  gemText: { fontSize: 15, ...FONT.bold, color: COLORS.white, textAlign: 'center' },
  gemExplore: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 4 },

  emptyCarousel: {
    width: SCREEN_W - SPACING.md * 2, height: 180,
    alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.gray100, borderRadius: RADIUS.xl,
  },
  emptyText: { fontSize: 13, color: COLORS.gray400 },
});
