import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, FlatList, Image, ActivityIndicator, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.75;

const PROMPTS = [
  'best brunch near me', 'healthy dinner under $30', 'easy pasta tonight',
  'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen',
];

const TABS = [
  { key: 'dine-out', label: 'Dine Out', icon: 'restaurant-outline' },
  { key: 'order-in', label: 'Order In', icon: 'bag-outline' },
  { key: 'prepare-it', label: 'Prepare It', icon: 'flame-outline' },
];

function ResultCard({ item }: { item: any }) {
  return (
    <View style={cardStyles.card}>
      <Image source={{ uri: item.image || FALLBACK_IMG }} style={cardStyles.img} />
      <View style={cardStyles.body}>
        <Text style={cardStyles.name} numberOfLines={1}>{item.name || item.dish_name || 'Dish'}</Text>
        {item.restaurant && <Text style={cardStyles.sub} numberOfLines={1}>{item.restaurant}</Text>}
        {item.description && <Text style={cardStyles.desc} numberOfLines={2}>{item.description}</Text>}
        <View style={cardStyles.metaRow}>
          {item.cuisine && (
            <View style={cardStyles.pill}>
              <Text style={cardStyles.pillText}>{item.cuisine}</Text>
            </View>
          )}
          {item.price && <Text style={cardStyles.price}>${item.price}</Text>}
          {item.rating && (
            <View style={cardStyles.ratingRow}>
              <Ionicons name="star" size={12} color={COLORS.accent} />
              <Text style={cardStyles.ratingText}>{item.rating}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

export default function SurpriseMeScreen() {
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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={20} color={COLORS.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {viewMode === 'search' ? 'Search Results' : 'Surprise Me'}
            </Text>
            <Text style={styles.headerSub}>AI-powered food discovery</Text>
          </View>
          {viewMode === 'search' && (
            <TouchableOpacity onPress={goBackToSurprise} style={styles.backBtn}>
              <Ionicons name="sparkles" size={16} color={COLORS.primary} />
              <Text style={styles.backBtnText}>New Surprises</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Search bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.gray400} />
          <TextInput
            testID="surprise-search-input"
            style={styles.searchInput}
            placeholder="What are you craving?"
            placeholderTextColor={COLORS.gray400}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={doSearch}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.gray400} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            testID="surprise-search-btn"
            style={styles.searchGoBtn}
            onPress={doSearch}
          >
            <Text style={styles.searchGoBtnText}>Go</Text>
          </TouchableOpacity>
        </View>

        {/* Quick prompts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promptsRow}>
          {PROMPTS.map(p => (
            <TouchableOpacity
              key={p}
              style={styles.promptPill}
              onPress={() => { setQuery(p); }}
            >
              <Text style={styles.promptPillText}>{p}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {searchLoading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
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
              <Ionicons name="search-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyText}>No results found. Try a different query!</Text>
            </View>
          }
        />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.surpriseContent}>
          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={COLORS.primary} />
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
                        {item.description && (
                          <Text style={styles.surpriseCardDesc} numberOfLines={2}>{item.description}</Text>
                        )}
                      </View>
                    </View>
                  )}
                />
              </View>
            ))
          )}
          {!loading && Object.keys(sections).length === 0 && (
            <View style={styles.emptyWrap}>
              <Ionicons name="sparkles-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyText}>No surprises yet. Pull to refresh!</Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.gray50 },
  header: { backgroundColor: COLORS.white, paddingBottom: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.gray100 },
  headerTop: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingTop: SPACING.sm, paddingBottom: SPACING.sm,
  },
  headerIcon: {
    width: 36, height: 36, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(244,196,48,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, ...FONT.bold, color: COLORS.gray900 },
  headerSub: { fontSize: 12, color: COLORS.gray500 },
  backBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.primary,
  },
  backBtnText: { fontSize: 12, ...FONT.semibold, color: COLORS.primary },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: SPACING.md, backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.xl, paddingHorizontal: SPACING.md, height: 48,
    borderWidth: 1, borderColor: COLORS.gray200,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.gray900 },
  searchGoBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.lg,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  searchGoBtnText: { fontSize: 13, ...FONT.bold, color: COLORS.white },

  promptsRow: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, gap: 8 },
  promptPill: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: COLORS.background, borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: 'rgba(255,107,53,0.2)',
  },
  promptPillText: { fontSize: 12, color: COLORS.primary, ...FONT.medium },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.xxl * 2 },
  loadingText: { marginTop: SPACING.md, fontSize: 14, color: COLORS.gray500 },

  surpriseContent: { paddingBottom: SPACING.xxl },
  surpriseSection: { marginTop: SPACING.lg },
  sectionTitle: {
    fontSize: 18, ...FONT.bold, color: COLORS.gray900,
    paddingHorizontal: SPACING.md, marginBottom: SPACING.sm,
  },
  carousel: { paddingLeft: SPACING.md, paddingRight: SPACING.sm, gap: SPACING.md },
  surpriseCard: {
    borderRadius: RADIUS.xl, overflow: 'hidden',
    backgroundColor: COLORS.white,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  surpriseImg: { width: '100%', height: 160, backgroundColor: COLORS.gray200 },
  surpriseBody: { padding: 12 },
  surpriseCardTitle: { fontSize: 14, ...FONT.bold, color: COLORS.gray900 },
  surpriseCardSub: { fontSize: 12, ...FONT.medium, color: COLORS.gray600, marginTop: 2 },
  surpriseCardDesc: { fontSize: 12, color: COLORS.gray500, marginTop: 4, lineHeight: 16 },

  resultsList: { padding: SPACING.md, gap: SPACING.md, paddingBottom: SPACING.xxl },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: SPACING.xxl * 2, gap: SPACING.md },
  emptyText: { fontSize: 14, color: COLORS.gray400, textAlign: 'center' },
});

const cardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row', backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  img: { width: 120, height: 120, backgroundColor: COLORS.gray200 },
  body: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  name: { fontSize: 15, ...FONT.bold, color: COLORS.gray900 },
  sub: { fontSize: 12, ...FONT.medium, color: COLORS.gray600 },
  desc: { fontSize: 12, color: COLORS.gray500, lineHeight: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  pill: { backgroundColor: '#FFF7ED', paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  pillText: { fontSize: 11, color: '#EA580C', ...FONT.medium },
  price: { fontSize: 13, ...FONT.bold, color: COLORS.primary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, ...FONT.semibold, color: COLORS.gray700 },
});
