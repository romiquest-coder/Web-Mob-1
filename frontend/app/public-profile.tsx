import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Dimensions, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, MapPin, Lock, Bookmark } from 'lucide-react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { FALLBACK_IMG } from '../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const PRIMARY = '#FF6B35';

export default function PublicProfileScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { user: currentUser } = useAuth();
  const { colors, isDark } = useTheme();
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({ followers_count: 0, following_count: 0, is_following: false });
  const [publicFoodlist, setPublicFoodlist] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'Posts' | 'Foodlist'>('Posts');
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);

  useEffect(() => {
    if (userId) { fetchProfile(); fetchStats(); fetchPublicFoodlist(); }
  }, [userId]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/auth/public-profile/${userId}`);
      if (res.ok) setProfile(await res.json());
    } catch {} finally { setLoading(false); }
  };

  const fetchStats = async () => {
    try {
      const res = await apiFetch(`/api/social/stats/${userId}`);
      if (res.ok) setStats(await res.json());
    } catch {}
  };

  const fetchPublicFoodlist = async () => {
    try {
      const res = await apiFetch(`/api/foodlist/public/${userId}`);
      if (res.ok) setPublicFoodlist(await res.json());
    } catch {}
  };

  const toggleFollow = async () => {
    setFollowLoading(true);
    try {
      if (stats.is_following) {
        await apiFetch(`/api/social/unfollow/${userId}`, { method: 'DELETE' });
        setStats(prev => ({ ...prev, is_following: false, followers_count: prev.followers_count - 1 }));
      } else {
        await apiFetch(`/api/social/follow/${userId}`, { method: 'POST' });
        setStats(prev => ({ ...prev, is_following: true, followers_count: prev.followers_count + 1 }));
      }
    } catch {} finally { setFollowLoading(false); }
  };

  if (loading) return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}><View style={s.center}><ActivityIndicator size="large" color={PRIMARY} /></View></SafeAreaView>;
  if (!profile) return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}><View style={s.center}><Text style={{ color: colors.textMuted }}>User not found</Text></View></SafeAreaView>;

  const initial = (profile.name || 'U').charAt(0).toUpperCase();
  const cuisines = profile.taste_preferences?.cuisines || [];
  const isOwnProfile = currentUser?.user_id === userId;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View style={[s.header, { backgroundColor: colors.background }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <ArrowLeft size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: colors.text }]}>{profile.name || 'Profile'}</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Avatar & Info */}
        <View style={s.profileSection}>
          {profile.picture ? (
            <Image source={{ uri: profile.picture }} style={s.avatar} />
          ) : (
            <View style={s.avatarFallback}><Text style={s.avatarInitial}>{initial}</Text></View>
          )}
          <Text style={[s.name, { color: colors.text }]}>{profile.name}</Text>
          <Text style={[s.handle, { color: colors.textMuted }]}>{profile.username || '@user'}</Text>
          {profile.bio && <Text style={[s.bio, { color: colors.textSecondary }]}>{profile.bio}</Text>}

          {/* Cuisine chips */}
          {cuisines.length > 0 && (
            <View style={s.chipRow}>
              {cuisines.map((c: string) => (
                <View key={c} style={[s.chip, { backgroundColor: isDark ? '#3F2F1F' : '#FFF7ED' }]}>
                  <Text style={[s.chipText, { color: PRIMARY }]}>{c}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Stats */}
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={[s.statNum, { color: colors.text }]}>{profile.posts || 0}</Text>
              <Text style={[s.statLabel, { color: colors.textMuted }]}>Posts</Text>
            </View>
            <View style={[s.statDivider, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <Text style={[s.statNum, { color: colors.text }]}>{stats.followers_count}</Text>
              <Text style={[s.statLabel, { color: colors.textMuted }]}>Followers</Text>
            </View>
            <View style={[s.statDivider, { backgroundColor: colors.border }]} />
            <View style={s.statItem}>
              <Text style={[s.statNum, { color: colors.text }]}>{stats.following_count}</Text>
              <Text style={[s.statLabel, { color: colors.textMuted }]}>Following</Text>
            </View>
          </View>

          {/* Follow button */}
          {!isOwnProfile && (
            <TouchableOpacity
              style={[s.followBtn, stats.is_following && s.followingBtn]}
              onPress={toggleFollow}
              disabled={followLoading}
            >
              {followLoading ? (
                <ActivityIndicator size="small" color={stats.is_following ? PRIMARY : '#FFF'} />
              ) : (
                <Text style={[s.followBtnText, stats.is_following && s.followingBtnText]}>
                  {stats.is_following ? 'Following' : 'Follow'}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Tabs */}
        <View style={[s.tabBar, { borderBottomColor: colors.border }]}>
          {(['Posts', 'Foodlist'] as const).map(tab => (
            <TouchableOpacity key={tab} style={[s.tab, activeTab === tab && s.tabActive]} onPress={() => setActiveTab(tab)}>
              <Text style={[s.tabText, { color: colors.textMuted }, activeTab === tab && s.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab content */}
        {activeTab === 'Posts' && (
          <View style={s.postsGrid}>
            {(profile.posts || 0) === 0 ? (
              <View style={s.emptyWrap}><Text style={[s.emptyText, { color: colors.textMuted }]}>No posts yet</Text></View>
            ) : (
              <Text style={[s.emptyText, { color: colors.textMuted, padding: 40 }]}>Posts will appear here</Text>
            )}
          </View>
        )}
        {activeTab === 'Foodlist' && (
          <View style={s.foodlistSection}>
            {!publicFoodlist || !publicFoodlist.is_public ? (
              <View style={s.emptyWrap}>
                <Lock size={40} color={colors.textMuted} />
                <Text style={[s.emptyText, { color: colors.textMuted }]}>This Foodlist is private</Text>
              </View>
            ) : publicFoodlist.items.length === 0 ? (
              <View style={s.emptyWrap}>
                <Bookmark size={40} color={colors.textMuted} />
                <Text style={[s.emptyText, { color: colors.textMuted }]}>Foodlist is empty</Text>
              </View>
            ) : (
              publicFoodlist.items.map((item: any, i: number) => (
                <View key={item.item_id || i} style={[s.foodlistCard, { backgroundColor: colors.card }]}>
                  <Image source={{ uri: item.image || FALLBACK_IMG }} style={s.foodlistImg} />
                  <View style={s.foodlistBody}>
                    <Text style={[s.foodlistName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
                    {item.restaurant && <Text style={[s.foodlistSub, { color: colors.textMuted }]} numberOfLines={1}>{item.restaurant}</Text>}
                    {item.cuisine && <Text style={[s.foodlistCuisine, { color: PRIMARY }]}>{item.cuisine}</Text>}
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  profileSection: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 8 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: PRIMARY },
  avatarFallback: { width: 96, height: 96, borderRadius: 48, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: PRIMARY },
  avatarInitial: { fontSize: 40, fontWeight: '800', color: '#FFF' },
  name: { fontSize: 24, fontWeight: '800', marginTop: 12 },
  handle: { fontSize: 15, marginTop: 2 },
  bio: { fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  chipText: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: 20, paddingVertical: 16 },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 13, marginTop: 2 },
  statDivider: { width: 1, height: 32 },
  followBtn: { backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 40, paddingVertical: 12, marginTop: 8 },
  followingBtn: { backgroundColor: 'transparent', borderWidth: 2, borderColor: PRIMARY },
  followBtnText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  followingBtnText: { color: PRIMARY },
  tabBar: { flexDirection: 'row', marginTop: 20, marginHorizontal: 16, borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: PRIMARY },
  tabText: { fontSize: 15, fontWeight: '600' },
  tabTextActive: { color: PRIMARY, fontWeight: '700' },
  postsGrid: { minHeight: 200 },
  emptyWrap: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, textAlign: 'center' },
  foodlistSection: { padding: 16, gap: 12 },
  foodlistCard: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  foodlistImg: { width: 80, height: 80 },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 2 },
  foodlistName: { fontSize: 15, fontWeight: '700' },
  foodlistSub: { fontSize: 13 },
  foodlistCuisine: { fontSize: 12, fontWeight: '600', marginTop: 2 },
});
