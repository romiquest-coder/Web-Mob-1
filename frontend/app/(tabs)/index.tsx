import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput,
  Image, FlatList, ActivityIndicator, RefreshControl, Dimensions, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin, Lock, Sparkles, ChevronDown, Home as HomeIcon, UtensilsCrossed, ChefHat, Sun, Moon, X, Navigation, Search } from 'lucide-react-native';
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

const HERO_CONTENT = {
  'order-in': { title: 'Order Delivered', subtitle: 'to your door', image: 'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=1200&q=80' },
  'dine-out': { title: 'Discover', subtitle: 'local gems tonight', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80' },
  'prepare-it': { title: 'Cook Like a Chef', subtitle: 'at home tonight', image: 'https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=1200&q=80' },
};

/* ── Enhanced Uber-like Location Search Modal ── */
function LocationSearchModal({ visible, onClose, onSelect }: { visible: boolean; onClose: () => void; onSelect: (loc: string) => void }) {
  const { colors, isDark } = useTheme();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<{home?: string; work?: string}>({});
  const [recentLocations, setRecentLocations] = useState<string[]>([]);
  const [editingLabel, setEditingLabel] = useState<'home' | 'work' | null>(null);
  const debounceRef = useRef<any>(null);
  const inputRef = useRef<TextInput>(null);

  const POPULAR = ['New York', 'Los Angeles', 'Chicago', 'Miami', 'San Francisco', 'Seattle', 'Austin', 'Boston', 'Denver', 'Portland', 'Sydney'];

  // Load saved addresses & recents from AsyncStorage
  useEffect(() => {
    (async () => {
      try {
        const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
        const saved = await AsyncStorage.getItem('fq_saved_addresses');
        const recent = await AsyncStorage.getItem('fq_recent_locations');
        if (saved) setSavedAddresses(JSON.parse(saved));
        if (recent) setRecentLocations(JSON.parse(recent));
      } catch {}
    })();
  }, [visible]);

  // Save to AsyncStorage helper
  const persistSaved = async (data: {home?: string; work?: string}) => {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.setItem('fq_saved_addresses', JSON.stringify(data));
    } catch {}
  };
  const addRecent = async (loc: string) => {
    const updated = [loc, ...recentLocations.filter(r => r !== loc)].slice(0, 5);
    setRecentLocations(updated);
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.setItem('fq_recent_locations', JSON.stringify(updated));
    } catch {}
  };

  // Debounced search using Google Places
  const searchPlaces = useCallback(async (text: string) => {
    if (text.length < 2) { setResults([]); return; }
    setSearching(true);
    try {
      const res = await fetch(`${API_URL}/api/places/search?q=${encodeURIComponent(text)}&limit=6`);
      if (res.ok) {
        const data = await res.json();
        setResults((data.places || []).map((p: any) => ({
          name: p.name,
          address: p.address,
          city: p.address?.split(',').slice(-2, -1)[0]?.trim() || p.address?.split(',')[1]?.trim() || '',
        })));
      }
    } catch {} finally { setSearching(false); }
  }, []);

  const handleTextChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchPlaces(text), 350);
  };

  const handleSelect = (loc: string) => {
    if (editingLabel) {
      // We're setting a saved address
      const updated = { ...savedAddresses, [editingLabel]: loc };
      setSavedAddresses(updated);
      persistSaved(updated);
      setEditingLabel(null);
      setQuery('');
      setResults([]);
      return;
    }
    addRecent(loc);
    onSelect(loc);
    onClose();
    setQuery('');
    setResults([]);
  };

  const removeSaved = async (label: 'home' | 'work') => {
    const updated = { ...savedAddresses };
    delete updated[label];
    setSavedAddresses(updated);
    persistSaved(updated);
  };

  useEffect(() => {
    if (visible) setTimeout(() => inputRef.current?.focus(), 300);
    if (!visible) { setQuery(''); setResults([]); setEditingLabel(null); }
  }, [visible]);

  const inputBg = isDark ? 'rgba(255,255,255,0.06)' : '#F4F4F5';
  const inputBorder = isDark ? 'rgba(255,255,255,0.1)' : '#E5E7EB';
  const chipBg = isDark ? 'rgba(255,255,255,0.05)' : '#FAFAFA';
  const orangeBg = isDark ? 'rgba(255,107,53,0.12)' : '#FFF7ED';

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableOpacity style={locStyles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={[locStyles.sheet, { backgroundColor: colors.card }]} activeOpacity={1}>
          {/* Handle */}
          <View style={[locStyles.handle, { backgroundColor: isDark ? 'rgba(255,255,255,0.15)' : '#D4D4D8' }]} />

          <View style={locStyles.headerRow}>
            <Text style={[locStyles.title, { color: colors.text }]}>
              {editingLabel ? `Set ${editingLabel === 'home' ? 'Home' : 'Work'} address` : 'Where are you?'}
            </Text>
            <TouchableOpacity onPress={() => { if (editingLabel) setEditingLabel(null); else onClose(); }} style={[locStyles.closeBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}>
              {editingLabel ? <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>Cancel</Text> : <X size={18} color={colors.textMuted} />}
            </TouchableOpacity>
          </View>

          {/* Search input */}
          <View style={[locStyles.searchBar, { backgroundColor: inputBg, borderColor: inputBorder }]}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              ref={inputRef}
              style={[locStyles.searchInput, { color: colors.text }]}
              placeholder={editingLabel ? `Search ${editingLabel} address...` : 'Search city, neighborhood, or place...'}
              placeholderTextColor={colors.textMuted}
              value={query}
              onChangeText={handleTextChange}
              autoCapitalize="words"
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
                <X size={16} color={colors.textMuted} />
              </TouchableOpacity>
            )}
            {searching && <ActivityIndicator size="small" color={PRIMARY} style={{ marginLeft: 4 }} />}
          </View>

          <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* ── SEARCH RESULTS ── */}
            {query.length >= 2 ? (
              <>
                {results.length > 0 && (
                  <>
                    <Text style={[locStyles.sectionLabel, { color: colors.textMuted }]}>PLACES</Text>
                    {results.map((place, i) => (
                      <TouchableOpacity
                        key={`place-${i}`}
                        style={[locStyles.resultRow, { borderBottomColor: colors.border }]}
                        onPress={() => handleSelect(place.city || place.address?.split(',')[0] || place.name)}
                      >
                        <View style={[locStyles.pinCircle, { backgroundColor: orangeBg }]}>
                          <MapPin size={14} color={PRIMARY} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[locStyles.resultName, { color: colors.text }]} numberOfLines={1}>{place.name}</Text>
                          <Text style={[locStyles.resultAddr, { color: colors.textMuted }]} numberOfLines={1}>{place.address}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </>
                )}
                {!searching && (
                  <TouchableOpacity
                    style={[locStyles.resultRow, { borderBottomColor: colors.border }]}
                    onPress={() => handleSelect(query.trim())}
                  >
                    <View style={[locStyles.pinCircle, { backgroundColor: orangeBg }]}>
                      <Search size={14} color={PRIMARY} />
                    </View>
                    <Text style={[locStyles.resultName, { color: PRIMARY, fontWeight: '700' }]}>Use "{query.trim()}"</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : (
              <>
                {/* ── USE CURRENT LOCATION ── */}
                {!editingLabel && (
                  <TouchableOpacity style={[locStyles.currentBtn, { borderColor: PRIMARY }]} onPress={() => handleSelect('Current Location')}>
                    <Navigation size={18} color={PRIMARY} />
                    <Text style={locStyles.currentText}>Use Current Location</Text>
                  </TouchableOpacity>
                )}

                {/* ── SAVED ADDRESSES ── */}
                <Text style={[locStyles.sectionLabel, { color: colors.textMuted }]}>SAVED PLACES</Text>

                {/* Home */}
                <TouchableOpacity
                  style={[locStyles.savedRow, { backgroundColor: chipBg, borderColor: colors.border }]}
                  onPress={() => savedAddresses.home ? handleSelect(savedAddresses.home) : setEditingLabel('home')}
                >
                  <View style={[locStyles.savedIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.15)' : '#EFF6FF' }]}>
                    <HomeIcon size={18} color="#3B82F6" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[locStyles.savedLabel, { color: colors.text }]}>Home</Text>
                    <Text style={[locStyles.savedAddr, { color: colors.textMuted }]} numberOfLines={1}>
                      {savedAddresses.home || 'Add home address'}
                    </Text>
                  </View>
                  {savedAddresses.home ? (
                    <View style={locStyles.savedActions}>
                      <TouchableOpacity onPress={() => setEditingLabel('home')} style={locStyles.editBtn}>
                        <Text style={{ fontSize: 12, color: PRIMARY, fontWeight: '600' }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => removeSaved('home')}>
                        <X size={14} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={[locStyles.addBadge, { backgroundColor: isDark ? 'rgba(59,130,246,0.15)' : '#EFF6FF' }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#3B82F6' }}>Add</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Work */}
                <TouchableOpacity
                  style={[locStyles.savedRow, { backgroundColor: chipBg, borderColor: colors.border }]}
                  onPress={() => savedAddresses.work ? handleSelect(savedAddresses.work) : setEditingLabel('work')}
                >
                  <View style={[locStyles.savedIcon, { backgroundColor: isDark ? 'rgba(168,85,247,0.15)' : '#FAF5FF' }]}>
                    <UtensilsCrossed size={18} color="#A855F7" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[locStyles.savedLabel, { color: colors.text }]}>Work</Text>
                    <Text style={[locStyles.savedAddr, { color: colors.textMuted }]} numberOfLines={1}>
                      {savedAddresses.work || 'Add work address'}
                    </Text>
                  </View>
                  {savedAddresses.work ? (
                    <View style={locStyles.savedActions}>
                      <TouchableOpacity onPress={() => setEditingLabel('work')} style={locStyles.editBtn}>
                        <Text style={{ fontSize: 12, color: PRIMARY, fontWeight: '600' }}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => removeSaved('work')}>
                        <X size={14} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={[locStyles.addBadge, { backgroundColor: isDark ? 'rgba(168,85,247,0.15)' : '#FAF5FF' }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#A855F7' }}>Add</Text>
                    </View>
                  )}
                </TouchableOpacity>

                {/* ── RECENT LOCATIONS ── */}
                {recentLocations.length > 0 && (
                  <>
                    <Text style={[locStyles.sectionLabel, { color: colors.textMuted, marginTop: 16 }]}>RECENT</Text>
                    {recentLocations.map((loc, i) => (
                      <TouchableOpacity
                        key={`recent-${i}`}
                        style={[locStyles.resultRow, { borderBottomColor: colors.border }]}
                        onPress={() => handleSelect(loc)}
                      >
                        <View style={[locStyles.pinCircle, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F4F4F5' }]}>
                          <MapPin size={14} color={colors.textMuted} />
                        </View>
                        <Text style={[locStyles.resultName, { color: colors.text }]}>{loc}</Text>
                      </TouchableOpacity>
                    ))}
                  </>
                )}

                {/* ── POPULAR CITIES ── */}
                <Text style={[locStyles.sectionLabel, { color: colors.textMuted, marginTop: 16 }]}>POPULAR CITIES</Text>
                {POPULAR.map(city => (
                  <TouchableOpacity
                    key={city}
                    style={[locStyles.resultRow, { borderBottomColor: colors.border }]}
                    onPress={() => handleSelect(city)}
                  >
                    <View style={[locStyles.pinCircle, { backgroundColor: orangeBg }]}>
                      <MapPin size={14} color={PRIMARY} />
                    </View>
                    <Text style={[locStyles.resultName, { color: colors.text }]}>{city}</Text>
                  </TouchableOpacity>
                ))}
              </>
            )}
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const locStyles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '85%' },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: '800' },
  closeBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 16, borderWidth: 1.5,
    paddingHorizontal: 14, height: 52, marginBottom: 14,
  },
  searchInput: { flex: 1, fontSize: 15, fontWeight: '500' },
  currentBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderWidth: 2, borderRadius: 14, marginBottom: 14 },
  currentText: { fontSize: 15, fontWeight: '700', color: PRIMARY },
  sectionLabel: { fontSize: 11, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1.5 },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  pinCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  resultName: { fontSize: 15, fontWeight: '600' },
  resultAddr: { fontSize: 12, marginTop: 1 },
  savedRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 8,
  },
  savedIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  savedLabel: { fontSize: 15, fontWeight: '700' },
  savedAddr: { fontSize: 12, marginTop: 1 },
  savedActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  editBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  addBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
});

/* ── Top Navigation Bar ── */
function TopNavBar({ location, onLocationPress }: { location: string; onLocationPress: () => void }) {
  const { colors, toggleTheme, isDark } = useTheme();
  return (
    <View style={[nav.bar, { backgroundColor: colors.background }]}>
      <View style={nav.logoRow}>
        <Image source={require('../../assets/images/logo.png')} style={nav.logoImg} />
        <Text style={nav.logoText}>
          <Text style={nav.logoFood}>Food</Text>
          <Text style={nav.logoQuest}>Quest</Text>
        </Text>
      </View>
      <TouchableOpacity testID="theme-toggle" style={nav.themeBtn} onPress={toggleTheme}>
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
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoImg: { width: 40, height: 40 },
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

  // Fix: Discover uses POST method
  const handleDiscover = () => {
    router.push({
      pathname: '/recommendations',
      params: { comfort, location },
    });
  };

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
      <LocationSearchModal visible={showLocationModal} onClose={() => setShowLocationModal(false)} onSelect={setLocation} />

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
                <MapPin size={16} color={PRIMARY} strokeWidth={2.5} />
                <Text style={[styles.locationText, { color: textColor }]} numberOfLines={1}>{location || 'Set location'}</Text>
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
              <TouchableOpacity testID="discover-btn" style={styles.discoverBtn} onPress={handleDiscover}>
                <Sparkles size={14} color="white" strokeWidth={2.5} />
                <Text style={styles.discoverBtnText}>Discover</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── SECTIONS (no duplicate location banner) ── */}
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
            <SectionHeader title="Near You" subtitle="Trending restaurants" onSeeAll={() => router.push({ pathname: '/recommendations', params: { comfort, location } })} />
            <FlatList data={feed.restaurants} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `rest-${i}`} contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <RecommendationCard item={item} compact onPress={() => router.push({ pathname: '/recommendations', params: { comfort, location } })} />}
            />
          </View>
        )}

        {feed.deals.length > 0 && (
          <View style={styles.section}>
            <SectionHeader title="Today's Deals" subtitle="AI-curated savings" onSeeAll={() => router.push({ pathname: '/recommendations', params: { comfort, location } })} />
            <FlatList data={feed.deals} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(item, i) => item.id || `deal-${i}`} contentContainerStyle={styles.carousel}
              renderItem={({ item }) => <RecommendationCard item={{ ...item, name: item.title }} compact onPress={() => router.push({ pathname: '/recommendations', params: { comfort, location } })} />}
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

  glassPanelWrap: { marginTop: -70, paddingHorizontal: 16, zIndex: 10 },
  glassPanel: { borderRadius: 20, padding: 16 },
  gpRow: { flexDirection: 'row', alignItems: 'center' },
  modeSelector: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modeText: { fontSize: 16, fontWeight: '700' },
  verticalSeparator: { width: 1, height: 20, marginHorizontal: 14 },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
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

  section: { marginTop: 20, marginBottom: 4 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },
  emptyCarousel: { width: SCREEN_W - 32, height: 160, alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  emptyText: { fontSize: 14, fontWeight: '500' },
});
