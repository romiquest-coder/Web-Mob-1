import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin, Lock, Sparkles, ChevronDown, Home as HomeIcon, UtensilsCrossed, ChefHat, Sun, Moon, X, Navigation } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Ellipse, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import SectionHeader from '../../src/components/layout/SectionHeader';
import RecommendationCard from '../../src/components/cards/RecommendationCard';
import QuestCard from '../../src/components/cards/QuestCard';
import FoodPostCard from '../../src/components/cards/FoodPostCard';
import EventCard from '../../src/components/cards/EventCard';
import { API_URL, FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const GOLD = '#D4A84B';

type FeedData = { restaurants: any[]; deals: any[]; events: any[] };

// Hero content based on mode
const HERO_CONTENT = {
  'order-in': { title: 'Order Delivered', subtitle: 'to your door', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=1200&q=80' },
  'dine-out': { title: 'Discover', subtitle: 'local gems tonight', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80' },
  'prepare-it': { title: 'Cook Like a Chef', subtitle: 'at home tonight', image: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80' },
};

/* ── FoodQuest Logo SVG (matching user's image) ── */
function FoodQuestLogo() {
  return (
    <Svg width={40} height={40} viewBox="0 0 100 100">
      {/* Outer gold rounded rectangle frame */}
      <Rect x="5" y="5" width="90" height="90" rx="16" stroke={GOLD} strokeWidth="4" fill="none" />
      {/* Fork on left */}
      <Path d="M22 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Path d="M18 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M22 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M26 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="22" cy="30" rx="6" ry="3" stroke={GOLD} strokeWidth="1.5" fill="none" />
      {/* Spoon on right */}
      <Path d="M78 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Ellipse cx="78" cy="25" rx="5" ry="8" fill={GOLD} />
      {/* Center globe/plate with magnifying glass */}
      <Circle cx="50" cy="50" r="22" stroke={GOLD} strokeWidth="3" fill="none" />
      {/* Globe inner details - night earth effect */}
      <Circle cx="50" cy="50" r="18" fill="#1a1a3a" />
      <Path d="M38 45C42 42 48 40 55 42C60 44 65 50 62 58C58 64 48 66 42 62C36 58 35 50 38 45Z" fill="#D4A84B" opacity="0.6" />
      <Path d="M52 38C56 36 62 38 66 44" stroke="#D4A84B" strokeWidth="1" opacity="0.5" fill="none" />
      {/* Magnifying glass handle */}
      <Path d="M66 66L78 78" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      {/* Orange plus sign */}
      <Path d="M85 75V90" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
      <Path d="M77.5 82.5H92.5" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

/* ── Location Picker Modal ── */
function LocationModal({ visible, onClose, onSelect }: { visible: boolean; onClose: () => void; onSelect: (loc: string) => void }) {
  const { colors, isDark } = useTheme();
  const [search, setSearch] = useState('');
  const locations = ['New York', 'Los Angeles', 'Chicago', 'Miami', 'San Francisco', 'Seattle', 'Austin', 'Boston', 'Denver', 'Portland'];
  const filtered = search.trim()
    ? locations.filter(l => l.toLowerCase().includes(search.toLowerCase()))
    : locations;
  
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={modalStyles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={[modalStyles.content, { backgroundColor: colors.card }]} activeOpacity={1}>
          {/* Handle bar */}
          <View style={[modalStyles.handle, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : '#D4D4D8' }]} />
          
          <View style={modalStyles.header}>
            <Text style={[modalStyles.title, { color: colors.text }]}>Set Location</Text>
            <TouchableOpacity onPress={onClose} style={[modalStyles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Search Input */}
          <View style={[modalStyles.searchBox, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F4F4F5', borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E5E7EB' }]}>
            <MapPin size={18} color={colors.textMuted} />
            <TextInput
              style={[modalStyles.searchInput, { color: colors.text }]}
              placeholder="Search city..."
              placeholderTextColor={colors.textMuted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="words"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {/* Use Current Location */}
          <TouchableOpacity style={[modalStyles.currentLocation, { borderColor: PRIMARY }]} onPress={() => { onSelect('Current Location'); onClose(); }}>
            <Navigation size={18} color={PRIMARY} />
            <Text style={modalStyles.currentLocationText}>Use Current Location</Text>
          </TouchableOpacity>

          {/* Custom search entry */}
          {search.trim().length > 0 && filtered.length === 0 && (
            <TouchableOpacity
              style={[modalStyles.locationItem, { borderBottomColor: colors.border }]}
              onPress={() => { onSelect(search.trim()); onClose(); setSearch(''); }}
            >
              <MapPin size={16} color={PRIMARY} />
              <Text style={[modalStyles.locationText, { color: PRIMARY, fontWeight: '700' }]}>Use "{search.trim()}"</Text>
            </TouchableOpacity>
          )}

          <Text style={[modalStyles.sectionTitle, { color: colors.textMuted }]}>
            {search.trim() ? 'Results' : 'Popular Cities'}
          </Text>
          <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
            {filtered.map(loc => (
              <TouchableOpacity
                key={loc}
                style={[modalStyles.locationItem, { borderBottomColor: colors.border }]}
                onPress={() => { onSelect(loc); onClose(); setSearch(''); }}
              >
                <MapPin size={16} color={colors.textSecondary} />
                <Text style={[modalStyles.locationText, { color: colors.text }]}>{loc}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  content: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '75%' },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800' },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, borderWidth: 1.5,
    paddingHorizontal: 14, height: 48, marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 15, fontWeight: '500' },
  currentLocation: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderWidth: 2, borderRadius: 14, marginBottom: 16 },
  currentLocationText: { fontSize: 15, fontWeight: '700', color: PRIMARY },
  sectionTitle: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  locationItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  locationText: { fontSize: 16, fontWeight: '600' },
});

/* ── Top Navigation Bar ── */
function TopNavBar({ location, onLocationPress }: { location: string; onLocationPress: () => void }) {
  const { colors, toggleTheme, isDark } = useTheme();
  return (
    <View style={[nav.bar, { backgroundColor: colors.background }]}>
      <View style={nav.logoRow}>
        <FoodQuestLogo />
        <Text style={nav.logoText}>
          <Text style={nav.logoFood}>Food</Text>
          <Text style={nav.logoQuest}>Quest</Text>
        </Text>
      </View>
      <TouchableOpacity style={nav.themeBtn} onPress={toggleTheme}>
        {isDark ? (
          <Sun size={22} color={ACCENT} strokeWidth={2} />
        ) : (
          <Moon size={22} color="#18181B" strokeWidth={2} />
        )}
      </TouchableOpacity>
    </View>
  );
}

const nav = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoText: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  logoFood: { color: PRIMARY },
  logoQuest: { color: ACCENT },
  themeBtn: { padding: 8, borderRadius: 20 },
});

/* ── Main Home Screen ── */
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const [feed, setFeed] = useState<FeedData>({ restaurants: [], deals: [], events: [] });
  const [foodiePosts, setFoodiePosts] = useState<any[]>([]);
  const [dailyQuest, setDailyQuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [comfort, setComfort] = useState<'order-in' | 'dine-out' | 'prepare-it'>('order-in');
  const [location, setLocation] = useState('New York');
  const [showLocationModal, setShowLocationModal] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [feedRes, foodieRes, questRes] = await Promise.allSettled([
        fetch(`${API_URL}/api/home/feed`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location, user_preferences: {} }) }),
        fetch(`${API_URL}/api/home/foodie-feed`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location }) }),
        fetch(`${API_URL}/api/quests/daily?city=${encodeURIComponent(location)}`),
      ]);
      if (feedRes.status === 'fulfilled' && feedRes.value.ok) setFeed(await feedRes.value.json());
      if (foodieRes.status === 'fulfilled' && foodieRes.value.ok) { const d = await foodieRes.value.json(); setFoodiePosts(d.posts || []); }
      if (questRes.status === 'fulfilled' && questRes.value.ok) setDailyQuest(await questRes.value.json());
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }, [location]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const heroContent = HERO_CONTENT[comfort];
  const glassBg = isDark ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.95)';
  const textColor = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? 'rgba(255,255,255,0.6)' : '#71717A';

  if (loading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={PRIMARY} />
        <Text style={[styles.loadingText, { color: colors.textMuted }]}>Loading your feed...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <TopNavBar location={location} onLocationPress={() => setShowLocationModal(true)} />
      <LocationModal visible={showLocationModal} onClose={() => setShowLocationModal(false)} onSelect={setLocation} />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 100 }}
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

        {/* ── GLASS PANEL ── */}
        <View style={styles.glassPanelWrap}>
          <View style={[styles.glassPanel, { backgroundColor: glassBg }]}>
            {/* Row 1: Mode & Location */}
            <View style={styles.gpRow}>
              <TouchableOpacity style={styles.modeSelector} onPress={() => {
                const modes: ('order-in' | 'dine-out' | 'prepare-it')[] = ['order-in', 'dine-out', 'prepare-it'];
                setComfort(modes[(modes.indexOf(comfort) + 1) % 3]);
              }}>
                {comfort === 'order-in' ? <HomeIcon size={16} color={PRIMARY} strokeWidth={2.5} /> : comfort === 'dine-out' ? <UtensilsCrossed size={16} color={PRIMARY} strokeWidth={2.5} /> : <ChefHat size={16} color={PRIMARY} strokeWidth={2.5} />}
                <Text style={[styles.modeText, { color: textColor }]}>{comfort === 'order-in' ? 'Order In' : comfort === 'dine-out' ? 'Dine Out' : 'Prepare It'}</Text>
                <ChevronDown size={14} color={textMuted} />
              </TouchableOpacity>
              <View style={[styles.verticalSeparator, { backgroundColor: colors.border }]} />
              <TouchableOpacity style={styles.locationBtn} onPress={() => setShowLocationModal(true)}>
                <MapPin size={16} color={textColor} strokeWidth={2} />
                <Text style={[styles.locationText, { color: textColor }]}>{location || 'Set location'}</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.horizontalDivider, { backgroundColor: colors.border }]} />

            {/* Row 2: Filters */}
            <View style={styles.refineRow}>
              <Text style={[styles.refineLabel, { color: textMuted }]}>Refine:</Text>
              <TouchableOpacity style={styles.filterPill}>
                <Text style={[styles.filterPillText, { color: colors.textSecondary }]}>Any Vibe</Text>
                <ChevronDown size={12} color={textMuted} />
              </TouchableOpacity>
              <View style={[styles.filterDot, { backgroundColor: textMuted }]} />
              <TouchableOpacity style={styles.filterPill}>
                <Text style={[styles.filterPillText, { color: colors.textSecondary }]}>Any Cuisine</Text>
                <ChevronDown size={12} color={textMuted} />
              </TouchableOpacity>
            </View>

            {/* Row 3: Actions */}
            <View style={styles.actionRowWrap}>
              <TouchableOpacity style={styles.filterPill}>
                <Text style={[styles.filterPillText, { color: colors.textSecondary }]}>Any Diet</Text>
                <ChevronDown size={12} color={textMuted} />
              </TouchableOpacity>
              <View style={{ flex: 1 }} />
              <TouchableOpacity testID="promote-btn" style={styles.promoteBtn} onPress={() => router.push('/subscription')}>
                <Lock size={14} color={PRIMARY} strokeWidth={2.5} />
                <Text style={styles.promoteBtnText}>Promote</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="discover-btn" style={styles.discoverBtn} onPress={() => router.push('/recommendations')}>
                <Sparkles size={14} color="white" strokeWidth={2.5} />
                <Text style={styles.discoverBtnText}>Discover</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── LOCATION BANNER ── */}
        <TouchableOpacity testID="location-banner" style={[styles.locationBanner, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF5EE' }]} onPress={() => setShowLocationModal(true)}>
          <MapPin size={14} color={PRIMARY} strokeWidth={2.5} />
          <Text style={styles.locationBannerText}>Set your location for personalized discoveries</Text>
        </TouchableOpacity>

        {/* ── SECTIONS ── */}
        <View style={styles.section}>
          <SectionHeader title="Foodie Feed" subtitle="What foodies are eating now" onSeeAll={() => router.push('/foodie-feed')} />
          <FlatList data={foodiePosts.slice(0, 8)} horizontal showsHorizontalScrollIndicator={false}
            keyExtractor={(item, i) => item.post_id || `foodie-${i}`} contentContainerStyle={styles.carousel}
            renderItem={({ item }) => <FoodPostCard post={item} compact onPress={() => item.post_id && router.push({ pathname: '/post-detail', params: { postId: item.post_id } })} />}
            ListEmptyComponent={<View style={[styles.emptyCarousel, { backgroundColor: colors.card }]}><Text style={[styles.emptyText, { color: colors.textMuted }]}>No foodie posts yet</Text></View>}
          />
        </View>

        <View style={styles.section}>
          <SectionHeader title="AI Daily Quests" subtitle="Daily food challenges & AI picks" onSeeAll={() => router.push('/quests')} />
          <FlatList data={dailyQuest ? [{ ...dailyQuest, _type: 'quest' }, { title: `Hidden Gem`, blurb: `Discover the best spot!`, _type: 'ai_pick' }] : []}
            horizontal showsHorizontalScrollIndicator={false} keyExtractor={(_, i) => `quest-${i}`} contentContainerStyle={styles.carousel}
            renderItem={({ item }) => <QuestCard quest={item} isAiPick={item._type === 'ai_pick'} onVerify={() => router.push('/(tabs)/create')} onSkip={() => {}} />}
          />
        </View>

        {feed.restaurants.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Near You" subtitle="Trending restaurants" onSeeAll={() => router.push('/recommendations')} />
            <FlatList data={feed.restaurants} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`} contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <RecommendationCard item={item} compact onPress={() => router.push('/recommendations')} />}
            />
          </View>
        )}

        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated savings" onSeeAll={() => router.push('/recommendations')} />
            <FlatList data={feed.deals} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`} contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <RecommendationCard item={{ ...item, name: item.title }} compact onPress={() => router.push('/recommendations')} />}
            />
          </View>
        )}

        {feed.events.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="This Week" subtitle="Festivals, classes & tastings" onSeeAll={() => router.push('/events')} />
            <FlatList data={feed.events} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `event-${i}`} contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <EventCard event={item} onPress={() => router.push('/events')} />}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 16, fontSize: 15, fontWeight: '500' },

  // Hero
  heroContainer: { position: 'relative', height: 320 },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '70%', backgroundColor: 'rgba(0,0,0,0.5)' },
  orangeBar: { position: 'absolute', left: 16, top: '30%', width: 4, height: 80, backgroundColor: PRIMARY, borderRadius: 2 },
  heroContent: { position: 'absolute', left: 28, top: '30%' },
  heroTitle: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', fontStyle: 'italic', letterSpacing: -0.5 },
  heroSubtitle: { fontSize: 24, fontWeight: '500', color: ACCENT, fontStyle: 'italic' },
  surpriseMe: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  surpriseIcon: { fontSize: 18 },
  surpriseText: { fontSize: 15, fontWeight: '600', color: ACCENT, marginLeft: 6 },

  // Glass panel
  glassPanelWrap: { marginTop: -60, paddingHorizontal: 16, zIndex: 10 },
  glassPanel: { borderRadius: 20, padding: 16 },
  gpRow: { flexDirection: 'row', alignItems: 'center' },
  modeSelector: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeText: { fontSize: 16, fontWeight: '700' },
  verticalSeparator: { width: 1, height: 20, marginHorizontal: 14 },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { fontSize: 15, fontWeight: '600' },
  horizontalDivider: { height: 1, marginVertical: 12 },
  refineRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  refineLabel: { fontSize: 14, fontWeight: '500' },
  filterPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4 },
  filterPillText: { fontSize: 14, fontWeight: '500' },
  filterDot: { width: 4, height: 4, borderRadius: 2 },
  actionRowWrap: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 },
  promoteBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: PRIMARY, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 16 },
  promoteBtnText: { color: PRIMARY, fontSize: 14, fontWeight: '700' },
  discoverBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PRIMARY, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 18 },
  discoverBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  // Location banner
  locationBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginVertical: 16, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 999 },
  locationBannerText: { fontSize: 14, fontWeight: '700', color: PRIMARY },

  // Sections
  section: { marginBottom: 24 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },
  emptyCarousel: { width: SCREEN_W - 32, height: 160, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  emptyText: { fontSize: 14, fontWeight: '500' },
});
