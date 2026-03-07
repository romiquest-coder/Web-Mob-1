import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, FlatList, Image, ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, RefreshCw, Utensils, ShoppingBag, ChefHat, Sun, Moon } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Ellipse } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.75;
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const GOLD = '#D4A84B';

const PROMPTS = ['best brunch near me', 'healthy dinner under $30', 'easy pasta tonight', 'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen'];
const FILTER_TABS = [
  { key: 'dine-out', label: 'Dine Out', Icon: Utensils },
  { key: 'order-in', label: 'Order In', Icon: ShoppingBag },
  { key: 'prepare-it', label: 'Prepare It', Icon: ChefHat },
];

/* ── FoodQuest Logo SVG ── */
function FoodQuestLogo() {
  return (
    <Svg width={40} height={40} viewBox="0 0 100 100">
      <Rect x="5" y="5" width="90" height="90" rx="16" stroke={GOLD} strokeWidth="4" fill="none" />
      <Path d="M22 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Path d="M18 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M22 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M26 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="22" cy="30" rx="6" ry="3" stroke={GOLD} strokeWidth="1.5" fill="none" />
      <Path d="M78 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Ellipse cx="78" cy="25" rx="5" ry="8" fill={GOLD} />
      <Circle cx="50" cy="50" r="22" stroke={GOLD} strokeWidth="3" fill="none" />
      <Circle cx="50" cy="50" r="18" fill="#1a1a3a" />
      <Path d="M38 45C42 42 48 40 55 42C60 44 65 50 62 58C58 64 48 66 42 62C36 58 35 50 38 45Z" fill="#D4A84B" opacity="0.6" />
      <Path d="M66 66L78 78" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <Path d="M85 75V90" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
      <Path d="M77.5 82.5H92.5" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

function ResultCard({ item, colors }: { item: any; colors: any }) {
  return (
    <View style={[cardStyles.card, { backgroundColor: colors.card }]}>
      <Image source={{ uri: item.image || FALLBACK_IMG }} style={cardStyles.img} />
      <View style={cardStyles.body}>
        <Text style={[cardStyles.name, { color: colors.text }]} numberOfLines={1}>{item.name || item.dish_name || 'Dish'}</Text>
        {item.restaurant && <Text style={[cardStyles.sub, { color: colors.textMuted }]} numberOfLines={1}>{item.restaurant}</Text>}
        {item.description && <Text style={[cardStyles.desc, { color: colors.textSecondary }]} numberOfLines={2}>{item.description}</Text>}
      </View>
    </View>
  );
}

export default function SurpriseMeScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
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
      if (res.ok) setSections((await res.json()).sections || {});
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSurprise(); }, [fetchSurprise]);

  const doSearch = async () => {
    if (!query.trim()) return;
    setSearchLoading(true);
    try {
      const res = await apiFetch('/api/smart/search', { method: 'POST', body: JSON.stringify({ query: query.trim(), location: 'New York' }) });
      if (res.ok) { setSearchResults(await res.json()); setViewMode('search'); }
    } catch {} finally { setSearchLoading(false); }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* TOP NAV */}
      <View style={[styles.navBar, { backgroundColor: colors.background }]}>
        <View style={styles.navLogoRow}>
          <FoodQuestLogo />
          <Text style={styles.navLogoText}><Text style={{ color: PRIMARY }}>Food</Text><Text style={{ color: ACCENT }}>Quest</Text></Text>
        </View>
        <TouchableOpacity style={styles.themeBtn} onPress={toggleTheme}>
          {isDark ? <Sun size={22} color={ACCENT} strokeWidth={2} /> : <Moon size={22} color="#18181B" strokeWidth={2} />}
        </TouchableOpacity>
      </View>

      {/* HERO */}
      <View style={styles.heroSection}>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80' }} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={18} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.heroTitle}>Surprise Me <Text style={{ color: PRIMARY }}>!</Text></Text>
          <Text style={styles.heroSubtitle}>Tell us what you're craving — AI finds the best picks</Text>

          <View style={styles.searchBar}>
            <Search size={18} color="#A1A1AA" strokeWidth={2.5} />
            <TextInput testID="surprise-search-input" style={styles.searchInput} placeholder="e.g., vegan brunch, late-night ramen..." placeholderTextColor="#71717A" value={query} onChangeText={setQuery} onSubmitEditing={doSearch} returnKeyType="search" />
            <TouchableOpacity testID="surprise-search-btn" style={styles.searchGoBtn} onPress={doSearch}>
              <Search size={16} color="white" strokeWidth={2.5} />
              <Text style={styles.searchGoBtnText}>Search</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.promptsSection}>
            <Text style={styles.tryLabel}>Try:</Text>
            <View style={styles.promptsWrap}>
              {PROMPTS.map(p => <TouchableOpacity key={p} style={styles.promptPill} onPress={() => setQuery(p)}><Text style={styles.promptPillText}>{p}</Text></TouchableOpacity>)}
            </View>
          </View>
        </View>
      </View>

      {/* FILTER TABS */}
      <View style={[styles.filterTabsRow, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        {FILTER_TABS.map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity key={tab.key} style={styles.filterTab} onPress={() => setActiveTab(tab.key)}>
              <tab.Icon size={16} color={isActive ? colors.text : colors.textMuted} strokeWidth={isActive ? 2.5 : 2} />
              <Text style={[styles.filterTabText, { color: isActive ? colors.text : colors.textMuted }, isActive && styles.filterTabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity style={styles.newSurprisesBtn} onPress={fetchSurprise}>
          <RefreshCw size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={styles.newSurprisesBtnText}>New Surprises</Text>
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      {searchLoading ? (
        <View style={styles.loadingWrap}><ActivityIndicator size="large" color={PRIMARY} /><Text style={[styles.loadingText, { color: colors.textMuted }]}>AI is searching...</Text></View>
      ) : viewMode === 'search' && searchResults ? (
        <FlatList data={searchResults.results || searchResults.restaurants || searchResults.dishes || []} keyExtractor={(item, i) => item.id || `result-${i}`}
          contentContainerStyle={[styles.resultsList, { paddingBottom: 100 }]}
          renderItem={({ item }) => <ResultCard item={item} colors={colors} />}
          ListEmptyComponent={<View style={styles.emptyWrap}><Text style={[styles.emptyText, { color: colors.textMuted }]}>No results found. Try a different query!</Text></View>}
        />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.surpriseContent, { paddingBottom: 100 }]}>
          {loading ? (
            <View style={styles.loadingWrap}><ActivityIndicator size="large" color={PRIMARY} /><Text style={[styles.loadingText, { color: colors.textMuted }]}>Cooking up surprises...</Text></View>
          ) : (
            Object.entries(sections).map(([sectionName, items]) => (
              <View key={sectionName} style={styles.surpriseSection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{sectionName}</Text>
                <FlatList data={Array.isArray(items) ? items : []} horizontal showsHorizontalScrollIndicator={false}
                  keyExtractor={(item, i) => `${sectionName}-${i}`} contentContainerStyle={styles.carousel}
                  renderItem={({ item }) => (
                    <View style={[styles.surpriseCard, { width: CARD_W, backgroundColor: colors.card }]}>
                      <Image source={{ uri: item.image || FALLBACK_IMG }} style={styles.surpriseImg} />
                      <View style={styles.surpriseBody}>
                        <Text style={[styles.surpriseCardTitle, { color: colors.text }]} numberOfLines={1}>{item.name || item.dish_name || item.title || 'Dish'}</Text>
                        {item.restaurant && <Text style={[styles.surpriseCardSub, { color: colors.textMuted }]} numberOfLines={1}>{item.restaurant}</Text>}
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
  safe: { flex: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLogoText: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  themeBtn: { padding: 8, borderRadius: 20 },
  heroSection: { position: 'relative', minHeight: 360 },
  heroImage: { width: '100%', height: '100%', position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  heroContent: { padding: 16, paddingTop: 12 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  backText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  heroTitle: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  heroSubtitle: { fontSize: 15, color: 'rgba(255,255,255,0.8)', marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(50,50,50,0.9)', borderRadius: 28, paddingLeft: 16, paddingRight: 4, height: 52 },
  searchInput: { flex: 1, fontSize: 15, color: '#FFFFFF', fontWeight: '500' },
  searchGoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10 },
  searchGoBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  promptsSection: { marginTop: 16 },
  tryLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: '600', marginBottom: 10 },
  promptsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  promptPill: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  promptPillText: { fontSize: 13, color: '#FFFFFF', fontWeight: '500' },
  filterTabsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  filterTab: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  filterTabText: { fontSize: 14, fontWeight: '500' },
  filterTabTextActive: { fontWeight: '700' },
  newSurprisesBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 'auto', backgroundColor: '#FF6B35', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  newSurprisesBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  loadingText: { marginTop: 12, fontSize: 15, fontWeight: '500' },
  surpriseContent: {},
  surpriseSection: { marginTop: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '800', paddingHorizontal: 16, marginBottom: 12 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },
  surpriseCard: { borderRadius: 20, overflow: 'hidden' },
  surpriseImg: { width: '100%', height: 160 },
  surpriseBody: { padding: 12 },
  surpriseCardTitle: { fontSize: 15, fontWeight: '700' },
  surpriseCardSub: { fontSize: 13, marginTop: 2 },
  resultsList: { padding: 16, gap: 12 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, textAlign: 'center' },
});

const cardStyles = StyleSheet.create({
  card: { flexDirection: 'row', borderRadius: 20, overflow: 'hidden' },
  img: { width: 100, height: 100 },
  body: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  name: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 13 },
  desc: { fontSize: 13, lineHeight: 18 },
});
