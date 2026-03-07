import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, FlatList, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const TABS = ['Posts', 'Following', 'Foodlist', 'Taste'];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Posts');
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [socialStats, setSocialStats] = useState({ followers_count: 0, following_count: 0 });
  const [foodlist, setFoodlist] = useState<any[]>([]);
  const [followingList, setFollowingList] = useState<any[]>([]);
  const [followersList, setFollowersList] = useState<any[]>([]);
  const [discoverUsers, setDiscoverUsers] = useState<any[]>([]);
  const [streakData, setStreakData] = useState<any>(null);

  useEffect(() => {
    if (user) {
      fetchMyPosts();
      fetchSocialStats();
      fetchFoodlist();
      fetchStreak();
      fetchFollowing();
      fetchFollowers();
      fetchDiscoverUsers();
    }
  }, [user]);

  const fetchMyPosts = async () => {
    setPostsLoading(true);
    try {
      const res = await apiFetch('/api/posts/mine');
      if (res.ok) { const d = await res.json(); setMyPosts(d.posts || []); }
    } catch {} finally { setPostsLoading(false); }
  };
  const fetchSocialStats = async () => {
    if (!user?.user_id) return;
    try { const res = await apiFetch(`/api/social/stats/${user.user_id}`); if (res.ok) setSocialStats(await res.json()); } catch {}
  };
  const fetchFoodlist = async () => {
    try { const res = await apiFetch('/api/foodlist'); if (res.ok) { const d = await res.json(); setFoodlist(d.items || []); } } catch {}
  };
  const fetchStreak = async () => {
    try { const res = await apiFetch('/api/quests/streak'); if (res.ok) setStreakData(await res.json()); } catch {}
  };
  const fetchFollowing = async () => {
    try { const res = await apiFetch('/api/social/following'); if (res.ok) { const d = await res.json(); setFollowingList(d.following || []); } } catch {}
  };
  const fetchFollowers = async () => {
    try { const res = await apiFetch('/api/social/followers'); if (res.ok) { const d = await res.json(); setFollowersList(d.followers || []); } } catch {}
  };
  const fetchDiscoverUsers = async () => {
    try { const res = await apiFetch('/api/social/discover'); if (res.ok) { const d = await res.json(); setDiscoverUsers(d.users || []); } } catch {}
  };

  const handleFollow = async (targetId: string) => {
    try {
      const res = await apiFetch(`/api/social/follow/${targetId}`, { method: 'POST' });
      if (res.ok) { fetchFollowing(); fetchSocialStats(); fetchDiscoverUsers(); }
    } catch {}
  };
  const handleUnfollow = async (targetId: string) => {
    try {
      const res = await apiFetch(`/api/social/unfollow/${targetId}`, { method: 'DELETE' });
      if (res.ok) { fetchFollowing(); fetchSocialStats(); }
    } catch {}
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (authLoading) {
    return <SafeAreaView style={s.safe}><View style={s.centered}><ActivityIndicator size="large" color={COLORS.primary} /></View></SafeAreaView>;
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.centered}>
          <View style={s.iconCircle}><Ionicons name="log-in" size={36} color={COLORS.white} /></View>
          <Text style={s.centeredTitle}>Sign in to view your profile</Text>
          <Text style={s.centeredSub}>Track your food discoveries, saved dishes, and personalised recommendations</Text>
          <TouchableOpacity testID="profile-signin-btn" style={s.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={s.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const displayName = user.name || 'Foodie';
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase();

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero header */}
        <View style={s.heroWrap}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80' }} style={StyleSheet.absoluteFillObject} />
          <View style={s.heroOverlay} />

          <View style={s.profileCard}>
            {user.picture ? (
              <Image source={{ uri: user.picture }} style={s.avatar} />
            ) : (
              <View style={s.avatarFallback}><Text style={s.avatarInitials}>{initials}</Text></View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={s.profileName}>{displayName}</Text>
              <Text style={s.profileHandle}>{user.username || user.email}</Text>
              <View style={s.statsRow}>
                <Text style={s.statText}><Text style={s.statNum}>{socialStats.followers_count}</Text> followers</Text>
                <Text style={s.statDot}>·</Text>
                <Text style={s.statText}><Text style={s.statNum}>{socialStats.following_count}</Text> following</Text>
              </View>
              <Text style={s.profileBio}>{user.bio || 'Food enthusiast | Global foodie'}</Text>
            </View>
            <View style={s.profileActions}>
              <TouchableOpacity testID="dm-btn" style={s.actionBtn} onPress={() => router.push('/dm')}>
                <Ionicons name="chatbubble-outline" size={16} color={COLORS.white} />
              </TouchableOpacity>
              <TouchableOpacity testID="premium-btn" style={s.actionBtn} onPress={() => router.push('/subscription')}>
                <Ionicons name="diamond-outline" size={16} color={COLORS.accent} />
              </TouchableOpacity>
              <TouchableOpacity testID="logout-btn" style={s.actionBtn} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={16} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.glassStatsBar}>
            {[
              { label: 'Posts', val: myPosts.length, icon: 'grid-outline' },
              { label: 'Foodlist', val: foodlist.length, icon: 'bookmark-outline' },
              { label: 'Streak', val: streakData?.current || 0, icon: 'flame-outline' },
            ].map(st => (
              <TouchableOpacity key={st.label} style={s.glassStat} onPress={() => setActiveTab(st.label === 'Streak' ? 'Taste' : st.label)}>
                <Ionicons name={st.icon as any} size={18} color={activeTab === (st.label === 'Streak' ? 'Taste' : st.label) ? COLORS.accent : 'rgba(255,255,255,0.6)'} />
                <Text style={[s.glassStatVal, activeTab === (st.label === 'Streak' ? 'Taste' : st.label) && { color: COLORS.accent }]}>{st.val}</Text>
                <Text style={s.glassStatLabel}>{st.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Tabs */}
        <View style={s.tabRow}>
          {TABS.map(tab => (
            <TouchableOpacity key={tab} testID={`tab-${tab.toLowerCase()}`} style={[s.tab, activeTab === tab && s.tabActive]} onPress={() => setActiveTab(tab)}>
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View style={s.tabContent}>
          {activeTab === 'Posts' && (
            postsLoading ? <View style={s.loadingWrap}><ActivityIndicator color={COLORS.primary} /></View> :
            myPosts.length === 0 ? (
              <View style={s.emptyWrap}>
                <Ionicons name="camera-outline" size={48} color={COLORS.gray600} />
                <Text style={s.emptyTitle}>No posts yet</Text>
                <Text style={s.emptySub}>Create your first FoodCard!</Text>
                <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/create')}>
                  <Ionicons name="add-circle" size={18} color={COLORS.white} />
                  <Text style={s.emptyBtnText}>Create FoodCard</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.postsGrid}>
                {myPosts.map((post, i) => (
                  <TouchableOpacity
                    key={post.post_id || i}
                    style={s.postGridItem}
                    onPress={() => router.push({ pathname: '/post-detail', params: { postId: post.post_id } })}
                  >
                    <Image source={{ uri: post.image_url || FALLBACK_IMG }} style={s.postGridImg} />
                    <View style={s.postGridOverlay}>
                      <View style={s.postGridStats}>
                        <Ionicons name="heart" size={12} color={COLORS.white} />
                        <Text style={s.postGridStatText}>{post.likes_count || 0}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )
          )}

          {activeTab === 'Following' && (
            <View style={s.followSection}>
              {/* Discover users */}
              {discoverUsers.length > 0 && (
                <View style={s.discoverSection}>
                  <Text style={s.discoverTitle}>Discover Foodies</Text>
                  <FlatList
                    data={discoverUsers.slice(0, 10)}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.user_id}
                    contentContainerStyle={{ paddingHorizontal: SPACING.md, gap: SPACING.md }}
                    renderItem={({ item }) => (
                      <View style={s.discoverCard}>
                        <View style={s.discoverAvatar}>
                          <Text style={s.discoverAvatarText}>{(item.name || 'U')[0]}</Text>
                        </View>
                        <Text style={s.discoverName} numberOfLines={1}>{item.name}</Text>
                        <TouchableOpacity
                          testID={`follow-${item.user_id}`}
                          style={s.followBtn}
                          onPress={() => handleFollow(item.user_id)}
                        >
                          <Text style={s.followBtnText}>Follow</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  />
                </View>
              )}

              {/* Following list */}
              <View style={s.followList}>
                <Text style={s.followListTitle}>Following ({followingList.length})</Text>
                {followingList.length === 0 ? (
                  <View style={s.emptyWrap}>
                    <Ionicons name="people-outline" size={40} color={COLORS.gray600} />
                    <Text style={s.emptyTitle}>Not following anyone yet</Text>
                    <Text style={s.emptySub}>Discover foodies above to follow!</Text>
                  </View>
                ) : (
                  followingList.map((u: any) => (
                    <View key={u.user_id} style={s.followCard}>
                      <View style={s.followAvatar}>
                        <Text style={s.followAvatarText}>{(u.name || 'U')[0]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.followName}>{u.name}</Text>
                        <Text style={s.followEmail}>{u.email}</Text>
                      </View>
                      <View style={s.followActions}>
                        <TouchableOpacity style={s.dmSmallBtn} onPress={() => router.push({ pathname: '/dm', params: { userId: u.user_id, userName: u.name } })}>
                          <Ionicons name="chatbubble" size={14} color={COLORS.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity style={s.unfollowBtn} onPress={() => handleUnfollow(u.user_id)}>
                          <Text style={s.unfollowText}>Unfollow</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Followers */}
              <View style={s.followList}>
                <Text style={s.followListTitle}>Followers ({followersList.length})</Text>
                {followersList.length === 0 ? (
                  <View style={s.emptyWrap}>
                    <Ionicons name="heart-outline" size={40} color={COLORS.gray600} />
                    <Text style={s.emptyTitle}>No followers yet</Text>
                  </View>
                ) : (
                  followersList.map((u: any) => (
                    <View key={u.user_id} style={s.followCard}>
                      <View style={s.followAvatar}><Text style={s.followAvatarText}>{(u.name || 'U')[0]}</Text></View>
                      <View style={{ flex: 1 }}><Text style={s.followName}>{u.name}</Text></View>
                    </View>
                  ))
                )}
              </View>
            </View>
          )}

          {activeTab === 'Foodlist' && (
            foodlist.length === 0 ? (
              <View style={s.emptyWrap}>
                <Ionicons name="bookmark-outline" size={48} color={COLORS.gray600} />
                <Text style={s.emptyTitle}>Your Foodlist is empty</Text>
                <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}>
                  <Ionicons name="sparkles" size={18} color={COLORS.white} />
                  <Text style={s.emptyBtnText}>Explore</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.foodlistWrap}>
                {foodlist.map((item, i) => (
                  <View key={item.item_id || i} style={s.foodlistCard}>
                    <Image source={{ uri: item.image || FALLBACK_IMG }} style={s.foodlistImg} />
                    <View style={s.foodlistBody}>
                      <Text style={s.foodlistName} numberOfLines={1}>{item.name}</Text>
                      {item.restaurant && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="location-outline" size={12} color={COLORS.primary} />
                          <Text style={s.foodlistSub} numberOfLines={1}>{item.restaurant}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )
          )}

          {activeTab === 'Taste' && (
            <View style={s.tasteContent}>
              {streakData && (
                <View style={s.streakCard}>
                  <View style={s.streakRow}>
                    {[
                      { icon: 'flame', color: COLORS.primary, val: streakData.current || 0, label: 'Current' },
                      { icon: 'trophy', color: COLORS.accent, val: streakData.best || 0, label: 'Best' },
                      { icon: 'checkmark-circle', color: COLORS.success, val: streakData.verified_count || 0, label: 'Verified' },
                    ].map((st, i) => (
                      <React.Fragment key={st.label}>
                        {i > 0 && <View style={s.streakDivider} />}
                        <View style={s.streakItem}>
                          <Ionicons name={st.icon as any} size={24} color={st.color} />
                          <Text style={s.streakVal}>{st.val}</Text>
                          <Text style={s.streakLabel}>{st.label}</Text>
                        </View>
                      </React.Fragment>
                    ))}
                  </View>
                  {streakData.badges?.length > 0 && (
                    <View style={s.badgesRow}>
                      {streakData.badges.map((b: string, i: number) => (
                        <View key={i} style={s.badge}><Text style={s.badgeText}>{b}</Text></View>
                      ))}
                    </View>
                  )}
                </View>
              )}
              <TouchableOpacity style={s.tasteBtn} onPress={() => router.push('/(tabs)/surprise')}>
                <Ionicons name="sparkles" size={18} color={COLORS.white} />
                <Text style={s.tasteBtnText}>Generate My Food Personality</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgDark },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  iconCircle: { width: 80, height: 80, borderRadius: 28, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg },
  centeredTitle: { fontSize: 22, ...FONT.bold, color: COLORS.white, textAlign: 'center', marginBottom: SPACING.sm },
  centeredSub: { fontSize: 14, color: COLORS.gray400, textAlign: 'center', marginBottom: SPACING.lg, lineHeight: 20 },
  primaryBtn: { height: 52, borderRadius: RADIUS.full, backgroundColor: COLORS.primary, paddingHorizontal: SPACING.xl, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 16, ...FONT.bold, color: COLORS.white },

  heroWrap: { height: 340, justifyContent: 'flex-end' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  profileCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md,
    marginHorizontal: SPACING.md, marginBottom: SPACING.sm,
    backgroundColor: COLORS.bgGlass, borderRadius: RADIUS.xl, padding: SPACING.md,
  },
  avatar: { width: 64, height: 64, borderRadius: RADIUS.xl, borderWidth: 3, borderColor: COLORS.primary },
  avatarFallback: { width: 64, height: 64, borderRadius: RADIUS.xl, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)' },
  avatarInitials: { fontSize: 22, ...FONT.bold, color: COLORS.white },
  profileName: { fontSize: 20, ...FONT.bold, color: COLORS.white },
  profileHandle: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statText: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statNum: { ...FONT.bold, color: 'rgba(255,255,255,0.9)' },
  statDot: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  profileBio: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  profileActions: { gap: 6 },
  actionBtn: { width: 32, height: 32, borderRadius: RADIUS.full, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },

  glassStatsBar: { flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: SPACING.md, marginBottom: -20, backgroundColor: COLORS.bgGlass, borderRadius: RADIUS.xl, padding: SPACING.md },
  glassStat: { alignItems: 'center', gap: 2 },
  glassStatVal: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  glassStatLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)' },

  tabRow: { flexDirection: 'row', marginTop: 28, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)', paddingHorizontal: SPACING.md },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, ...FONT.medium, color: COLORS.gray400 },
  tabTextActive: { color: COLORS.primary, ...FONT.bold },

  tabContent: { minHeight: 300, paddingBottom: SPACING.xxl },
  loadingWrap: { paddingVertical: SPACING.xxl, alignItems: 'center' },

  emptyWrap: { alignItems: 'center', paddingVertical: SPACING.xxl * 2, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontSize: 18, ...FONT.bold, color: COLORS.gray400, marginTop: SPACING.md },
  emptySub: { fontSize: 14, color: COLORS.gray500, textAlign: 'center', marginTop: 4, marginBottom: SPACING.md },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, borderRadius: RADIUS.full, paddingHorizontal: SPACING.lg, paddingVertical: 12 },
  emptyBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },

  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: SPACING.sm },
  postGridItem: { width: (SCREEN_W - SPACING.sm * 4) / 3, margin: SPACING.sm / 2, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: COLORS.bgCard },
  postGridImg: { width: '100%', aspectRatio: 1 },
  postGridOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  postGridStats: { flexDirection: 'row', alignItems: 'center', gap: 4, opacity: 0 },
  postGridStatText: { fontSize: 12, ...FONT.bold, color: COLORS.white },

  // Following section
  followSection: { paddingBottom: SPACING.xxl },
  discoverSection: { marginVertical: SPACING.md },
  discoverTitle: { fontSize: 18, ...FONT.bold, color: COLORS.white, paddingHorizontal: SPACING.md, marginBottom: SPACING.sm },
  discoverCard: { width: 120, alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xl, padding: SPACING.md, gap: 8 },
  discoverAvatar: { width: 48, height: 48, borderRadius: RADIUS.full, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  discoverAvatarText: { fontSize: 18, ...FONT.bold, color: COLORS.white },
  discoverName: { fontSize: 13, ...FONT.semibold, color: COLORS.white, textAlign: 'center' },
  followBtn: { backgroundColor: COLORS.primary, borderRadius: RADIUS.full, paddingHorizontal: 16, paddingVertical: 6 },
  followBtnText: { fontSize: 12, ...FONT.bold, color: COLORS.white },

  followList: { paddingHorizontal: SPACING.md, marginTop: SPACING.lg },
  followListTitle: { fontSize: 16, ...FONT.bold, color: COLORS.white, marginBottom: SPACING.sm },
  followCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xl, padding: SPACING.md, marginBottom: SPACING.sm },
  followAvatar: { width: 40, height: 40, borderRadius: RADIUS.full, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  followAvatarText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  followName: { fontSize: 14, ...FONT.semibold, color: COLORS.white },
  followEmail: { fontSize: 12, color: COLORS.gray400 },
  followActions: { flexDirection: 'row', gap: 8 },
  dmSmallBtn: { width: 32, height: 32, borderRadius: RADIUS.full, backgroundColor: 'rgba(255,107,53,0.15)', alignItems: 'center', justifyContent: 'center' },
  unfollowBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.gray600 },
  unfollowText: { fontSize: 12, color: COLORS.gray400 },

  foodlistWrap: { padding: SPACING.md, gap: SPACING.md },
  foodlistCard: { flexDirection: 'row', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xl, overflow: 'hidden' },
  foodlistImg: { width: 100, height: 100, backgroundColor: COLORS.gray800 },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 15, ...FONT.bold, color: COLORS.white },
  foodlistSub: { fontSize: 12, color: COLORS.gray400 },

  tasteContent: { padding: SPACING.md, gap: SPACING.md },
  streakCard: { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.xl, padding: SPACING.lg },
  streakRow: { flexDirection: 'row', justifyContent: 'space-around' },
  streakItem: { alignItems: 'center', gap: 4 },
  streakVal: { fontSize: 24, ...FONT.bold, color: COLORS.white },
  streakLabel: { fontSize: 11, color: COLORS.gray400 },
  streakDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: 4 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: SPACING.md },
  badge: { backgroundColor: 'rgba(255,107,53,0.15)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: 1, borderColor: 'rgba(255,107,53,0.2)' },
  badgeText: { fontSize: 12, ...FONT.medium, color: COLORS.primary },
  tasteBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.primary, borderRadius: RADIUS.full, paddingVertical: 14 },
  tasteBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },
});
