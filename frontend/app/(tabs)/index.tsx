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
import { apiFetch } from '../../src/utils/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.7;
const CARD_W_SM = SCREEN_W * 0.55;

type FeedData = {
  restaurants: any[];
  deals: any[];
  events: any[];
};

function CarouselCard({ item, width, onPress }: { item: any; width: number; onPress?: () => void }) {
  return (
    <TouchableOpacity
      testID={`carousel-card-${item.id || item.name}`}
      style={[styles.carouselCard, { width }]}
      activeOpacity={0.85}
      onPress={onPress}
    >
      <Image
        source={{ uri: item.image || item.image_url || FALLBACK_IMG }}
        style={styles.carouselImg}
        defaultSource={{ uri: FALLBACK_IMG }}
      />
      <View style={styles.cardGradient} />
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
      {item.cuisine && (
        <View style={styles.cuisinePill}>
          <Text style={styles.cuisineText}>{item.cuisine}</Text>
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
            <Ionicons name="location-outline" size={10} color="rgba(255,255,255,0.7)" />
            <Text style={styles.locText} numberOfLines={1}>
              {(item.address || item.location || item.locationArea || '').split(',')[0]}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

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
      if (feedRes.status === 'fulfilled' && feedRes.value.ok) {
        const d = await feedRes.value.json();
        setFeed(d);
      }
      if (foodieRes.status === 'fulfilled' && foodieRes.value.ok) {
        const d = await foodieRes.value.json();
        setFoodiePosts(d.posts || []);
      }
      if (questRes.status === 'fulfilled' && questRes.value.ok) {
        const d = await questRes.value.json();
        setDailyQuest(d);
      }
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const onRefresh = () => { setRefreshing(true); fetchAll(); };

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
      <ScrollView
        style={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Image
            source={{ uri: 'https://images.pexels.com/photos/27305293/pexels-photo-27305293.jpeg?auto=compress&cs=tinysrgb&w=1200' }}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.heroOverlay} />
          <View style={styles.heroContent}>
            <View style={styles.heroAccent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Find Your Table</Text>
              <Text style={styles.heroGold}>in New York</Text>
              <Text style={styles.heroSub}>Discover great food people love. Build your food journey.</Text>
              <TouchableOpacity
                testID="surprise-me-pill"
                style={styles.surprisePill}
                onPress={() => router.push('/(tabs)/surprise')}
              >
                <Text style={styles.surprisePillText}>🎲 Surprise Me — Let AI decide</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Glass search bar */}
          <TouchableOpacity
            testID="hero-search-bar"
            style={styles.glassBar}
            onPress={() => router.push('/(tabs)/surprise')}
            activeOpacity={0.8}
          >
            <Ionicons name="search-outline" size={18} color="rgba(255,255,255,0.7)" />
            <Text style={styles.glassBarText}>Search food, restaurants, cuisines...</Text>
            <View style={styles.discoverBtn}>
              <Ionicons name="sparkles" size={14} color={COLORS.white} />
              <Text style={styles.discoverBtnText}>Discover</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Location badge */}
        <View style={styles.locationBadge}>
          <Ionicons name="location" size={14} color={COLORS.primary} />
          <Text style={styles.locationText}>
            Discovering in <Text style={{ ...FONT.bold, color: COLORS.gray900 }}>New York</Text>
          </Text>
        </View>

        {/* 1. Foodie Feed */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating in New York" />
          <FlatList
            data={foodiePosts.slice(0, 8)}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.id || `foodie-${i}`}
            contentContainerStyle={styles.carousel}
            renderItem={({ item }) => (
              <CarouselCard item={item} width={CARD_W_SM} />
            )}
            ListEmptyComponent={
              <View style={styles.emptyCarousel}>
                <Ionicons name="restaurant-outline" size={32} color={COLORS.gray300} />
                <Text style={styles.emptyText}>Loading foodie posts...</Text>
              </View>
            }
          />
        </View>

        {/* 2. Near You */}
        {feed.restaurants.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Near You in New York" subtitle="Trending restaurants nearby" />
            <FlatList
              data={feed.restaurants}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <CarouselCard item={item} width={CARD_W} />
              )}
            />
          </View>
        )}

        {/* 3. Today's Deals */}
        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated for New York" />
            <FlatList
              data={feed.deals}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <CarouselCard item={item} width={CARD_W} />
              )}
            />
          </View>
        )}

        {/* 4. AI Daily Quest */}
        {dailyQuest && (
          <View style={styles.section}>
            <SectionHeader title="AI Daily Quests" subtitle="Daily food challenges & AI picks" />
            <View style={styles.questCard}>
              <View style={styles.questHeader}>
                <View style={styles.questIcon}>
                  <Ionicons name="sparkles" size={20} color={COLORS.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.questTitle}>{dailyQuest.title}</Text>
                  <Text style={styles.questBlurb} numberOfLines={3}>{dailyQuest.blurb}</Text>
                </View>
              </View>
              <TouchableOpacity
                testID="quest-verify-btn"
                style={styles.questBtn}
                onPress={() => router.push('/(tabs)/create')}
              >
                <Ionicons name="camera-outline" size={16} color={COLORS.white} />
                <Text style={styles.questBtnText}>Verify with Photo</Text>
              </TouchableOpacity>
              {dailyQuest.disclosure && (
                <Text style={styles.questDisclosure}>{dailyQuest.disclosure}</Text>
              )}
            </View>
          </View>
        )}

        {/* 5. Events */}
        {feed.events.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="This Week in New York" subtitle="Festivals, classes & tastings" />
            <FlatList
              data={feed.events}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `event-${i}`}
              contentContainerStyle={styles.carousel}
              renderItem={({ item }) => (
                <CarouselCard item={item} width={CARD_W} />
              )}
            />
          </View>
        )}

        {/* 6. Hidden Gems */}
        <View style={[styles.section, { marginBottom: SPACING.xxl }]}>
          <SectionHeader title="Hidden Gems" subtitle="AI-curated niche picks you might love" />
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

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  loadingText: { marginTop: SPACING.md, fontSize: 14, color: COLORS.gray500 },

  // Hero
  hero: { height: 380, justifyContent: 'flex-end', paddingHorizontal: SPACING.md, paddingBottom: SPACING.md },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  heroContent: { flexDirection: 'row', marginBottom: SPACING.md },
  heroAccent: { width: 3, borderRadius: 2, backgroundColor: COLORS.primary, marginRight: SPACING.md },
  heroTitle: { fontSize: 24, ...FONT.bold, color: COLORS.white },
  heroGold: { fontSize: 30, ...FONT.semibold, color: COLORS.accent },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  surprisePill: { marginTop: 8 },
  surprisePillText: { fontSize: 13, ...FONT.medium, color: COLORS.accent },

  // Glass search bar
  glassBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md, paddingVertical: 14, gap: 10,
  },
  glassBarText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  discoverBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  discoverBtnText: { fontSize: 12, ...FONT.bold, color: COLORS.white },

  // Location
  locationBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
  },
  locationText: { fontSize: 13, color: COLORS.gray500 },

  // Section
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
  cardGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
    backgroundColor: 'transparent',
  },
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
  cuisinePill: {
    position: 'absolute', bottom: 52, left: 10,
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RADIUS.full,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  cuisineText: { fontSize: 10, ...FONT.medium, color: COLORS.white },
  cardBottom: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 },
  cardTitle: { fontSize: 13, ...FONT.bold, color: COLORS.gray900 },
  cardSub: { fontSize: 11, ...FONT.medium, color: COLORS.gray600, marginTop: 1 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  locText: { fontSize: 10, color: COLORS.gray400 },

  // Quest
  questCard: {
    marginHorizontal: SPACING.md,
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl,
    padding: SPACING.md, gap: SPACING.md,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  questHeader: { flexDirection: 'row', gap: SPACING.md },
  questIcon: {
    width: 44, height: 44, borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(244,196,48,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  questTitle: { fontSize: 16, ...FONT.bold, color: COLORS.gray900 },
  questBlurb: { fontSize: 13, color: COLORS.gray600, marginTop: 4, lineHeight: 18 },
  questBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl,
    paddingVertical: 12,
  },
  questBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },
  questDisclosure: { fontSize: 10, color: COLORS.gray400, textAlign: 'center' },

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
