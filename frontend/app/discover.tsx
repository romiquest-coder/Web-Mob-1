import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Sparkles, MapPin, Globe } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors, FALLBACK_IMG, API_URL } from '../src/constants/theme';

export default function DiscoverFeedScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [activeTab, setActiveTab] = useState('for-you');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchFeed(); }, [activeTab]);

  const fetchFeed = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API_URL}/api/discover-feed?tab=${activeTab}`);
      if (r.ok) { const d = await r.json(); setItems(d.items || d.posts || d.feed || []); }
    } catch {} finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Sparkles size={18} color={C.primary} />
        <Text style={[s.headerTitle, { color: tc.text }]}>Discover</Text>
      </View>

      {/* Warm hero */}
      <LinearGradient colors={[isDark ? '#1a1210' : '#FFF5F0', tc.bg]} style={s.hero}>
        <Text style={[s.heroTitle, { color: tc.text }]}>✨ Discover</Text>
        <Text style={[s.heroSub, { color: tc.textMuted }]}>Set location for personalized picks</Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={[s.tabBar, { borderBottomColor: tc.border }]}>
        {[{ key: 'for-you', icon: '✨', label: 'For You' }, { key: 'nearby', icon: '📍', label: 'Nearby' }, { key: 'global', icon: '🌍', label: 'Global' }].map(tab => (
          <TouchableOpacity key={tab.key} style={[s.tab, activeTab === tab.key && s.tabActive]} onPress={() => setActiveTab(tab.key)}>
            <Text style={[s.tabText, activeTab === tab.key && s.tabTextActive]}>{tab.icon} {tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {loading ? <View style={s.loadWrap}><ActivityIndicator size="large" color={C.primary} /></View> : (
        <FlatList data={items} keyExtractor={(item, i) => item.post_id || `disc-${i}`}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View style={[s.card, { backgroundColor: tc.card }]}>
              <Image source={{ uri: item.image_url || item.image || FALLBACK_IMG }} style={s.cardImg} />
              <View style={s.cardBody}>
                <Text style={[s.cardTitle, { color: tc.text }]} numberOfLines={2}>{item.caption || item.dish_name || item.name || 'Discovery'}</Text>
                <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{item.location || item.restaurant || ''}</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={<View style={s.emptyWrap}><Text style={{ color: tc.textMuted, fontSize: 15 }}>No discoveries yet. Check back soon!</Text></View>}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  hero: { paddingHorizontal: 16, paddingVertical: 20 },
  heroTitle: { fontSize: 28, fontWeight: '800' },
  heroSub: { fontSize: 14, marginTop: 4 },
  tabBar: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  tabActive: { backgroundColor: '#333' },
  tabText: { fontSize: 14, color: '#6b7280', fontWeight: '500' },
  tabTextActive: { color: '#FFF', fontWeight: '600' },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  card: { borderRadius: 16, overflow: 'hidden' },
  cardImg: { width: '100%', height: 180 },
  cardBody: { padding: 14, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingVertical: 60 },
});
