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
import { SkeletonList } from '../../src/components/ui/SkeletonCard';
import RecommendationCard from '../../src/components/RecommendationCard';
import { apiFetch } from '../../src/utils/api';
import { usePrefetch } from '../../src/contexts/PrefetchContext';
import AIChatPanel from '../../src/components/AIChatPanel';

const { width: W } = Dimensions.get('window');

const PROMPTS = ['best brunch near me', 'healthy dinner under $30', 'easy pasta tonight', 'romantic date night', 'comfort food', 'quick lunch', 'vegan street food', 'late-night ramen'];

export default function SurpriseMeScreen() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const tc = themeColors(isDark);
  const { getCached, setCached } = usePrefetch();
  const [query, setQuery] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('dine-out');
  const [sections, setSections] = useState<Record<string, any[]>>({});
  const [searchResults, setSearchResults] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchLoading, setSearchLoading] = useState(false);

  const fetchSurprise = useCallback(async () => {
    // Check prefetch cache first — instant load!
    const cached = getCached('recommendations:dine-out');
    if (cached) {
      const cards = cached.recommendations || cached.results || [];
      if (cards.length > 0) {
        setSections({
          'Dine Out': { cards: cards.slice(0, 4), theme: 'Top picks near you' },
          'Order In': { cards: cards.slice(4, 8), theme: 'Order from home' },
          'Prepare It': { cards: cards.slice(8, 12), theme: 'Cook something new' },
        });
        setLoading(false);
        return;
      }
    }

    // No cache — fetch fresh
    setLoading(true);
    try {
      const fastRes = await fetch(`${API_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: 'New York', comfort: 'any', mode: 'dine-out' }),
      });
      
      if (fastRes.ok) {
        const fastData = await fastRes.json();
        setCached('recommendations:dine-out', fastData);
        const cards = fastData.recommendations || fastData.results || [];
        if (cards.length > 0) {
          setSections({
            'Dine Out': { cards: cards.slice(0, 4), theme: 'Top picks near you' },
            'Order In': { cards: cards.slice(4, 8), theme: 'Order from home' },
            'Prepare It': { cards: cards.slice(8, 12), theme: 'Cook something new' },
          });
          setLoading(false);
          return;
        }
      }
    } catch {
      // silent
    }
    setLoading(false);
  }, [getCached, setCached]);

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
          <Image source={{ uri: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=75&auto=format' }} style={ss.heroImg} />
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
        {searchLoading ? <SkeletonList count={3} dark={isDark} />
         : searchResults ? (
          <View style={{ padding: 16, gap: 16 }}>
            {(searchResults.results || searchResults.restaurants || searchResults.dishes || []).map((item: any, i: number) => (
              <RecommendationCard key={i} dish={item} mode={activeTab} />
            ))}
          </View>
        ) : loading ? <SkeletonList count={3} dark={isDark} />
         : Object.entries(sections).map(([name, sectionData]) => {
          const items = Array.isArray(sectionData) ? sectionData : (sectionData as any)?.cards || [];
          if (items.length === 0) return null;
          // Map section name to correct mode for ServicePills
          const sectionMode = name.toLowerCase().includes('order') ? 'order-in'
            : name.toLowerCase().includes('prepare') || name.toLowerCase().includes('cook') ? 'cook-at-home'
            : 'dine-out';
          return (
          <View key={name} style={ss.surpriseSection}>
            <Text style={[ss.surpriseSectionTitle, { color: tc.text }]}>{name.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}</Text>
            <View style={{ paddingHorizontal: 16, gap: 16 }}>
              {items.map((item: any, i: number) => (
                <RecommendationCard key={`${name}-${i}`} dish={item} mode={sectionMode} />
              ))}
            </View>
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
