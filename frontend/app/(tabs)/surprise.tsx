import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, FlatList, Image, ActivityIndicator, Dimensions, Alert, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, RefreshCw, Utensils, ShoppingBag, ChefHat, Mic, Camera, Plus, MessageCircle, ThumbsDown, Check, MapPin, ExternalLink, Bookmark, Share2, Star, Award } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { C, T, S, themeColors, FALLBACK_IMG, API_URL } from '../../src/constants/theme';
import { LOGO_IMAGE } from '../../src/components/CustomIcons';
import LoadingScreen from '../../src/components/ui/LoadingScreen';
import { apiFetch } from '../../src/utils/api';
import AIChatPanel from '../../src/components/AIChatPanel';

const { width: W } = Dimensions.get('window');
const CARD_W = W * 0.8;

const PROMPTS = ['best brunch near me', 'healthy dinner under $30', 'easy pasta tonight', 'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen'];

/* ── FoodCard V2 ── */
function FoodCardV2({ item, tc, isDark, activeTab }: any) {
  const [notVibe, setNotVibe] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [claimMsg, setClaimMsg] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const hasPhoto = !!(item.image && !item.image.includes('unsplash'));
  const dishName = item.name || item.dish_name || item.title || 'Dish';
  const restaurant = item.restaurant || item.venue_name || '';
  const location = (item.location || '').split(',')[0];
  const reason = item.whyItFits || item.description || item.why_this || '';
  const tags = item.tags || [];
  const isCook = activeTab === 'prepare-it';

  const handleNotVibe = async () => {
    if (notVibe) return;
    try {
      await apiFetch('/api/preferences/not-my-vibe', { method: 'POST', body: JSON.stringify({ item_name: dishName, cuisine: item.cuisine || '', category: activeTab.replace('-', '_'), reason: 'not_interested', source: 'surprise_me' }) });
      setNotVibe(true);
    } catch {}
  };

  const handleClaim = async () => {
    if (claimed || claimLoading) return;
    setClaimLoading(true);
    try {
      const res = await apiFetch('/api/claims', { method: 'POST', body: JSON.stringify({ dish_name: dishName, venue_name: restaurant, cuisine: item.cuisine || '', mode: activeTab.replace('-', '_'), has_photo: hasPhoto }) });
      if (res.ok) { const d = await res.json(); setClaimed(true); setClaimMsg(d.message || `+${d.points_awarded} pts`); }
      else { const e = await res.json().catch(() => ({})); Alert.alert('Claim', e.detail || 'Could not claim'); }
    } catch {} finally { setClaimLoading(false); }
  };

  return (
    <View style={[cs.card, { width: CARD_W, backgroundColor: tc.card, borderColor: tc.borderSubtle }]}>
      {hasPhoto ? <Image source={{ uri: item.image }} style={cs.img} /> : (
        <View style={[cs.noPhoto, { backgroundColor: isDark ? '#1E1E2E' : '#F4F4F5' }]}>
          <MapPin size={28} color={tc.textMuted} />
          <Text style={[cs.noPhotoVenue, { color: tc.text }]}>{restaurant || 'Unknown'}</Text>
          {location ? <Text style={{ color: tc.textMuted, fontSize: 13 }}>{location}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <Camera size={14} color={C.primary} /><Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>No pic yet — snap yours!</Text>
          </View>
        </View>
      )}
      <View style={cs.body}>
        <Text style={[cs.dish, { color: tc.text }]} numberOfLines={1}>{dishName}</Text>
        {(restaurant || location) && <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{restaurant}{restaurant && location ? ' · ' : ''}{location}</Text>}
        {tags.length > 0 && <View style={cs.tagsRow}>{tags.slice(0, 3).map((t: string, i: number) => <View key={i} style={[cs.tag, { backgroundColor: isDark ? 'rgba(255,107,53,0.1)' : '#FFF7ED' }]}><Text style={cs.tagText}>{t}</Text></View>)}</View>}
        {reason ? <Text style={{ color: tc.textSec, fontSize: 13, fontStyle: 'italic' }} numberOfLines={2}>"{reason}"</Text> : null}
        {!hasPhoto && <View style={[cs.nudge, { backgroundColor: isDark ? 'rgba(255,107,53,0.08)' : '#FFF7ED' }]}><Award size={14} color={C.primary} /><Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>Be the first to claim this spot!</Text></View>}

        {/* Engagement */}
        <View style={[cs.engBar, { borderTopColor: tc.border, borderBottomColor: tc.border }]}>
          <TouchableOpacity style={cs.engBtn}><Bookmark size={18} color={tc.text} /><Text style={[cs.engLbl, { color: tc.textMuted }]}>FoodList</Text></TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}><Image source={LOGO_IMAGE} style={{ width: 18, height: 18 }} resizeMode="contain" /><Text style={[cs.engLbl, { color: tc.textMuted }]}>FoodCard</Text></TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Star size={14} color="#FBBF24" fill="#FBBF24" /><Text style={[{ fontSize: 12, fontWeight: '700' }, { color: tc.text }]}>G</Text></View><Text style={[cs.engLbl, { color: tc.textMuted }]}>Reviews</Text></TouchableOpacity>
          <TouchableOpacity style={cs.engBtn}><Share2 size={18} color={tc.text} /><Text style={[cs.engLbl, { color: tc.textMuted }]}>Share</Text></TouchableOpacity>
        </View>

        {/* Not My Vibe */}
        <TouchableOpacity style={cs.vibeBtn} onPress={handleNotVibe} disabled={notVibe}>
          {notVibe ? <><Check size={14} color={C.success} /><Text style={{ color: C.success, fontSize: 13, fontWeight: '600' }}>Noted! We'll improve your picks</Text></>
            : <><ThumbsDown size={14} color={tc.textMuted} /><Text style={{ color: tc.textMuted, fontSize: 13 }}>Not My Vibe</Text></>}
        </TouchableOpacity>

        {/* CTAs */}
        <TouchableOpacity style={[cs.primaryCta, claimed && { backgroundColor: C.success }]} onPress={handleClaim} disabled={claimed || claimLoading}>
          <LinearGradient colors={claimed ? [C.success, C.success] : C.gradient} style={cs.ctaGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            {claimLoading ? <ActivityIndicator size="small" color="#FFF" /> : claimed ? <><Award size={18} color="#FFF" /><Text style={cs.ctaText}>{claimMsg}</Text></> : <Text style={cs.ctaText}>{hasPhoto ? 'Repost & Claim' : 'Upload & Claim'}</Text>}
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={[cs.secCta, { borderColor: tc.border }]}>
          <ExternalLink size={16} color={C.primary} /><Text style={{ color: C.primary, fontSize: 14, fontWeight: '600' }}>View on Google</Text>
        </TouchableOpacity>
        <View style={cs.pillBar}>
          {isCook ? ['Recipe', 'Video', 'Ingredients'].map(l => <TouchableOpacity key={l} style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: tc.text }]}>{l}</Text></TouchableOpacity>)
            : ['Directions', 'Save Venue'].map(l => <TouchableOpacity key={l} style={[cs.pill, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}><Text style={[cs.pillText, { color: tc.text }]}>{l}</Text></TouchableOpacity>)}
        </View>
      </View>
    </View>
  );
}

