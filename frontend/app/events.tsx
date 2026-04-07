import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import EventCard from '../src/components/cards/EventCard';
import EmptyState from '../src/components/ui/EmptyState';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import { useTheme } from '../src/contexts/ThemeContext';
import { usePrefetch } from '../src/contexts/PrefetchContext';
import { COLORS, API_URL } from '../src/constants/theme';

export default function EventsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const { getCached, setCached } = usePrefetch();

  const fetchEvents = useCallback(async (append = false) => {
    // Cache-first on initial load
    if (!append) {
      const cached = getCached('events:New York');
      if (cached) {
        const cachedEvents = cached.events || [];
        setEvents(cachedEvents);
        setLoading(false);
        return;
      }
    }
    try {
      const res = await fetch(`${API_URL}/api/home/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: 'New York', user_preferences: {} }),
      });
      if (res.ok) {
        const data = await res.json();
        const newEvents = data.events || [];
        if (!append) {
          setEvents(newEvents);
        } else {
          const existingIds = new Set(events.map((e: any) => e.title || e.name));
          const unique = newEvents.filter((e: any) => !existingIds.has(e.title || e.name));
          if (unique.length === 0) {
            setHasMore(false);
          } else {
            setEvents(prev => [...prev, ...unique]);
          }
        }
      }
    } catch (e) {
      console.log('Events fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [events]);

  useEffect(() => { fetchEvents(); }, []);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    fetchEvents(true);
  }, [loadingMore, hasMore, fetchEvents]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setHasMore(true);
    fetchEvents();
  }, [fetchEvents]);

  const renderFooter = () => {
    if (!hasMore) {
      return (
        <View style={styles.footerEnd}>
          <Text style={[styles.footerText, { color: colors.textMuted }]}>You've seen all events</Text>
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
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Events Near You</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <SkeletonList count={3} dark={isDark} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item, i) => item.id || `event-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <EventCard event={item} width={undefined} />
          )}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <EmptyState
              icon="calendar-outline"
              title="No events this week"
              subtitle="Check back soon for food festivals, classes & tastings"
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
  list: { padding: 16, gap: 16 },
  footerLoading: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 24,
  },
  footerEnd: { alignItems: 'center', paddingVertical: 24 },
  footerText: { fontSize: 13, fontWeight: '500' },
});
