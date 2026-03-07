import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import FoodPostCard from '../src/components/cards/FoodPostCard';
import EmptyState from '../src/components/ui/EmptyState';
import { COLORS, FONT, API_URL } from '../src/constants/theme';

const TABS = [
  { key: 'feed', label: 'Feed' },
  { key: 'following', label: 'Following' },
  { key: 'for_you', label: 'For You' },
  { key: 'trending', label: 'Trending' },
];

export default function FoodieFeedScreen() {
  const router = useRouter();
  const { tab: paramTab } = useLocalSearchParams<{ tab?: string }>();
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState(paramTab || 'feed');
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPosts = useCallback(async () => {
    try {
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const res = await fetch(`${API_URL}/api/posts/feed?tab=${activeTab}&limit=20`, { headers });
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (e) {
      console.log('Feed fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, token]);

  useEffect(() => {
    setLoading(true);
    fetchPosts();
  }, [fetchPosts]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#18181B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Foodie Feed</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map(t => {
          const active = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Posts list */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item, i) => item.post_id || `post-${i}`}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchPosts(); }} tintColor={COLORS.primary} />
          }
          renderItem={({ item }) => (
            <View style={styles.cardWrap}>
              <FoodPostCard
                post={item}
                onPress={() => item.post_id && router.push({ pathname: '/post-detail', params: { postId: item.post_id } })}
                onLike={() => {}}
                onComment={() => item.post_id && router.push({ pathname: '/post-detail', params: { postId: item.post_id } })}
              />
            </View>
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
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F4F4F5',
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#18181B' },
  tabBar: {
    flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: '#F4F4F5', gap: 4,
  },
  tab: {
    paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999,
    backgroundColor: '#F4F4F5',
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: '#71717A' },
  tabTextActive: { color: '#FFFFFF' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { padding: 16, gap: 20 },
  cardWrap: { marginBottom: 0 },
});
