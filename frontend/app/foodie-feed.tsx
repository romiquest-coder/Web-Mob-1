import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { usePrefetch } from '../src/contexts/PrefetchContext';
import RecommendationCard from '../src/components/RecommendationCard';
import EmptyState from '../src/components/ui/EmptyState';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import FadeInView from '../src/components/ui/FadeInView';
import { COLORS, FONT, API_URL } from '../src/constants/theme';

const TABS = [
  { key: 'feed', label: 'Feed' },
  { key: 'following', label: 'Following' },
  { key: 'for_you', label: 'For You' },
  { key: 'trending', label: 'Trending' },
];

export default function FoodieFeedScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tab: paramTab } = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const { getCached, setCached } = usePrefetch();
  const [activeTab, setActiveTab] = useState(paramTab || 'feed');
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const fetchPosts = useCallback(async (append = false) => {
    // Cache-first on initial load
    if (!append) {
      const cached = getCached('posts-feed');
      if (cached) {
        const cachedPosts = cached.posts || [];
        setPosts(cachedPosts);
        setLoading(false);
        setHasMore(cachedPosts.length >= 10);
        return;
      }
    }
    try {
      const offset = append ? posts.length : 0;
      const headers: any = { 'Content-Type': 'application/json' };
      const res = await fetch(`${API_URL}/api/posts/feed?tab=${activeTab}&limit=20&offset=${offset}`, { headers });
      if (res.ok) {
        const data = await res.json();
        const newPosts = data.posts || [];
        if (append) {
          if (newPosts.length === 0) {
            setHasMore(false);
          } else {
            const existingIds = new Set(posts.map((p: any) => p.post_id || p.id));
            const unique = newPosts.filter((p: any) => !existingIds.has(p.post_id || p.id));
            if (unique.length === 0) setHasMore(false);
            else setPosts(prev => [...prev, ...unique]);
          }
        } else {
          setPosts(newPosts);
          setHasMore(newPosts.length >= 10);
          setCached('posts-feed', data);
        }
      }
    } catch (e) {
      console.log('Feed fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [activeTab, posts]);

  useEffect(() => {
    setLoading(true);
    setHasMore(true);
    setPage(0);
    fetchPosts();
  }, [activeTab]);

  const handleLoadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setPage(prev => prev + 1);
    fetchPosts(true);
  }, [loadingMore, hasMore, fetchPosts]);

  const renderFooter = () => {
    if (loadingMore) return (
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24 }}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={{ fontSize: 13, color: colors.textMuted }}>Loading more...</Text>
      </View>
    );
    if (!hasMore && posts.length > 0) return (
      <View style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Text style={{ fontSize: 13, color: colors.textMuted }}>You're all caught up!</Text>
      </View>
    );
    return null;
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Foodie Feed</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
        {TABS.map(t => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F4F4F5' }, active && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.tabText, { color: colors.textMuted }, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Posts list */}
      {loading ? (
        <SkeletonList count={3} dark={isDark} />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item, i) => item.post_id || `post-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchPosts(); }} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <RecommendationCard dish={item} mode="dine-out" />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="restaurant-outline"
              title={activeTab === 'following' ? 'No posts from people you follow' : 'No posts yet'}
              subtitle="Be the first to share a FoodCard!"
              actionLabel="Create FoodCard"
              onAction={() => router.push('/(tabs)/create')}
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
  tabBar: {
    flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 8,
    borderBottomWidth: 1, gap: 6,
  },
  tab: {
    paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999,
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 20 },
  cardWrap: { marginBottom: 0 },
});
