import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, FlatList, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Users, MessageSquare } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors } from '../src/constants/theme';

export default function CommunitiesScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchCommunities(); }, []);

  const fetchCommunities = async () => {
    setLoading(true);
    try { const r = await apiFetch('/api/communities'); if (r.ok) { const d = await r.json(); setCommunities(d.communities || d || []); } } catch {} finally { setLoading(false); }
  };

  const joinCommunity = async (id: string) => {
    try { await apiFetch(`/api/communities/${id}/join`, { method: 'POST' }); fetchCommunities(); } catch {}
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>Communities</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity><LinearGradient colors={C.gradient} style={s.createBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Plus size={16} color="#FFF" /><Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>Create</Text></LinearGradient></TouchableOpacity>
      </View>

      {loading ? <ActivityIndicator size="large" color={C.primary} style={{ paddingVertical: 60 }} /> : (
        <FlatList data={communities} keyExtractor={(item, i) => item.community_id || `c-${i}`}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          renderItem={({ item }) => (
            <View style={[s.card, { backgroundColor: tc.card }]}>
              <View style={[s.cardCover, { backgroundColor: isDark ? C.darkElevated : '#F9FAFB' }]}>
                <Users size={32} color={C.primary} />
              </View>
              <View style={s.cardBody}>
                <Text style={[s.cardName, { color: tc.text }]}>{item.name || 'Community'}</Text>
                <Text style={{ color: tc.textMuted, fontSize: 13 }}>{item.member_count || 0} members</Text>
                <Text style={{ color: tc.textSec, fontSize: 13 }} numberOfLines={2}>{item.description || ''}</Text>
              </View>
              <TouchableOpacity style={[s.joinBtn, { borderColor: C.primary }]} onPress={() => joinCommunity(item.community_id)}>
                <Text style={{ color: C.primary, fontSize: 13, fontWeight: '700' }}>Join</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={<View style={s.emptyWrap}><Users size={40} color={tc.textMuted} /><Text style={{ color: tc.textMuted, fontSize: 15, marginTop: 12 }}>No communities yet</Text></View>}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  card: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden', alignItems: 'center', gap: 12, padding: 12 },
  cardCover: { width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, gap: 2 },
  cardName: { fontSize: 16, fontWeight: '700' },
  joinBtn: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 },
  emptyWrap: { alignItems: 'center', paddingVertical: 60 },
});
