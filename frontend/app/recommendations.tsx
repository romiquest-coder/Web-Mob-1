import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import RecommendationCard from '../src/components/cards/RecommendationCard';
import EmptyState from '../src/components/ui/EmptyState';
import { COLORS, API_URL } from '../src/constants/theme';

export default function RecommendationsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ comfort?: string; vibe?: string; cuisine?: string; diet?: string; sort?: string }>();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const comfort = params.comfort || 'dine-out';
      const cuisine = params.cuisine || 'any';
      const vibe = params.vibe || 'any';
      const res = await fetch(`${API_URL}/api/recommendations?comfort=${comfort}&cuisine=${cuisine}&vibe=${vibe}&location=New%20York`);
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
  }, [params.comfort, params.cuisine, params.vibe]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const title = params.sort === 'hidden-gems' ? 'Hidden Gems' : params.sort === 'distance' ? 'Near You' : 'Recommendations';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#18181B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Active filters */}
      <View style={styles.filtersRow}>
        {params.comfort && params.comfort !== 'dine-out' && (
          <View style={styles.filterPill}>
            <Text style={styles.filterPillText}>{params.comfort}</Text>
          </View>
        )}
        {params.vibe && params.vibe !== 'any' && (
          <View style={styles.filterPill}>
            <Text style={styles.filterPillText}>{params.vibe}</Text>
          </View>
        )}
        {params.cuisine && params.cuisine !== 'any' && (
          <View style={styles.filterPill}>
            <Text style={styles.filterPillText}>{params.cuisine}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Finding dishes for you...</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, i) => item.id || `rec-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <RecommendationCard item={item} showCTA />
            </View>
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
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F4F4F5',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#18181B' },
  filtersRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  filterPill: {
    backgroundColor: '#FFF0E6', borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  filterPillText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: '#71717A' },
  list: { padding: 16, gap: 20 },
  cardWrap: { marginBottom: 0 },
});
