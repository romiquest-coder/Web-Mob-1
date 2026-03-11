import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, FlatList, Image, ActivityIndicator, Dimensions, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, RefreshCw, Utensils, ShoppingBag, ChefHat, Sun, Moon, MessageCircle, ThumbsDown, Check, MapPin, Camera, ExternalLink, Bookmark, Share2, Star, Award } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import { apiFetch } from '../../src/utils/api';
import AIChatPanel from '../../src/components/AIChatPanel';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = SCREEN_W * 0.8;
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';

const PROMPTS = ['best brunch near me', 'healthy dinner under $30', 'easy pasta tonight', 'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen'];
const FILTER_TABS = [
  { key: 'dine-out', label: 'Dine Out', Icon: Utensils },
  { key: 'order-in', label: 'Order In', Icon: ShoppingBag },
  { key: 'prepare-it', label: 'Prepare It', Icon: ChefHat },
];

/* ── FoodCard V2 RecommendationCard ── */
function FoodCardV2({ item, colors, isDark, activeTab }: { item: any; colors: any; isDark: boolean; activeTab: string }) {
  const [notMyVibe, setNotMyVibe] = useState(false);
  const [vibeLoading, setVibeLoading] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimMsg, setClaimMsg] = useState('');

  const hasPhoto = !!(item.image && item.image !== FALLBACK_IMG && !item.image.includes('unsplash'));
  const imgUri = item.image || FALLBACK_IMG;
  const dishName = item.name || item.dish_name || item.title || 'Dish';
  const restaurant = item.restaurant || item.venue_name || '';
  const location = (item.location || '').split(',')[0];
  const reason = item.whyItFits || item.description || item.why_this || '';
  const tags = item.tags || [];
  const isCookMode = activeTab === 'prepare-it';

  const handleNotMyVibe = async () => {
    if (notMyVibe) return;
    setVibeLoading(true);
    try {
      await apiFetch('/api/preferences/not-my-vibe', {
        method: 'POST',
        body: JSON.stringify({
          item_name: dishName,
          cuisine: item.cuisine || '',
          category: activeTab.replace('-', '_'),
          reason: 'not_interested',
          source: 'surprise_me',
        }),
      });
      setNotMyVibe(true);
    } catch {} finally { setVibeLoading(false); }
  };

  const handleClaim = async () => {
    if (claimed || claimLoading) return;
    setClaimLoading(true);
    try {
      const mode = activeTab.replace('-', '_');
      const res = await apiFetch('/api/claims', {
        method: 'POST',
        body: JSON.stringify({
          dish_name: dishName,
          venue_name: restaurant,
          cuisine: item.cuisine || '',
          mode,
          has_photo: hasPhoto,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setClaimed(true);
        setClaimMsg(data.message || `+${data.points_awarded} pts${data.is_first_claim ? ' — First Claim!' : ''}`);
      } else {
        const err = await res.json().catch(() => ({}));
        Alert.alert('Claim', err.detail || err.message || 'Could not claim right now');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please try again.');
    } finally { setClaimLoading(false); }
  };

  return (
    <View style={[cs.card, { width: CARD_W, backgroundColor: colors.card }]}>
      {/* Image section */}
      {hasPhoto ? (
        <Image source={{ uri: imgUri }} style={cs.img} />
      ) : (
        <View style={[cs.noPhotoBox, { backgroundColor: isDark ? '#1E1E2E' : '#F4F4F5' }]}>
          <MapPin size={28} color={colors.textMuted} />
          <Text style={[cs.noPhotoVenue, { color: colors.text }]}>{restaurant || 'Unknown Venue'}</Text>
          {location ? <Text style={[cs.noPhotoLoc, { color: colors.textMuted }]}>{location}</Text> : null}
          <View style={cs.noPhotoNudge}>
            <Camera size={14} color={PRIMARY} />
            <Text style={cs.noPhotoNudgeText}>No pic yet — snap yours!</Text>
          </View>
        </View>
      )}

      {/* Content */}
      <View style={cs.content}>
        <Text style={[cs.dishName, { color: colors.text }]} numberOfLines={1}>{dishName}</Text>
        {(restaurant || location) && (
          <Text style={[cs.restaurantName, { color: colors.textMuted }]} numberOfLines={1}>
            {restaurant}{restaurant && location ? ' · ' : ''}{location}
          </Text>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <View style={cs.tagsRow}>
            {tags.slice(0, 3).map((t: string, i: number) => (
              <View key={i} style={[cs.tag, { backgroundColor: isDark ? 'rgba(255,107,53,0.1)' : '#FFF7ED' }]}>
                <Text style={cs.tagText}>{t.replace(/_/g, ' ')}</Text>
              </View>
            ))}
          </View>
        )}

        {reason ? <Text style={[cs.aiReason, { color: colors.textSecondary }]} numberOfLines={2}>"{reason}"</Text> : null}

        {!hasPhoto && (
          <View style={[cs.claimNudge, { backgroundColor: isDark ? 'rgba(255,107,53,0.08)' : '#FFF7ED' }]}>
            <Award size={14} color={PRIMARY} />
            <Text style={[cs.claimNudgeText, { color: PRIMARY }]}>Be the first to claim this spot!</Text>
          </View>
        )}

        {/* Engagement bar */}
        <View style={[cs.engagementBar, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
          <TouchableOpacity style={cs.engBtn}>
            <Bookmark size={18} color={colors.text} />
            <Text style={[cs.engLabel, { color: colors.textMuted }]}>FoodList</Text>
          </TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}>
            <Camera size={18} color={colors.text} />
            <Text style={[cs.engLabel, { color: colors.textMuted }]}>FoodCard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Star size={14} color="#FBBF24" fill="#FBBF24" />
              <Text style={[cs.googleG, { color: colors.text }]}>G</Text>
            </View>
            <Text style={[cs.engLabel, { color: colors.textMuted }]}>Reviews</Text>
          </TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}>
            <Share2 size={18} color={colors.text} />
            <Text style={[cs.engLabel, { color: colors.textMuted }]}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* Not My Vibe */}
        <TouchableOpacity style={cs.notVibeBtn} onPress={handleNotMyVibe} disabled={notMyVibe || vibeLoading}>
          {vibeLoading ? <ActivityIndicator size="small" color={colors.textMuted} /> : notMyVibe ? (
            <><Check size={14} color="#22C55E" /><Text style={cs.notVibeNoted}>Noted! We'll improve your picks</Text></>
          ) : (
            <><ThumbsDown size={14} color={colors.textMuted} /><Text style={[cs.notVibeText, { color: colors.textMuted }]}>Not My Vibe</Text></>
          )}
        </TouchableOpacity>

        {!hasPhoto && <Text style={[cs.uploadHint, { color: colors.textMuted }]}>Upload a photo to unlock the full card</Text>}

        {/* CTAs */}
        <TouchableOpacity style={[cs.primaryCta, claimed && cs.claimedCta]} onPress={handleClaim} disabled={claimed || claimLoading}>
          {claimLoading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : claimed ? (
            <><Award size={18} color="#FFF" /><Text style={cs.ctaText}>{claimMsg}</Text></>
          ) : (
            <Text style={cs.ctaText}>{hasPhoto ? 'Repost & Claim' : 'Upload & Claim'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={[cs.secondaryCta, { borderColor: colors.border }]}>
          <ExternalLink size={16} color={PRIMARY} />
          <Text style={cs.secondaryCtaText}>View on Google</Text>
        </TouchableOpacity>

        {/* Pill bar */}
        <View style={cs.pillBar}>
          {isCookMode ? (
            <>
              <TouchableOpacity style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: colors.text }]}>Recipe</Text></TouchableOpacity>
              <TouchableOpacity style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: colors.text }]}>Video</Text></TouchableOpacity>
              <TouchableOpacity style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: colors.text }]}>Ingredients</Text></TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: colors.text }]}>Directions</Text></TouchableOpacity>
              <TouchableOpacity style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: colors.text }]}>Save Venue</Text></TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

