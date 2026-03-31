import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import RecommendationCard from '../src/components/RecommendationCard';
import LoadingScreen from '../src/components/ui/LoadingScreen';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import FadeInView from '../src/components/ui/FadeInView';
import EmptyState from '../src/components/ui/EmptyState';
import { useTheme } from '../src/contexts/ThemeContext';
import { COLORS, API_URL } from '../src/constants/theme';

export default function RecommendationsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams<{ comfort?: string; vibe?: string; cuisine?: string; diet?: string; sort?: string; location?: string }>();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const comfort = params.comfort || 'dine-out';
      const cuisine = params.cuisine || 'all';
      const vibe = params.vibe || 'all';
      const loc = params.location || 'New York';
      // Use POST method as required by the backend
      const res = await fetch(`${API_URL}/api/recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          comfort,
          cuisine,
          vibe,
          location: loc,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.recommendations || data.results || []);
      }
    } catch (e) {
      console.log('Recommendations error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [params.comfort, params.cuisine, params.vibe, params.location]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const title = params.sort === 'hidden-gems' ? 'Hidden Gems' : params.sort === 'distance' ? 'Near You' : 'Recommendations';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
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
        <LoadingScreen message="Finding dishes for you..." dark={isDark} />
      ) : (
        <FadeInView>
        <FlatList
          data={items}
          keyExtractor={(item, i) => item.id || `rec-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <RecommendationCard dish={item} mode={params.comfort || 'dine-out'} />
          )}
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
        </FadeInView>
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
});
