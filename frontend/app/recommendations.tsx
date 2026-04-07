import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import RecommendationCard from '../src/components/RecommendationCard';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import EmptyState from '../src/components/ui/EmptyState';
import { useTheme } from '../src/contexts/ThemeContext';
import { usePrefetch } from '../src/contexts/PrefetchContext';
import { COLORS, API_URL } from '../src/constants/theme';

const CUISINES_POOL = ['italian', 'japanese', 'mexican', 'indian', 'thai', 'chinese', 'american', 'korean', 'mediterranean', 'french'];

export default function RecommendationsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { getCached, setCached } = usePrefetch();
  const params = useLocalSearchParams<{ comfort?: string; vibe?: string; cuisine?: string; diet?: string; sort?: string; location?: string }>();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadPage, setLoadPage] = useState(0);

  const comfort = params.comfort || 'dine-out';
  // Map frontend mode names to backend comfort values
  const comfortMap: Record<string, string> = {
    'dine-out': 'dine-out',
    'order-in': 'dine-in',
    'prepare-it': 'cook-at-home',
  };
  const backendComfort = comfortMap[comfort] || comfort;
  const cacheKey = `recommendations:${comfort}`;

  const fetchData = useCallback(async (append = false) => {
    try {
      // Check prefetch cache on first load
      if (!append) {
        const cached = getCached(cacheKey);
        if (cached) {
          const cards = cached.recommendations || cached.results || [];
          if (cards.length > 0) {
            setItems(cards);
            setLoading(false);
            setRefreshing(false);
            return;
          }
        }
      }

      const cuisine = append ? CUISINES_POOL[loadPage % CUISINES_POOL.length] : (params.cuisine || 'all');
      const vibe = params.vibe || 'all';
      const loc = params.location || 'New York';

      const res = await fetch(`${API_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comfort: backendComfort, cuisine, vibe, location: loc }),
      });

      if (res.ok) {
        const data = await res.json();
        const newItems = data.recommendations || data.results || [];

        if (!append) {
          setItems(newItems);
          setCached(cacheKey, data);
        } else {
          // Deduplicate by name
          const existingNames = new Set(items.map((i: any) => i.name || i.dish_name));
          const unique = newItems.filter((i: any) => !existingNames.has(i.name || i.dish_name));
          if (unique.length === 0) {
            setHasMore(false);
          } else {
            setItems(prev => [...prev, ...unique]);
          }
        }
      }
    } catch (e) {
      console.log('Recommendations error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [comfort, params.cuisine, params.vibe, params.location, loadPage, items, getCached, setCached, cacheKey]);

  useEffect(() => { fetchData(); }, []);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadPage(prev => prev + 1);
    fetchData(true);
  }, [loadingMore, hasMore, fetchData]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setLoadPage(0);
    setHasMore(true);
    fetchData();
  }, [fetchData]);

  const title = params.sort === 'hidden-gems' ? 'Hidden Gems' : params.sort === 'distance' ? 'Near You' : 'Recommendations';

  const renderFooter = () => {
    if (!hasMore) {
      return (
        <View style={styles.footerEnd}>
          <Text style={[styles.footerText, { color: colors.textMuted }]}>You've seen all recommendations</Text>
        </View>
      );
    }
    if (loadingMore) {
      return (
        <View style={styles.footerLoading}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={[styles.footerText, { color: colors.textMuted }]}>Loading more...</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Active filters */}
      <View style={styles.filtersRow}>
        {params.comfort && params.comfort !== 'dine-out' && (
          <View style={[styles.filterPill, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF0E6' }]}>
            <Text style={styles.filterPillText}>{params.comfort}</Text>
          </View>
        )}
        {params.vibe && params.vibe !== 'any' && (
          <View style={[styles.filterPill, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF0E6' }]}>
            <Text style={styles.filterPillText}>{params.vibe}</Text>
          </View>
        )}
        {params.cuisine && params.cuisine !== 'any' && (
          <View style={[styles.filterPill, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF0E6' }]}>
            <Text style={styles.filterPillText}>{params.cuisine}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <SkeletonList count={3} dark={isDark} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, i) => item.id || `rec-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <RecommendationCard dish={item} mode={comfort} />
          )}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No recommendations found"
              subtitle="Try adjusting your filters or location"
              actionLabel="Go Back"
              onAction={() => router.back()}
            />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  filtersRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  filterPill: {
    borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  filterPillText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14 },
  list: { padding: 16, gap: 20 },
  cardWrap: { marginBottom: 0 },
  footerLoading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 24,
  },
  footerEnd: {
    alignItems: 'center', paddingVertical: 24,
  },
  footerText: { fontSize: 13, fontWeight: '500' },
});
