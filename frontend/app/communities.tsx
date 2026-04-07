import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { usePrefetch } from '../src/contexts/PrefetchContext';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import { apiFetch } from '../src/utils/api';
import { C, themeColors, COLORS } from '../src/constants/theme';

export default function CommunitiesScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [communities, setCommunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const { getCached, setCached } = usePrefetch();

  const fetchCommunities = useCallback(async (append = false) => {
    // Cache-first on initial load
    if (!append) {
      const cached = getCached('communities');
      if (cached) {
        const items = cached.communities || cached || [];
        setCommunities(items);
        setLoading(false);
        return;
      }
    }
    try {
      const r = await apiFetch('/api/communities');
      if (r.ok) {
        const d = await r.json();
        const newItems = d.communities || d || [];
        if (!append) {
          setCommunities(newItems);
        } else {
          const existingIds = new Set(communities.map((c: any) => c.community_id || c.name));
          const unique = newItems.filter((c: any) => !existingIds.has(c.community_id || c.name));
          if (unique.length === 0) {
            setHasMore(false);
          } else {
            setCommunities(prev => [...prev, ...unique]);
          }
        }
      }
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [communities]);

  useEffect(() => { fetchCommunities(); }, []);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetchCommunities(true);
  }, [loadingMore, hasMore, fetchCommunities]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setHasMore(true);
    fetchCommunities();
  }, [fetchCommunities]);

  const joinCommunity = async (id: string) => {
    try { await apiFetch(`/api/communities/${id}/join`, { method: 'POST' }); fetchCommunities(); } catch {}
  };

  const renderFooter = () => {
    if (!hasMore) {
      return (
        <View style={s.footerEnd}>
          <Text style={[s.footerText, { color: tc.textMuted }]}>You've seen all communities</Text>
        </View>
      );
    }
    if (loadingMore) {
      return (
        <View style={s.footerLoading}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={[s.footerText, { color: tc.textMuted }]}>Loading more...</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>Communities</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity><LinearGradient colors={C.gradient} style={s.createBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Plus size={16} color="#FFF" /><Text style={{ color: '#FFF', fontSize: 14, fontWeight: '700' }}>Create</Text></LinearGradient></TouchableOpacity>
      </View>

      {loading ? <SkeletonList count={3} dark={isDark} /> : (
        <FlatList data={communities} keyExtractor={(item, i) => item.community_id || `c-${i}`}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
          }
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
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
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
  footerLoading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 24,
  },
  footerEnd: { alignItems: 'center', paddingVertical: 24 },
  footerText: { fontSize: 13, fontWeight: '500' },
});
