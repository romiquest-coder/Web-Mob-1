import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Star, Bookmark, Flame, Edit3, Sparkles, Camera, Grid3X3, Users, Sun, Moon, Globe, Lock, Trophy } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Ellipse } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { apiFetch } from '../../src/utils/api';
import { FALLBACK_IMG } from '../../src/constants/theme';
import CollectionSets from '../../src/components/CollectionSets';

const { width: SCREEN_W } = Dimensions.get('window');
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const GOLD = '#D4A84B';

function FoodQuestLogo() {
  return (
    <Image source={require('../../assets/images/logo.png')} style={{ width: 40, height: 40 }} />
  );
}

const PROFILE_TABS = [
  { key: 'Posts', label: 'Posts' },
  { key: 'Foodlist', label: 'Foodlist' },
  { key: 'Sets', label: 'Sets' },
  { key: 'Following', label: 'Following' },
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
  const [foodlistPublic, setFoodlistPublic] = useState(true);
  const [privacyLoading, setPrivacyLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchMyPosts(); fetchSocialStats(); fetchFoodlist(); fetchStreak(); fetchFollowing(); fetchPrivacy();
    }
  }, [user]);

  const fetchMyPosts = async () => { setPostsLoading(true); try { const res = await apiFetch('/api/posts/mine'); if (res.ok) setMyPosts((await res.json()).posts || []); } catch {} finally { setPostsLoading(false); } };
  const fetchSocialStats = async () => { if (!user?.user_id) return; try { const res = await apiFetch(`/api/social/stats/${user.user_id}`); if (res.ok) setSocialStats(await res.json()); } catch {} };
  const fetchFoodlist = async () => { try { const res = await apiFetch('/api/foodlist'); if (res.ok) setFoodlist((await res.json()).items || []); } catch {} };
  const fetchStreak = async () => { try { const res = await apiFetch('/api/quests/streak'); if (res.ok) setStreakData(await res.json()); } catch {} };
  const fetchFollowing = async () => { try { const res = await apiFetch('/api/social/following'); if (res.ok) setFollowingList((await res.json()).following || []); } catch {} };
  const fetchPrivacy = async () => { try { const res = await apiFetch('/api/foodlist/privacy'); if (res.ok) { const data = await res.json(); setFoodlistPublic(data.foodlist_public); } } catch {} };

  const togglePrivacy = async () => {
    setPrivacyLoading(true);
    try {
      const res = await apiFetch('/api/foodlist/privacy', { method: 'PUT', body: JSON.stringify({ is_public: !foodlistPublic }) });
      if (res.ok) setFoodlistPublic(!foodlistPublic);
    } catch {} finally { setPrivacyLoading(false); }
  };

  const handleLogout = () => { Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: logout }]); };

  if (authLoading) return <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}><View style={s.centered}><ActivityIndicator size="large" color={PRIMARY} /></View></SafeAreaView>;

  if (!user) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
        <View style={s.centered}>
          <View style={s.signInAvatar}><Camera size={40} color="#FFF" /></View>
          <Text style={[s.centeredTitle, { color: colors.text }]}>Sign in to view your profile</Text>
          <Text style={[s.centeredSub, { color: colors.textMuted }]}>Track your food discoveries, saved dishes, and personalized recommendations</Text>
          <TouchableOpacity style={s.primaryBtn} onPress={() => router.push('/auth')}>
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
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* TOP NAV */}
        <View style={[s.navBar, { backgroundColor: colors.background }]}>
          <View style={s.navLogoRow}>
            <FoodQuestLogo />
            <Text style={s.navLogoText}><Text style={{ color: PRIMARY }}>Food</Text><Text style={{ color: ACCENT }}>Quest</Text></Text>
          </View>
          <TouchableOpacity style={s.themeBtn} onPress={toggleTheme}>
            {isDark ? <Sun size={22} color={ACCENT} strokeWidth={2} /> : <Moon size={22} color="#18181B" strokeWidth={2} />}
          </TouchableOpacity>
        </View>

        {/* PROFILE SECTION */}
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
          <TouchableOpacity style={s.editBtn}><Edit3 size={14} color="#FFFFFF" /><Text style={s.editBtnText}>Edit</Text></TouchableOpacity>
        </View>

        {/* STATS BAR */}
        <View style={[s.statsBar, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}>
          <View style={s.statItem}><Grid3X3 size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{myPosts.length}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Posts</Text></View>
          <View style={[s.statDivider, { backgroundColor: colors.border }]} />
          <View style={s.statItem}><Bookmark size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{foodlist.length}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Foodlist</Text></View>
          <View style={[s.statDivider, { backgroundColor: colors.border }]} />
          <View style={s.statItem}><Flame size={18} color={PRIMARY} strokeWidth={2.5} /><Text style={s.statItemCount}>{streak}</Text><Text style={[s.statItemLabel, { color: colors.textMuted }]}>Streak</Text></View>
        </View>

        {/* TAB BAR */}
        <View style={[s.tabBar, { borderBottomColor: colors.border }]}>
          {PROFILE_TABS.map(tab => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity key={tab.key} style={[s.tab, isActive && s.tabActive]} onPress={() => setActiveTab(tab.key)}>
                <Text style={[s.tabText, { color: colors.textMuted }, isActive && s.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* TAB CONTENT */}
        <View style={s.tabContent}>
          {activeTab === 'Posts' && (postsLoading ? <View style={s.loadingWrap}><ActivityIndicator color={PRIMARY} /></View> : myPosts.length === 0 ? (
            <View style={s.emptyWrap}><Grid3X3 size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>Your food journey starts here!</Text><TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/create')}><Camera size={16} color="#FFF" /><Text style={s.emptyBtnText}>Create FoodCard</Text></TouchableOpacity></View>
          ) : <View style={s.postsGrid}>{myPosts.map((post, i) => <TouchableOpacity key={post.post_id || i} style={s.postGridItem} onPress={() => router.push({ pathname: '/post-detail', params: { postId: post.post_id } })}><Image source={{ uri: post.image_url || FALLBACK_IMG }} style={s.postGridImg} /></TouchableOpacity>)}</View>)}

          {activeTab === 'Foodlist' && (
            <View>
              {/* Privacy toggle */}
              <View style={[s.privacyRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F9FAFB' }]}>
                <View style={s.privacyInfo}>
                  {foodlistPublic ? <Globe size={18} color="#22C55E" /> : <Lock size={18} color={colors.textMuted} />}
                  <Text style={[s.privacyLabel, { color: colors.text }]}>{foodlistPublic ? 'Public' : 'Private'}</Text>
                  <Text style={[s.privacyHint, { color: colors.textMuted }]}>· {foodlistPublic ? 'Others can see your list' : 'Only you can see'}</Text>
                </View>
                <TouchableOpacity style={[s.privacyToggle, { backgroundColor: foodlistPublic ? '#22C55E' : colors.border }]} onPress={togglePrivacy} disabled={privacyLoading}>
                  <View style={[s.privacyDot, { transform: [{ translateX: foodlistPublic ? 18 : 2 }] }]} />
                </TouchableOpacity>
              </View>
              {foodlist.length === 0 ? (
                <View style={s.emptyWrap}><Bookmark size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>Your Foodlist is empty</Text><TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}><Sparkles size={16} color="#FFF" /><Text style={s.emptyBtnText}>Explore</Text></TouchableOpacity></View>
              ) : (
                <View style={s.foodlistWrap}>{foodlist.map((item, i) => <View key={item.item_id || i} style={[s.foodlistCard, { backgroundColor: colors.card }]}><Image source={{ uri: item.image || FALLBACK_IMG }} style={s.foodlistImg} /><View style={s.foodlistBody}><Text style={[s.foodlistName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>{item.restaurant && <Text style={[s.foodlistSub, { color: colors.textMuted }]} numberOfLines={1}>{item.restaurant}</Text>}</View></View>)}</View>
              )}
            </View>
          )}

          {activeTab === 'Sets' && <CollectionSets />}

          {activeTab === 'Following' && (followingList.length === 0 ? <View style={s.emptyWrap}><Users size={40} color={colors.textMuted} /><Text style={[s.emptyText, { color: colors.textSecondary }]}>You're not following anyone yet</Text></View> : <View style={s.followingList}>{followingList.map((item, i) => <TouchableOpacity key={item.user_id || i} style={[s.followingCard, { backgroundColor: colors.card }]} onPress={() => router.push({ pathname: '/public-profile', params: { userId: item.user_id } })}><View style={s.followingAvatar}><Text style={s.followingAvatarText}>{(item.name || 'U')[0]}</Text></View><View style={s.followingInfo}><Text style={[s.followingName, { color: colors.text }]}>{item.name || 'User'}</Text><Text style={[s.followingHandle, { color: colors.textMuted }]}>@{item.username || 'user'}</Text></View></TouchableOpacity>)}</View>)}
        </View>
      </ScrollView>

      {/* SIGN OUT */}
      <View style={{ position: 'absolute', bottom: 80, left: 0, right: 0, alignItems: 'center' }}>
        <TouchableOpacity style={[s.signOutBtn, { borderColor: colors.border }]} onPress={handleLogout}>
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
  profileSection: { paddingHorizontal: 20, paddingVertical: 16, flexDirection: 'row', alignItems: 'flex-start' },
  avatarWrap: { marginRight: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: PRIMARY },
  avatarFallback: { width: 80, height: 80, borderRadius: 40, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: PRIMARY },
  avatarInitial: { fontSize: 34, fontWeight: '800', color: '#FFFFFF' },
  userInfo: { flex: 1, paddingTop: 4 },
  userName: { fontSize: 22, fontWeight: '800' },
  userHandle: { fontSize: 14, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statText: { fontSize: 13 },
  statBold: { fontWeight: '700' },
  statDot: { fontSize: 10 },
  userBio: { fontSize: 13, marginTop: 6, lineHeight: 19 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.3)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, marginTop: 4 },
  editBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  statsBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 16, borderRadius: 16, paddingVertical: 16, marginTop: 4 },
  statItem: { alignItems: 'center', gap: 4 },
  statItemCount: { fontSize: 22, fontWeight: '800', color: PRIMARY },
  statItemLabel: { fontSize: 13, fontWeight: '500' },
  statDivider: { width: 1, height: 40 },
  tabBar: { flexDirection: 'row', marginTop: 16, marginHorizontal: 16, borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: PRIMARY },
  tabText: { fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: PRIMARY, fontWeight: '700' },
  tabContent: { minHeight: 300 },
  loadingWrap: { paddingVertical: 60, alignItems: 'center' },
  emptyWrap: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyText: { fontSize: 16, textAlign: 'center', lineHeight: 24 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: PRIMARY, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 12, marginTop: 8 },
  emptyBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  // Privacy toggle
  privacyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  privacyInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  privacyLabel: { fontSize: 14, fontWeight: '700' },
  privacyHint: { fontSize: 13 },
  privacyToggle: { width: 44, height: 26, borderRadius: 13, justifyContent: 'center' },
  privacyDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF' },
  // Posts grid
  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 2 },
  postGridItem: { width: (SCREEN_W - 8) / 3, aspectRatio: 1, margin: 1, borderRadius: 4, overflow: 'hidden' },
  postGridImg: { width: '100%', height: '100%' },
  // Following
  followingList: { padding: 16, gap: 12 },
  followingCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12 },
  followingAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
  followingAvatarText: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  followingInfo: { flex: 1 },
  followingName: { fontSize: 16, fontWeight: '600' },
  followingHandle: { fontSize: 13 },
  // Foodlist
  foodlistWrap: { padding: 16, gap: 12 },
  foodlistCard: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  foodlistImg: { width: 80, height: 80 },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 15, fontWeight: '700' },
  foodlistSub: { fontSize: 13 },
  // Sign out
  signOutBtn: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 24, paddingVertical: 10 },
  signOutText: { fontSize: 14, fontWeight: '600' },
});