export default function SurpriseMeScreen() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const tc = themeColors(isDark);
  const [query, setQuery] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dine-out');
  const [sections, setSections] = useState<Record<string, any[]>>({});
  const [searchResults, setSearchResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);

  const fetchSurprise = useCallback(async () => {
    setLoading(true);
    try {
      const fastRes = await fetch(`${API_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: 'New York', comfort: 'any', mode: 'dine-out' }),
      });
      
      if (fastRes.ok) {
        const fastData = await fastRes.json();
        const cards = fastData.recommendations || fastData.results || [];
        if (cards.length > 0) {
          const newSections: any = {
            'Dine Out': { cards: cards.slice(0, 4), theme: 'Top picks near you' },
            'Order In': { cards: cards.slice(4, 8), theme: 'Order from home' },
            'Prepare It': { cards: cards.slice(8, 12), theme: 'Cook something new' },
          };
          setSections(newSections);
          setLoading(false);
          return;
        }
      }
    } catch (e: any) {
      // Fast fetch failed, try slow endpoint
    }
    
    // Fallback: try surprise-me endpoint with 90s timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      const hour = new Date().getHours();
      const vibe = hour < 11 ? 'morning' : hour < 15 ? 'lunch' : hour < 22 ? 'evening' : 'late-night';
      const res = await fetch(`${API_URL}/api/surprise-me?location=New%20York&vibe=${vibe}`, {
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data.sections) setSections(data.sections);
      }
    } catch (e: any) {
      console.log('[SurpriseMe-v2] Surprise fetch error:', e?.message || e);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSurprise(); }, [fetchSurprise]);

  const doSearch = async () => {
    if (!query.trim()) return;
    setSearchLoading(true);
    try {
      const res = await apiFetch('/api/smart/search', { method: 'POST', body: JSON.stringify({ query: query.trim(), location: 'New York' }) });
      if (res.ok) setSearchResults(await res.json());
    } catch {} finally { setSearchLoading(false); }
  };

  // Chat modal
  if (chatOpen) return (
    <SafeAreaView style={[ss.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <AIChatPanel location="New York" onClose={() => setChatOpen(false)} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[ss.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      {/* HERO */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={ss.hero}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80' }} style={ss.heroImg} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.65)']} style={ss.heroOverlay} />
          <View style={ss.heroContent}>
            <Text style={ss.heroTitle}>Surprise Me<Text style={{ color: C.primary }}>.</Text></Text>
            <Text style={ss.heroSub}>Tell us what you're craving — AI finds the perfect match</Text>

            <View style={ss.searchBar}>
              <Camera size={18} color="#9CA3AF" />
              <TextInput style={ss.searchInput} placeholder="tacos, cheap dinner, ramen..." placeholderTextColor="#71717A" value={query} onChangeText={setQuery} onSubmitEditing={doSearch} returnKeyType="search" />
              <TouchableOpacity style={ss.askBtn} onPress={doSearch}>
                <LinearGradient colors={C.gradient} style={ss.askBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                  <Text style={ss.askBtnText}>Ask AI</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={ss.chips}>
              {PROMPTS.map(p => <TouchableOpacity key={p} style={ss.chip} onPress={() => { setQuery(p); }}><Text style={ss.chipText}>{p}</Text></TouchableOpacity>)}
            </View>

            <TouchableOpacity style={ss.moodBtn} onPress={() => router.push('/food-mood')}>
              <Text style={ss.moodBtnText}>✨ What's Your Food Mood?</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sticky Tab Bar */}
        <View style={[ss.tabBar, { backgroundColor: tc.navBg, borderBottomColor: tc.border }]}>
          {[{ key: 'dine-out', icon: '🍽', label: 'Dine Out' }, { key: 'order-in', icon: '📦', label: 'Order In' }, { key: 'prepare-it', icon: '🍳', label: 'Prepare It' }].map(tab => (
            <TouchableOpacity key={tab.key} style={[ss.tab, activeTab === tab.key && ss.tabActive]} onPress={() => setActiveTab(tab.key)}>
              <Text style={[ss.tabText, activeTab === tab.key && ss.tabTextActive]}>{tab.icon} {tab.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={ss.refreshBtn} onPress={() => { setSearchResults(null); fetchSurprise(); }}>
            <RefreshCw size={14} color="#FFF" /><Text style={ss.refreshBtnText}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {searchLoading ? <LoadingScreen message="AI is searching..." dark={isDark} />
         : searchResults ? (
          <View style={{ padding: 16, gap: 16 }}>
            {(searchResults.results || searchResults.restaurants || searchResults.dishes || []).map((item: any, i: number) => <FoodCardV2 key={i} item={item} tc={tc} isDark={isDark} activeTab={activeTab} />)}
          </View>
        ) : loading ? <LoadingScreen message="Cooking up surprises..." dark={isDark} />
         : Object.entries(sections).map(([name, sectionData]) => {
          const items = Array.isArray(sectionData) ? sectionData : (sectionData as any)?.cards || [];
          if (items.length === 0) return null;
          return (
          <View key={name} style={ss.surpriseSection}>
            <Text style={[ss.surpriseSectionTitle, { color: tc.text }]}>{name.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</Text>
            <FlatList data={items} horizontal showsHorizontalScrollIndicator={false}
              keyExtractor={(_, i) => `${name}-${i}`} contentContainerStyle={{ paddingLeft: 16, gap: 12 }}
              renderItem={({ item }) => <FoodCardV2 item={item} tc={tc} isDark={isDark} activeTab={activeTab} />}
            />
          </View>
          );
        })}
      </ScrollView>

      {/* Mini Chat Bubble */}
      <TouchableOpacity style={ss.chatBubble} onPress={() => setChatOpen(true)}>
        <MessageCircle size={24} color="#FFF" />
      </TouchableOpacity>

      {/* FAB */}
      <TouchableOpacity style={ss.fab} onPress={() => router.push('/(tabs)/create')}>
        <LinearGradient colors={C.gradient} style={ss.fabGrad}><Plus size={24} color="#FFF" /></LinearGradient>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1 },
  hero: { position: 'relative', minHeight: 420 },
  heroImg: { width: '100%', height: 420, position: 'absolute' },
  heroOverlay: { ...StyleSheet.absoluteFillObject },
  heroContent: { padding: 16, paddingTop: 20 },
  heroTitle: { fontSize: 40, fontWeight: '800', color: '#FFF' },
  heroSub: { fontSize: 15, color: 'rgba(255,255,255,0.8)', marginTop: 4, marginBottom: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF', borderRadius: 28, paddingLeft: 16, paddingRight: 4, height: 52 },
  searchInput: { flex: 1, fontSize: 14, color: '#1a1a1a', fontWeight: '500' },
  askBtn: { borderRadius: 24, overflow: 'hidden' },
  askBtnGrad: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 24 },
  askBtnText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  chipText: { fontSize: 12, color: '#FFF', fontWeight: '500' },
  moodBtn: { alignSelf: 'center', marginTop: 16, backgroundColor: '#333', borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12 },
  moodBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  tabBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, gap: 6 },
  tab: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  tabActive: { backgroundColor: '#333' },
  tabText: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  tabTextActive: { color: '#FFF', fontWeight: '600' },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto', backgroundColor: '#333', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  refreshBtnText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  loadWrap: { alignItems: 'center', paddingVertical: 60 },
  loadText: { marginTop: 12, fontSize: 15 },
  surpriseSection: { marginTop: 20 },
  surpriseSectionTitle: { fontSize: 20, fontWeight: '800', paddingHorizontal: 16, marginBottom: 12 },
  chatBubble: { position: 'absolute', bottom: 80, left: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: '#333', alignItems: 'center', justifyContent: 'center', elevation: 5 },
  fab: { position: 'absolute', bottom: 80, right: 16, borderRadius: 28, overflow: 'hidden', elevation: 5 },
  fabGrad: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});

const cs = StyleSheet.create({
  card: { borderRadius: 16, overflow: 'hidden', borderWidth: 1 },
  img: { width: '100%', height: 200 },
  noPhoto: { width: '100%', height: 160, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 16 },
  noPhotoVenue: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  body: { padding: 14, gap: 8 },
  dish: { fontSize: 18, fontWeight: '700' },
  tagsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  tagText: { fontSize: 11, fontWeight: '600', color: C.primary },
  nudge: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10 },
  engBar: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1 },
  engBtn: { alignItems: 'center', minWidth: 50, gap: 2 },
  engLbl: { fontSize: 10 },
  vibeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  primaryCta: { borderRadius: 12, overflow: 'hidden' },
  ctaGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: 12 },
  ctaText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  secCta: { borderRadius: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1 },
  pillBar: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  pill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16 },
  pillText: { fontSize: 13, fontWeight: '600' },
});
