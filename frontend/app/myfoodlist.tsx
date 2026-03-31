import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, TextInput, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, Bookmark, Globe, Lock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors, FALLBACK_IMG } from '../src/constants/theme';

export default function MyFoodListScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isPublic, setIsPublic] = useState(true);

  useEffect(() => { if (user) { fetchList(); fetchPrivacy(); } else { setLoading(false); } }, [user]);

  const fetchList = async () => { setLoading(true); try { const r = await apiFetch('/api/foodlist'); if (r.ok) setItems((await r.json()).items || []); } catch {} finally { setLoading(false); } };
  const fetchPrivacy = async () => { try { const r = await apiFetch('/api/foodlist/privacy'); if (r.ok) setIsPublic((await r.json()).foodlist_public); } catch {} };
  const togglePrivacy = async () => { try { const r = await apiFetch('/api/foodlist/privacy', { method: 'PUT', body: JSON.stringify({ is_public: !isPublic }) }); if (r.ok) setIsPublic(!isPublic); } catch {} };

  if (!user) return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]}>
      <View style={s.center}>
        <LinearGradient colors={C.gradient} style={s.emptyIcon}><Bookmark size={32} color="#FFF" /></LinearGradient>
        <Text style={[s.emptyTitle, { color: tc.text }]}>My FoodList</Text>
        <Text style={[s.emptySub, { color: tc.textMuted }]}>Sign in to save your favorite dishes, restaurants, and recipes</Text>
        <TouchableOpacity onPress={() => router.push('/auth')}>
          <LinearGradient colors={C.gradient} style={s.emptyBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={s.emptyBtnText}>Sign In to Continue</Text></LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  const filtered = items.filter(i => !search || (i.name || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>My FoodList</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={togglePrivacy} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {isPublic ? <Globe size={18} color={C.success} /> : <Lock size={18} color={tc.textMuted} />}
          <Text style={{ color: isPublic ? C.success : tc.textMuted, fontSize: 13, fontWeight: '600' }}>{isPublic ? 'Public' : 'Private'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[s.searchBar, { backgroundColor: tc.inputBg, borderColor: tc.inputBorder }]}>
        <Search size={18} color={tc.textMuted} />
        <TextInput style={[s.searchInput, { color: tc.text }]} placeholder="Filter saved items..." placeholderTextColor={tc.textMuted} value={search} onChangeText={setSearch} />
      </View>

      {loading ? <ActivityIndicator size="large" color={C.primary} style={{ paddingVertical: 60 }} /> : (
        <FlatList data={filtered} keyExtractor={(item, i) => item.item_id || `fl-${i}`}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View style={[s.card, { backgroundColor: tc.card }]}>
              <Image source={{ uri: item.image || FALLBACK_IMG }} style={s.cardImg} />
              <View style={s.cardBody}>
                <Text style={[s.cardName, { color: tc.text }]} numberOfLines={1}>{item.name}</Text>
                {item.restaurant && <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{item.restaurant}</Text>}
                {item.cuisine && <Text style={{ color: C.primary, fontSize: 12, fontWeight: '600' }}>{item.cuisine}</Text>}
              </View>
            </View>
          )}
          ListEmptyComponent={<View style={s.center}><Bookmark size={40} color={tc.textMuted} /><Text style={{ color: tc.textMuted, fontSize: 15, marginTop: 12 }}>No saved items yet</Text></View>}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 24, fontWeight: '800' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  emptyBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  emptyBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginTop: 12, paddingHorizontal: 14, height: 44, borderRadius: 22, borderWidth: 1 },
  searchInput: { flex: 1, fontSize: 14 },
  card: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  cardImg: { width: 80, height: 80 },
  cardBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  cardName: { fontSize: 15, fontWeight: '700' },
});