export default function SurpriseMeScreen() {
  const router = useRouter();
  const { colors, isDark, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'surprise' | 'search' | 'chat'>('surprise');
  const [activeTab, setActiveTab] = useState('dine-out');
  const [sections, setSections] = useState<Record<string, any[]>>({});
  const [searchResults, setSearchResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);
  const [chatLocation, setChatLocation] = useState('New York');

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

  // Chat mode
  if (viewMode === 'chat') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <AIChatPanel location={chatLocation} onClose={() => setViewMode('surprise')} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* TOP NAV */}
      <View style={[styles.navBar, { backgroundColor: colors.background }]}>
        <View style={styles.navLogoRow}>
          <Image source={require('../../assets/images/logo.png')} style={{ width: 40, height: 40 }} />
          <Text style={styles.navLogoText}><Text style={{ color: PRIMARY }}>Food</Text><Text style={{ color: ACCENT }}>Quest</Text></Text>
        </View>
        <View style={styles.navRightRow}>
          <TouchableOpacity style={[styles.chatToggle, { backgroundColor: viewMode === 'chat' ? PRIMARY : (isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5') }]} onPress={() => setViewMode('chat')}>
            <MessageCircle size={18} color={viewMode === 'chat' ? '#FFF' : PRIMARY} />
            <Text style={[styles.chatToggleText, { color: viewMode === 'chat' ? '#FFF' : PRIMARY }]}>Chat with AI</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.themeBtn} onPress={toggleTheme}>
            {isDark ? <Sun size={22} color={ACCENT} strokeWidth={2} /> : <Moon size={22} color="#18181B" strokeWidth={2} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* HERO */}
      <View style={styles.heroSection}>
        <Image source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80' }} style={styles.heroImage} resizeMode="cover" />
        <View style={styles.heroOverlay} />
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Surprise Me <Text style={{ color: PRIMARY }}>!</Text></Text>
          <Text style={styles.heroSubtitle}>Tell us what you're craving — AI finds the best picks</Text>

          <View style={styles.searchBar}>
            <Search size={18} color="#A1A1AA" strokeWidth={2.5} />
            <TextInput style={styles.searchInput} placeholder="e.g., vegan brunch, late-night ramen..." placeholderTextColor="#71717A" value={query} onChangeText={setQuery} onSubmitEditing={doSearch} returnKeyType="search" />
            <TouchableOpacity style={styles.searchGoBtn} onPress={doSearch}>
              <Search size={16} color="white" strokeWidth={2.5} />
              <Text style={styles.searchGoBtnText}>Search</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.promptsSection}>
            <Text style={styles.tryLabel}>Try:</Text>
            <View style={styles.promptsWrap}>
              {PROMPTS.slice(0, 6).map(p => <TouchableOpacity key={p} style={styles.promptPill} onPress={() => setQuery(p)}><Text style={styles.promptPillText}>{p}</Text></TouchableOpacity>)}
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
        <TouchableOpacity style={styles.newSurprisesBtn} onPress={() => { setViewMode('surprise'); fetchSurprise(); }}>
          <RefreshCw size={14} color="#FFFFFF" strokeWidth={2.5} />
          <Text style={styles.newSurprisesBtnText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      {searchLoading ? (
        <View style={styles.loadingWrap}><ActivityIndicator size="large" color={PRIMARY} /><Text style={[styles.loadingText, { color: colors.textMuted }]}>AI is searching...</Text></View>
      ) : viewMode === 'search' && searchResults ? (
        <FlatList data={searchResults.results || searchResults.restaurants || searchResults.dishes || []} keyExtractor={(item, i) => item.id || `result-${i}`}
          contentContainerStyle={[styles.resultsList, { paddingBottom: 100 }]}
          renderItem={({ item }) => <FoodCardV2 item={item} colors={colors} isDark={isDark} activeTab={activeTab} />}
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
                  renderItem={({ item }) => <FoodCardV2 item={item} colors={colors} isDark={isDark} activeTab={activeTab} />}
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
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navLogoText: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  navRightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chatToggle: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  chatToggleText: { fontSize: 13, fontWeight: '700' },
  themeBtn: { padding: 8, borderRadius: 20 },
  heroSection: { position: 'relative', minHeight: 320 },
  heroImage: { width: '100%', height: '100%', position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.55)' },
  heroContent: { padding: 16, paddingTop: 12 },
  heroTitle: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(50,50,50,0.9)', borderRadius: 28, paddingLeft: 16, paddingRight: 4, height: 50 },
  searchInput: { flex: 1, fontSize: 14, color: '#FFFFFF', fontWeight: '500' },
  searchGoBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 9 },
  searchGoBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  promptsSection: { marginTop: 14 },
  tryLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  promptsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  promptPill: { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  promptPillText: { fontSize: 12, color: '#FFFFFF', fontWeight: '500' },
  filterTabsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  filterTab: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 7 },
  filterTabText: { fontSize: 13, fontWeight: '500' },
  filterTabTextActive: { fontWeight: '700' },
  newSurprisesBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto', backgroundColor: PRIMARY, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  newSurprisesBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  loadingText: { marginTop: 12, fontSize: 15, fontWeight: '500' },
  surpriseContent: {},
  surpriseSection: { marginTop: 20 },
  sectionTitle: { fontSize: 20, fontWeight: '800', paddingHorizontal: 16, marginBottom: 12 },
  carousel: { paddingLeft: 16, paddingRight: 8, gap: 12 },
  resultsList: { padding: 16, gap: 16 },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, textAlign: 'center' },
});

const cs = StyleSheet.create({
  card: { borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  img: { width: '100%', height: 180, backgroundColor: '#E4E4E7' },
  noPhotoBox: { width: '100%', height: 160, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 16 },
  noPhotoVenue: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  noPhotoLoc: { fontSize: 13 },
  noPhotoNudge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  noPhotoNudgeText: { fontSize: 13, color: '#FF6B35', fontWeight: '600' },
  content: { padding: 14, gap: 8 },
  dishName: { fontSize: 18, fontWeight: '800' },
  restaurantName: { fontSize: 13 },
  tagsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  tagText: { fontSize: 11, fontWeight: '600', color: '#FF6B35' },
  aiReason: { fontSize: 13, fontStyle: 'italic', lineHeight: 18 },
  claimNudge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  claimNudgeText: { fontSize: 13, fontWeight: '600' },
  engagementBar: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  engBtn: { alignItems: 'center', minWidth: 50, gap: 2 },
  engLabel: { fontSize: 10 },
  googleG: { fontSize: 12, fontWeight: '700' },
  notVibeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  notVibeText: { fontSize: 13, fontWeight: '500' },
  notVibeNoted: { fontSize: 13, fontWeight: '600', color: '#22C55E' },
  uploadHint: { fontSize: 12, textAlign: 'center' },
  primaryCta: { backgroundColor: '#FF6B35', borderRadius: 12, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  claimedCta: { backgroundColor: '#22C55E' },
  ctaText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  secondaryCta: { borderRadius: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1 },
  secondaryCtaText: { color: '#FF6B35', fontSize: 14, fontWeight: '600' },
  pillBar: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  pillText: { fontSize: 13, fontWeight: '600' },
});
