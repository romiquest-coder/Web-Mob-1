import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, Bookmark, Flame, Edit3, Sparkles, Camera, Grid3X3, Users, Sun, Moon } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Ellipse } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { apiFetch } from '../../src/utils/api';
import { FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const GOLD = '#D4A84B';

/* ── FoodQuest Logo SVG ── */
function FoodQuestLogo() {
  return (
    <Svg width={40} height={40} viewBox="0 0 100 100">
      <Rect x="5" y="5" width="90" height="90" rx="16" stroke={GOLD} strokeWidth="4" fill="none" />
      <Path d="M22 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Path d="M18 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M22 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M26 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="22" cy="30" rx="6" ry="3" stroke={GOLD} strokeWidth="1.5" fill="none" />
      <Path d="M78 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Ellipse cx="78" cy="25" rx="5" ry="8" fill={GOLD} />
      <Circle cx="50" cy="50" r="22" stroke={GOLD} strokeWidth="3" fill="none" />
      <Circle cx="50" cy="50" r="18" fill="#1a1a3a" />
      <Path d="M38 45C42 42 48 40 55 42C60 44 65 50 62 58C58 64 48 66 42 62C36 58 35 50 38 45Z" fill="#D4A84B" opacity="0.6" />
      <Path d="M66 66L78 78" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <Path d="M85 75V90" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
      <Path d="M77.5 82.5H92.5" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

// Profile tabs
const PROFILE_TABS = [
  { key: 'Posts', label: 'Posts' },
  { key: 'Following', label: 'Following' },
  { key: 'Foodlist', label: 'Foodlist' },
  { key: 'Taste', label: 'Taste' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('Posts');
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [socialStats, setSocialStats] = useState({ followers_count: 0, following_count: 0 });
  const [foodlist, setFoodlist] = useState<any[]>([]);
  const [streakData, setStreakData] = useState<any>(null);
  const [followingList, setFollowingList] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      fetchMyPosts(); fetchSocialStats(); fetchFoodlist(); fetchStreak(); fetchFollowing();
    }
  }, [user]);

  const fetchMyPosts = async () => { setPostsLoading(true); try { const res = await apiFetch('/api/posts/mine'); if (res.ok) setMyPosts((await res.json()).posts || []); } catch {} finally { setPostsLoading(false); } };
  const fetchSocialStats = async () => { if (!user?.user_id) return; try { const res = await apiFetch(`/api/social/stats/${user.user_id}`); if (res.ok) setSocialStats(await res.json()); } catch {} };
  const fetchFoodlist = async () => { try { const res = await apiFetch('/api/foodlist'); if (res.ok) setFoodlist((await res.json()).items || []); } catch {} };
  const fetchStreak = async () => { try { const res = await apiFetch('/api/quests/streak'); if (res.ok) setStreakData(await res.json()); } catch {} };
  const fetchFollowing = async () => { try { const res = await apiFetch('/api/social/following'); if (res.ok) setFollowingList((await res.json()).following || []); } catch {} };

  const handleLogout = () => { Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: logout }]); };

  if (authLoading) return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}><View style={s.centered}><ActivityIndicator size="large" color={PRIMARY} /></View></SafeAreaView>;

  if (!user) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
        <View style={s.centered}>
          <View style={s.signInAvatar}><Camera size={40} color="#FFF" /></View>
          <Text style={[s.centeredTitle, { color: colors.text }]}>Sign in to view your profile</Text>
          <Text style={[s.centeredSub, { color: colors.textMuted }]}>Track your food discoveries, saved dishes, and personalized recommendations</Text>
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
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* ── TOP NAV BAR ── */}
        <View style={[s.navBar, { backgroundColor: colors.background }]}>
          <View style={s.navLogoRow}>
            <FoodQuestLogo />
            <Text style={s.navLogoText}><Text style={{ color: PRIMARY }}>Food</Text><Text style={{ color: ACCENT }}>Quest</Text></Text>
          </View>
          <TouchableOpacity style={s.themeBtn} onPress={toggleTheme}>
            {isDark ? <Sun size={22} color={ACCENT} strokeWidth={2} /> : <Moon size={22} color="#18181B" strokeWidth={2} />}
          </TouchableOpacity>
        </View>

        {/* ── HERO IMAGE ── */}
        <View style={s.heroWrap}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80' }} style={s.heroImage} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={s.heroGradient} />
        </View>

        {/* ── PROFILE SECTION ── */}
        <View style={s.profileSection}>
          <View style={s.avatarWrap}>
            {user.picture ? <Image source={{ uri: user.picture }} style={s.avatar} /> : <View style={s.avatarFallback}><Text style={s.avatarInitial}>{initial}</Text></View>}
          </View>
          <View style={s.userInfo}>
            <Text style={[s.userName, { color: colors.text }]}>{displayName}</Text>
            <Text style={[s.userHandle, { color: colors.textMuted }]}>@{username}</Text>
            <View style={s.statsRow}>
              <Text style={[s.statText, { color: colors.textSecondary }]}><Text style={[s.statBold, { color: colors.text }]}>{socialStats.followers_count}</Text> followers</Text>
              <Text style={[s.statDot, { color: colors.textMuted }]}>·</Text>
              <Text style={[s.statText, { color: colors.textSecondary }]}><Text style={[s.statBold, { color: colors.text }]}>{socialStats.following_count}</Text> following</Text>
            </View>
            <Text style={[s.userBio, { color: colors.textSecondary }]}>{user.bio || 'Food enthusiast | Global foodie'}</Text>
          </View>
          <TouchableOpacity style={s.editBtn}><Edit3 size={14} color="#FFFFFF" /><Text style={s.editBtnText}>Edit Profile</Text></TouchableOpacity>
        </View>

        {/* ── STATS BAR ── */}
        <View style={[s.statsBar, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}>
          <View style={s.statItem}><Grid3X3 size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{myPosts.length}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Posts</Text></View>
          <View style={[s.statDivider, { backgroundColor: colors.border }]} />
          <View style={s.statItem}><Bookmark size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{foodlist.length}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Foodlist</Text></View>
          <View style={[s.statDivider, { backgroundColor: colors.border }]} />
          <View style={s.statItem}><Flame size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{streak}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Streak</Text></View>
        </View>

        {/* ── TAB BAR ── */}
        <View style={[s.tabBar, { borderBottomColor: colors.border }]}>
          {PROFILE_TABS.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity key={tab.key} testID={`tab-${tab.key.toLowerCase()}`} style={[s.tab, isActive && s.tabActive]} onPress={() => setActiveTab(tab.key)}>
                <Text style={[s.tabText, { color: colors.textMuted }, isActive && s.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── TAB CONTENT ── */}
        <View style={s.tabContent}>
          {activeTab === 'Posts' && (postsLoading ? <View style={s.loadingWrap}><ActivityIndicator color={PRIMARY} /></View> : myPosts.length === 0 ? (
            <View style={s.emptyWrap}><Grid3X3 size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>Your food journey starts here!</Text><TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/create')}><Camera size={16} color="#FFF" /><Text style={s.emptyBtnText}>Create FoodCard</Text></TouchableOpacity></View>
          ) : <View style={s.postsGrid}>{myPosts.map((post, i) => <TouchableOpacity key={post.post_id || i} style={s.postGridItem} onPress={() => router.push({ pathname: '/post-detail', params: { postId: post.post_id } })}><Image source={{ uri: post.image_url || FALLBACK_IMG }} style={s.postGridImg} /></TouchableOpacity>)}</View>)}
          {activeTab === 'Following' && (followingList.length === 0 ? <View style={s.emptyWrap}><Users size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>You're not following anyone yet</Text></View> : <View style={s.followingList}>{followingList.map((item, i) => <View key={item.user_id || i} style={[s.followingCard, { backgroundColor: colors.card }]}><View style={s.followingAvatar}><Text style={s.followingAvatarText}>{(item.name || 'U')[0]}</Text></View><View style={s.followingInfo}><Text style={[s.followingName, { color: colors.text }]}>{item.name || 'User'}</Text><Text style={[s.followingHandle, { color: colors.textMuted }]}>@{item.username || 'user'}</Text></View></View>)}</View>)}
          {activeTab === 'Foodlist' && (foodlist.length === 0 ? <View style={s.emptyWrap}><Bookmark size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>Your Foodlist is empty</Text><TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}><Sparkles size={16} color="#FFF" /><Text style={s.emptyBtnText}>Explore</Text></TouchableOpacity></View> : <View style={s.foodlistWrap}>{foodlist.map((item, i) => <View key={item.item_id || i} style={[s.foodlistCard, { backgroundColor: colors.card }]}><Image source={{ uri: item.image || FALLBACK_IMG }} style={s.foodlistImg} /><View style={s.foodlistBody}><Text style={[s.foodlistName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>{item.restaurant && <Text style={[s.foodlistSub, { color: colors.textMuted }]} numberOfLines={1}>{item.restaurant}</Text>}</View></View>)}</View>)}
          {activeTab === 'Taste' && <View style={s.emptyWrap}><Star size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>Your taste preferences will appear here</Text><Text style={[s.emptySubText, { color: colors.textMuted }]}>Rate and save dishes to build your taste profile</Text></View>}
        </View>
      </ScrollView>

      {/* ── AI SPARKLE BUTTON ── */}
      <TouchableOpacity style={s.aiSparkle} onPress={() => router.push('/(tabs)/surprise')}><Sparkles size={22} color="#8A2BE2" /></TouchableOpacity>

      {/* ── SIGN OUT BUTTON ── */}
      <View style={{ position: 'absolute', bottom: 80, left: 0, right: 0, alignItems: 'center' }}>
        <TouchableOpacity testID="signout-btn" style={[s.signOutBtn, { borderColor: colors.border }]} onPress={handleLogout}>
          <Text style={[s.signOutText, { color: colors.textMuted }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  signInAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  centeredTitle: { fontSize: 24, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  centeredSub: { fontSize: 15, textAlign: 'center', marginBottom: 24, lineHeight: 22 },
  primaryBtn: { height: 52, borderRadius: 26, backgroundColor: PRIMARY, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLogoText: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  themeBtn: { padding: 8, borderRadius: 20 },
  heroWrap: { height: 220, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%' },
  profileSection: { marginTop: -100, paddingHorizontal: 20, paddingBottom: 16, flexDirection: 'row', alignItems: 'flex-start' },
  avatarWrap: { marginRight: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: PRIMARY },
  avatarFallback: { width: 80, height: 80, borderRadius: 40, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: PRIMARY },
  avatarInitial: { fontSize: 34, fontWeight: '800', color: '#FFFFFF' },
  userInfo: { flex: 1, paddingTop: 10 },
  userName: { fontSize: 24, fontWeight: '800' },
  userHandle: { fontSize: 15, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statText: { fontSize: 14 },
  statBold: { fontWeight: '700' },
  statDot: { fontSize: 10 },
  userBio: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginTop: 10 },
  editBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  statsBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 16, borderRadius: 16, paddingVertical: 16, marginTop: 8 },
  statItem: { alignItems: 'center', gap: 4 },
  statItemCount: { fontSize: 24, fontWeight: '800', color: PRIMARY },
  statItemLabel: { fontSize: 13, fontWeight: '500' },
  statDivider: { width: 1, height: 40 },
  tabBar: { flexDirection: 'row', marginTop: 16, marginHorizontal: 16, borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: PRIMARY },
  tabText: { fontSize: 15, fontWeight: '600' },
  tabTextActive: { color: PRIMARY, fontWeight: '700' },
  tabContent: { minHeight: 300 },
  loadingWrap: { paddingVertical: 60, alignItems: 'center' },
  emptyWrap: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyText: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
  emptySubText: { fontSize: 14, textAlign: 'center' },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 2 },
  postGridItem: { width: (SCREEN_W - 8) / 3, aspectRatio: 1, margin: 1, borderRadius: 4, overflow: 'hidden' },
  postGridImg: { width: '100%', height: '100%' },
  followingList: { padding: 16, gap: 12 },
  followingCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12 },
  followingAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  followingAvatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  followingInfo: { flex: 1 },
  followingName: { fontSize: 16, fontWeight: '600' },
  followingHandle: { fontSize: 13 },
  foodlistWrap: { padding: 16, gap: 12 },
  foodlistCard: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  foodlistImg: { width: 100, height: 100 },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 16, fontWeight: '700' },
  foodlistSub: { fontSize: 13 },
  aiSparkle: { position: 'absolute', bottom: 100, right: 20, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(138,43,226,0.2)', alignItems: 'center', justifyContent: 'center' },
  signOutBtn: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 24, paddingVertical: 10 },
  signOutText: { fontSize: 14, fontWeight: '600' },
});
