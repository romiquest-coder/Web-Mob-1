import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Star, Bookmark, Flame, Edit3, Sparkles, Camera, Grid3X3, Users,
} from 'lucide-react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const DARK_BG = '#000000';
const CARD_BG = '#0A0A0A';
const GLASS_BG = 'rgba(0,0,0,0.75)';
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const TEXT_MUTED = '#71717A';

/* ── FoodQuest Logo SVG ── */
function FoodQuestLogo() {
  return (
    <View style={{ width: 36, height: 36 }}>
      <Svg width={36} height={36} viewBox="0 0 40 40">
        <Rect x="2" y="2" width="36" height="36" rx="8" stroke={PRIMARY} strokeWidth="2" fill="none" />
        <Circle cx="20" cy="16" r="8" stroke="#00CED1" strokeWidth="1.5" fill="none" />
        <Path d="M10 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M8 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M12 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M30 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M30 10C32 10 33 12 33 14C33 16 31 17 30 17" stroke="#FFD700" strokeWidth="1" fill="none" />
        <Path d="M35 5V11" stroke={PRIMARY} strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M32 8H38" stroke={PRIMARY} strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

// Profile tabs - 4 tabs as per spec
const PROFILE_TABS = [
  { key: 'Posts', label: 'Posts' },
  { key: 'Following', label: 'Following' },
  { key: 'Foodlist', label: 'Foodlist' },
  { key: 'Taste', label: 'Taste' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Posts');
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [socialStats, setSocialStats] = useState({ followers_count: 0, following_count: 0 });
  const [foodlist, setFoodlist] = useState<any[]>([]);
  const [streakData, setStreakData] = useState<any>(null);
  const [followingList, setFollowingList] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      fetchMyPosts();
      fetchSocialStats();
      fetchFoodlist();
      fetchStreak();
      fetchFollowing();
    }
  }, [user]);

  const fetchMyPosts = async () => {
    setPostsLoading(true);
    try { const res = await apiFetch('/api/posts/mine'); if (res.ok) { const d = await res.json(); setMyPosts(d.posts || []); } } catch {} finally { setPostsLoading(false); }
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

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (authLoading) {
    return <SafeAreaView style={s.safe}><View style={s.centered}><ActivityIndicator size="large" color={PRIMARY} /></View></SafeAreaView>;
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.centered}>
          <View style={s.signInAvatar}><Camera size={40} color="#FFF" /></View>
          <Text style={s.centeredTitle}>Sign in to view your profile</Text>
          <Text style={s.centeredSub}>Track your food discoveries, saved dishes, and personalized recommendations</Text>
          <TouchableOpacity testID="profile-signin-btn" style={s.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={s.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const displayName = user.name || 'Foodie';
  const initial = displayName.charAt(0).toUpperCase();
  const username = user.username || user.email?.split('@')[0] || 'user';
  const streak = streakData?.current_streak || 0;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
        {/* ── TOP NAV BAR ── */}
        <View style={s.navBar}>
          <View style={s.navLogoRow}>
            <FoodQuestLogo />
            <Text style={s.navLogoText}>
              <Text style={{ color: PRIMARY }}>Food</Text>
              <Text style={{ color: ACCENT }}>Quest</Text>
            </Text>
          </View>
          <TouchableOpacity style={s.phoneIcon}>
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Rect x="5" y="2" width="14" height="20" rx="2" stroke={PRIMARY} strokeWidth="2" fill="none" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* ── HERO IMAGE (edge-to-edge) ── */}
        <View style={s.heroWrap}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80' }}
            style={s.heroImage}
          />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={s.heroGradient} />
        </View>

        {/* ── PROFILE SECTION (overlays hero) ── */}
        <View style={s.profileSection}>
          {/* Avatar with orange ring */}
          <View style={s.avatarWrap}>
            {user.picture ? (
              <Image source={{ uri: user.picture }} style={s.avatar} />
            ) : (
              <View style={s.avatarFallback}>
                <Text style={s.avatarInitial}>{initial}</Text>
              </View>
            )}
          </View>

          {/* User Info */}
          <View style={s.userInfo}>
            <Text style={s.userName}>{displayName}</Text>
            <Text style={s.userHandle}>@{username}</Text>
            <View style={s.statsRow}>
              <Text style={s.statText}><Text style={s.statBold}>{socialStats.followers_count}</Text> followers</Text>
              <Text style={s.statDot}>·</Text>
              <Text style={s.statText}><Text style={s.statBold}>{socialStats.following_count}</Text> following</Text>
            </View>
            <Text style={s.userBio}>{user.bio || 'Food enthusiast | Global foodie'}</Text>
          </View>

          {/* Edit Profile Button */}
          <TouchableOpacity style={s.editBtn} onPress={() => {}}>
            <Edit3 size={14} color="#FFFFFF" />
            <Text style={s.editBtnText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        {/* ── STATS BAR (Posts, Foodlist, Streak) ── */}
        <View style={s.statsBar}>
          <View style={s.statItem}>
            <Grid3X3 size={18} color={PRIMARY} />
            <Text style={s.statItemCount}>{myPosts.length}</Text>
            <Text style={s.statItemLabel}>Posts</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Bookmark size={18} color={PRIMARY} />
            <Text style={s.statItemCount}>{foodlist.length}</Text>
            <Text style={s.statItemLabel}>Foodlist</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Flame size={18} color={PRIMARY} />
            <Text style={s.statItemCount}>{streak}</Text>
            <Text style={s.statItemLabel}>Streak</Text>
          </View>
        </View>

        {/* ── TAB BAR (4 tabs) ── */}
        <View style={s.tabBar}>
          {PROFILE_TABS.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                testID={`tab-${tab.key.toLowerCase()}`}
                style={[s.tab, isActive && s.tabActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text style={[s.tabText, isActive && s.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── TAB CONTENT ── */}
        <View style={s.tabContent}>
          {/* Posts Tab */}
          {activeTab === 'Posts' && (
            postsLoading ? <View style={s.loadingWrap}><ActivityIndicator color={PRIMARY} /></View> :
            myPosts.length === 0 ? (
              <View style={s.emptyWrap}>
                <Grid3X3 size={40} color={TEXT_MUTED} />
                <Text style={s.emptyText}>Your food journey starts here! Share moments on the Foodie Feed.</Text>
                <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/create')}>
                  <Camera size={16} color="#FFF" />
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
                  </TouchableOpacity>
                ))}
              </View>
            )
          )}

          {/* Following Tab */}
          {activeTab === 'Following' && (
            followingList.length === 0 ? (
              <View style={s.emptyWrap}>
                <Users size={40} color={TEXT_MUTED} />
                <Text style={s.emptyText}>You're not following anyone yet</Text>
                <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}>
                  <Sparkles size={16} color="#FFF" />
                  <Text style={s.emptyBtnText}>Discover Foodies</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={s.followingList}>
                {followingList.map((item, i) => (
                  <View key={item.user_id || i} style={s.followingCard}>
                    <View style={s.followingAvatar}>
                      <Text style={s.followingAvatarText}>{(item.name || 'U')[0]}</Text>
                    </View>
                    <View style={s.followingInfo}>
                      <Text style={s.followingName}>{item.name || 'User'}</Text>
                      <Text style={s.followingHandle}>@{item.username || 'user'}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )
          )}

          {/* Foodlist Tab */}
          {activeTab === 'Foodlist' && (
            foodlist.length === 0 ? (
              <View style={s.emptyWrap}>
                <Bookmark size={40} color={TEXT_MUTED} />
                <Text style={s.emptyText}>Your Foodlist is empty</Text>
                <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}>
                  <Sparkles size={16} color="#FFF" />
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
                      {item.restaurant && <Text style={s.foodlistSub} numberOfLines={1}>{item.restaurant}</Text>}
                    </View>
                  </View>
                ))}
              </View>
            )
          )}

          {/* Taste Tab */}
          {activeTab === 'Taste' && (
            <View style={s.emptyWrap}>
              <Star size={40} color={TEXT_MUTED} />
              <Text style={s.emptyText}>Your taste preferences will appear here</Text>
              <Text style={s.emptySubText}>Rate and save dishes to build your taste profile</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── AI SPARKLE BUTTON ── */}
      <TouchableOpacity style={s.aiSparkle} onPress={() => router.push('/(tabs)/surprise')}>
        <Sparkles size={22} color="#8A2BE2" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DARK_BG },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  signInAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  centeredTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 8 },
  centeredSub: { fontSize: 14, color: TEXT_MUTED, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  primaryBtn: { height: 52, borderRadius: 26, backgroundColor: PRIMARY, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Nav bar
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARK_BG,
  },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navLogoText: { fontSize: 20, fontWeight: '700' },
  phoneIcon: { padding: 4 },

  // Hero (edge-to-edge)
  heroWrap: { height: 220, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%' },

  // Profile section
  profileSection: {
    marginTop: -100, paddingHorizontal: 20, paddingBottom: 16,
    flexDirection: 'row', alignItems: 'flex-start',
  },
  avatarWrap: { marginRight: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: PRIMARY },
  avatarFallback: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: PRIMARY,
  },
  avatarInitial: { fontSize: 32, fontWeight: '700', color: '#FFFFFF' },
  userInfo: { flex: 1, paddingTop: 10 },
  userName: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  userHandle: { fontSize: 14, color: TEXT_MUTED, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statText: { fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  statBold: { fontWeight: '700', color: '#FFFFFF' },
  statDot: { fontSize: 10, color: 'rgba(255,255,255,0.4)' },
  userBio: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 6 },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, marginTop: 10,
  },
  editBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },

  // Stats bar
  statsBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 16,
    borderRadius: 16, paddingVertical: 16, marginTop: 8,
  },
  statItem: { alignItems: 'center', gap: 4 },
  statItemCount: { fontSize: 22, fontWeight: '700', color: PRIMARY },
  statItemLabel: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.1)' },

  // Tab bar
  tabBar: {
    flexDirection: 'row', marginTop: 16, marginHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: PRIMARY },
  tabText: { fontSize: 14, fontWeight: '500', color: TEXT_MUTED },
  tabTextActive: { color: PRIMARY, fontWeight: '700' },

  // Tab content
  tabContent: { minHeight: 300, backgroundColor: DARK_BG },
  loadingWrap: { paddingVertical: 60, alignItems: 'center' },

  // Empty state
  emptyWrap: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyText: { fontSize: 15, color: 'rgba(255,255,255,0.7)', textAlign: 'center', lineHeight: 22 },
  emptySubText: { fontSize: 13, color: TEXT_MUTED, textAlign: 'center' },
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: PRIMARY, borderRadius: 24,
    paddingHorizontal: 20, paddingVertical: 12, marginTop: 8,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // Posts grid
  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 2 },
  postGridItem: {
    width: (SCREEN_W - 8) / 3, aspectRatio: 1, margin: 1,
    borderRadius: 4, overflow: 'hidden', backgroundColor: '#18181B',
  },
  postGridImg: { width: '100%', height: '100%' },

  // Following list
  followingList: { padding: 16, gap: 12 },
  followingCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#18181B', borderRadius: 12 },
  followingAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  followingAvatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  followingInfo: { flex: 1 },
  followingName: { fontSize: 15, fontWeight: '600', color: '#FFF' },
  followingHandle: { fontSize: 12, color: TEXT_MUTED },

  // Foodlist
  foodlistWrap: { padding: 16, gap: 12 },
  foodlistCard: { flexDirection: 'row', backgroundColor: '#18181B', borderRadius: 16, overflow: 'hidden' },
  foodlistImg: { width: 100, height: 100, backgroundColor: '#27272A' },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  foodlistSub: { fontSize: 12, color: TEXT_MUTED },

  // AI sparkle
  aiSparkle: {
    position: 'absolute', bottom: 24, right: 20,
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(138,43,226,0.2)', alignItems: 'center', justifyContent: 'center',
  },
});
