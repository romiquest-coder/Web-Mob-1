import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, FlatList, Image, ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, RefreshCw, Utensils, ShoppingBag, ChefHat } from 'lucide-react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.75;
const DARK_BG = '#1C1C1C';
const GLASS_BG = 'rgba(45,45,45,0.95)';
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';

const PROMPTS = [
  'best brunch near me', 'healthy dinner under $30', 'easy pasta tonight',
  'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen',
];

const FILTER_TABS = [
  { key: 'dine-out', label: 'Dine Out', Icon: Utensils },
  { key: 'order-in', label: 'Order In', Icon: ShoppingBag },
  { key: 'prepare-it', label: 'Prepare It', Icon: ChefHat },
];

/* ── FoodQuest Logo SVG ─────────────────────────── */
function FoodQuestLogo() {
  return (
    <View style={{ width: 36, height: 36 }}>
      <Svg width={36} height={36} viewBox="0 0 40 40">
        <Rect x="2" y="2" width="36" height="36" rx="8" stroke="#FF6B35" strokeWidth="2" fill="none" />
        <Circle cx="20" cy="16" r="8" stroke="#00CED1" strokeWidth="1.5" fill="none" />
        <Path d="M10 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M8 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M12 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M30 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M30 10C32 10 33 12 33 14C33 16 31 17 30 17" stroke="#FFD700" strokeWidth="1" fill="none" />
        <Path d="M35 5V11" stroke="#FF6B35" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M32 8H38" stroke="#FF6B35" strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function ResultCard({ item }: { item: any }) {
  return (
    <View style={cardStyles.card}>
      <Image source={{ uri: item.image || FALLBACK_IMG }} style={cardStyles.img} />
      <View style={cardStyles.body}>
        <Text style={cardStyles.name} numberOfLines={1}>{item.name || item.dish_name || 'Dish'}</Text>
        {item.restaurant && <Text style={cardStyles.sub} numberOfLines={1}>{item.restaurant}</Text>}
        {item.description && <Text style={cardStyles.desc} numberOfLines={2}>{item.description}</Text>}
      </View>
    </View>
  );
}

export default function SurpriseMeScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'surprise' | 'search'>('surprise');
  const [activeTab, setActiveTab] = useState('dine-out');
  const [sections, setSections] = useState<Record<string, any[]>>({});
  const [searchResults, setSearchResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);

  const fetchSurprise = useCallback(async () => {
    setLoading(true);
    try {
      const hour = new Date().getHours();
      const vibe = hour < 11 ? 'morning' : hour < 15 ? 'lunch' : hour < 18 ? 'afternoon' : hour < 22 ? 'evening' : 'late-night';
      const res = await fetch(`${API_URL}/api/surprise-me?location=New%20York&vibe=${vibe}`);
      if (res.ok) {
        const data = await res.json();
        setSections(data.sections || {});
      }
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSurprise(); }, [fetchSurprise]);

  const doSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearchLoading(true);
    try {
      const res = await apiFetch('/api/smart/search', {
        method: 'POST',
        body: JSON.stringify({ query: q, location: 'New York' }),
      });
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
        setViewMode('search');
      }
    } catch {} finally { setSearchLoading(false); }
  };

  const goBackToSurprise = () => {
    setViewMode('surprise');
    setSearchResults(null);
    setQuery('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── TOP NAV BAR ── */}
      <View style={styles.navBar}>
        <View style={styles.navLogoRow}>
          <FoodQuestLogo />
          <Text style={styles.navLogoText}>
            <Text style={{ color: PRIMARY }}>Food</Text>
            <Text style={{ color: ACCENT }}>Quest</Text>
          </Text>
        </View>
        <TouchableOpacity style={styles.phoneIcon}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Rect x="5" y="2" width="14" height="20" rx="2" stroke={PRIMARY} strokeWidth="2" fill="none" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── HERO SECTION WITH SEARCH ── */}
      <View style={styles.heroSection}>
        <Image
          source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80' }}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <View style={styles.heroOverlay} />
        
        <View style={styles.heroContent}>
          {/* Back Button */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={18} color="#FFFFFF" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          {/* Title */}
          <Text style={styles.heroTitle}>Surprise Me <Text style={{ color: PRIMARY }}>!</Text></Text>
          <Text style={styles.heroSubtitle}>Tell us what you're craving — AI finds the best picks</Text>

          {/* Search Bar */}
          <View style={styles.searchBar}>
            <Search size={18} color="#A1A1AA" />
            <TextInput
              testID="surprise-search-input"
              style={styles.searchInput}
              placeholder="e.g., vegan brunch, late-night ramen..."
              placeholderTextColor="#71717A"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={doSearch}
              returnKeyType="search"
            />
            <TouchableOpacity
              testID="surprise-search-btn"
              style={styles.searchGoBtn}
              onPress={doSearch}
            >
              <Search size={16} color="white" />
              <Text style={styles.searchGoBtnText}>Search</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Prompts */}
          <View style={styles.promptsSection}>
            <Text style={styles.tryLabel}>Try:</Text>
            <View style={styles.promptsWrap}>
              {PROMPTS.map(p => (
                <TouchableOpacity
                  key={p}
                  style={styles.promptPill}
                  onPress={() => setQuery(p)}
                >
                  <Text style={styles.promptPillText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* ── FILTER TABS ── */}
      <View style={styles.filterTabsRow}>
        {FILTER_TABS.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterTab, isActive && styles.filterTabActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <tab.Icon size={16} color={isActive ? '#FFFFFF' : '#A1A1AA'} />
              <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity style={styles.newSurprisesBtn} onPress={fetchSurprise}>
          <RefreshCw size={14} color="#FFFFFF" />
          <Text style={styles.newSurprisesBtnText}>New Surprises</Text>
        </TouchableOpacity>
      </View>

      {/* ── CONTENT ── */}
      {searchLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={PRIMARY} />
          <Text style={styles.loadingText}>AI is searching...</Text>
        </View>
      ) : viewMode === 'search' && searchResults ? (
        <FlatList
          data={searchResults.results || searchResults.restaurants || searchResults.dishes || []}
          keyExtractor={(item, i) => item.id || `result-${i}`}
          contentContainerStyle={styles.resultsList}
          renderItem={({ item }) => <ResultCard item={item} />}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No results found. Try a different query!</Text>
            </View>
          }
        />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.surpriseContent}>
          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={PRIMARY} />
              <Text style={styles.loadingText}>Cooking up surprises...</Text>
            </View>
          ) : (
            Object.entries(sections).map(([sectionName, items]) => (
              <View key={sectionName} style={styles.surpriseSection}>
                <Text style={styles.sectionTitle}>{sectionName}</Text>
                <FlatList
                  data={Array.isArray(items) ? items : []}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item, i) => `${sectionName}-${i}`}
                  contentContainerStyle={styles.carousel}
                  renderItem={({ item }) => (
                    <View style={[styles.surpriseCard, { width: CARD_W }]}>
                      <Image source={{ uri: item.image || FALLBACK_IMG }} style={styles.surpriseImg} />
                      <View style={styles.surpriseBody}>
                        <Text style={styles.surpriseCardTitle} numberOfLines={1}>
                          {item.name || item.dish_name || item.title || 'Dish'}
                        </Text>
                        {item.restaurant && (
                          <Text style={styles.surpriseCardSub} numberOfLines={1}>{item.restaurant}</Text>
                        )}
                      </View>
                    </View>
                  )}
                />
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  
  // Nav
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARK_BG,
  },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navLogoText: { fontSize: 20, fontWeight: '700' },
  phoneIcon: { padding: 4 },

  // Hero
  heroSection: { position: 'relative', minHeight: 360 },
  heroImage: { width: '100%', height: '100%', position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  heroContent: { padding: 16, paddingTop: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  backText: { color: '#FFFFFF', fontSize: 14 },
  heroTitle: { fontSize: 28, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 16 },

  // Search
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(50,50,50,0.9)', borderRadius: 28,
    paddingLeft: 16, paddingRight: 4, height: 52,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#FFFFFF' },
  searchGoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: PRIMARY, borderRadius: 24,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  searchGoBtnText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },

  // Prompts
  promptsSection: { marginTop: 16 },
  tryLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginBottom: 10 },
  promptsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  promptPill: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  promptPillText: { fontSize: 12, color: '#FFFFFF' },

  // Filter tabs
  filterTabsRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#FFFFFF',
    borderBottomWidth: 1, borderBottomColor: '#E4E4E7',
  },
  filterTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
  },
  filterTabActive: {},
  filterTabText: { fontSize: 13, color: '#71717A' },
  filterTabTextActive: { color: '#18181B', fontWeight: '600' },
  newSurprisesBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginLeft: 'auto',
    backgroundColor: '#18181B', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  newSurprisesBtnText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },

  // Loading
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#71717A' },

  // Surprise content
  surpriseContent: { paddingBottom: 32 },
  surpriseSection: { marginTop: 20 },
  sectionTitle: {
    fontSize: 18, fontWeight: '700', color: '#18181B',
    paddingHorizontal: 16, marginBottom: 12,
  },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },
  surpriseCard: {
    borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  surpriseImg: { width: '100%', height: 160, backgroundColor: '#E4E4E7' },
  surpriseBody: { padding: 12 },
  surpriseCardTitle: { fontSize: 14, fontWeight: '700', color: '#18181B' },
  surpriseCardSub: { fontSize: 12, color: '#71717A', marginTop: 2 },

  // Results
  resultsList: { padding: 16, gap: 12, paddingBottom: 32 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 14, color: '#71717A', textAlign: 'center' },
});

const cardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  img: { width: 100, height: 100, backgroundColor: '#E4E4E7' },
  body: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  name: { fontSize: 15, fontWeight: '700', color: '#18181B' },
  sub: { fontSize: 12, color: '#71717A' },
  desc: { fontSize: 12, color: '#A1A1AA', lineHeight: 16 },
});
