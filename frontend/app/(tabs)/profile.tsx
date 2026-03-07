import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, FlatList, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Camera, Star, Bookmark, ChefHat, Edit3, Sparkles,
  Heart, Grid3X3, Users, MessageCircle, LogOut, Crown,
} from 'lucide-react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const TEAL = '#00CED1';
const DARK_BG = '#1C1C1C';
const GLASS_BG = 'rgba(28,28,28,0.85)';

const PROFILE_TABS = [
  { key: 'Posts', icon: Grid3X3, countKey: 'posts' },
  { key: 'Reviews', icon: Star, countKey: 'reviews' },
  { key: 'Foodlist', icon: Bookmark, countKey: 'foodlist' },
  { key: 'Recipes', icon: ChefHat, countKey: 'recipes' },
  { key: 'FoodCard', icon: Camera, countKey: 'foodcard' },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, logout, token } = useAuth();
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
  const fetchFollowers = async () => {
    try { const res = await apiFetch('/api/social/followers'); if (res.ok) { const d = await res.json(); setFollowersList(d.followers || []); } } catch {}
  };
  const fetchDiscoverUsers = async () => {
    try { const res = await apiFetch('/api/social/discover'); if (res.ok) { const d = await res.json(); setDiscoverUsers(d.users || []); } } catch {}
  };

  const handleFollow = async (targetId: string) => {
    try { const res = await apiFetch(`/api/social/follow/${targetId}`, { method: 'POST' }); if (res.ok) { fetchFollowing(); fetchSocialStats(); fetchDiscoverUsers(); } } catch {}
  };
  const handleUnfollow = async (targetId: string) => {
    try { const res = await apiFetch(`/api/social/unfollow/${targetId}`, { method: 'DELETE' }); if (res.ok) { fetchFollowing(); fetchSocialStats(); } } catch {}
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (authLoading) {
    return <SafeAreaView style={s.safe}><View style={s.centered}><ActivityIndicator size="large" color={TEAL} /></View></SafeAreaView>;
  }

  if (!user) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.centered}>
          <View style={[s.signInAvatar]}><Ionicons name="person" size={40} color="#FFF" /></View>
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
  const tabCounts: Record<string, number> = {
    posts: myPosts.length,
    reviews: 0,
    foodlist: foodlist.length,
    recipes: 0,
    foodcard: 0,
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>

        {/* ── TOP NAV BAR ── */}
        <View style={s.navBar}>
          <View style={s.navLogoRow}>
            <View style={s.navLogoIcon}>
              <Ionicons name="restaurant" size={20} color={TEAL} />
            </View>
            <Text style={s.navLogoText}>FoodQuest</Text>
          </View>
          <View style={s.navRight}>
            <TouchableOpacity style={s.navIconBtn} onPress={() => router.push('/dm')}>
              <MessageCircle size={20} color="#BDBDBD" />
            </TouchableOpacity>
            <TouchableOpacity style={s.navIconBtn} onPress={handleLogout}>
              <LogOut size={20} color="#BDBDBD" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── HERO IMAGE ── */}
        <View style={s.heroWrap}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80' }}
            style={s.heroImage}
          />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={s.heroGradient} />
        </View>

        {/* ── PROFILE GLASS CARD ── */}
        <View style={s.glassCardWrap}>
          <View style={s.glassCard}>
            {/* Avatar */}
            {user.picture ? (
              <Image source={{ uri: user.picture }} style={s.avatar} />
            ) : (
              <View style={s.avatarFallback}>
                <Text style={s.avatarInitial}>{initial}</Text>
              </View>
            )}

            {/* Info */}
            <View style={s.profileInfo}>
              <Text style={s.profileName}>{displayName}</Text>
              <Text style={s.profileHandle}>@{user.username || user.email?.split('@')[0]}</Text>
              <View style={s.statsRow}>
                <Text style={s.statText}><Text style={s.statBold}>{socialStats.followers_count}</Text> followers</Text>
                <Text style={s.statDot}>·</Text>
                <Text style={s.statText}><Text style={s.statBold}>{socialStats.following_count}</Text> following</Text>
              </View>
              <Text style={s.profileBio}>{user.bio || 'Food enthusiast | Sydney foodie'}</Text>
            </View>

            {/* Edit Button */}
            <TouchableOpacity style={s.editBtn}>
              <Edit3 size={14} color="#FFFFFF" />
              <Text style={s.editBtnText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── TAB BAR (5 tabs with icons) ── */}
        <View style={s.tabBar}>
          {PROFILE_TABS.map(tab => {
            const isActive = activeTab === tab.key;
            const IconComp = tab.icon;
            const count = tabCounts[tab.countKey] || 0;
            return (
              <TouchableOpacity
                key={tab.key}
                testID={`tab-${tab.key.toLowerCase()}`}
                style={[s.tab, isActive && s.tabActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <IconComp size={18} color={isActive ? TEAL : '#BDBDBD'} />
                <Text style={[s.tabCount, isActive && s.tabCountActive]}>
                  {count > 0 ? `${count} ` : ''}{tab.key}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── TAB CONTENT ── */}
        <View style={s.tabContent}>

          {/* Posts Tab */}
          {activeTab === 'Posts' && (
            postsLoading ? <View style={s.loadingWrap}><ActivityIndicator color={TEAL} /></View> :
            myPosts.length === 0 ? (
              <View style={s.emptyWrap}>
                <Text style={s.emptyText}>Your food journey starts here!{'\n'}Share moments on the Foodie Feed.</Text>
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

          {/* Reviews Tab */}
          {activeTab === 'Reviews' && (
            <View style={s.emptyWrap}>
              <Star size={40} color="#52525B" />
              <Text style={s.emptyText}>No reviews yet</Text>
            </View>
          )}

          {/* Foodlist Tab */}
          {activeTab === 'Foodlist' && (
            foodlist.length === 0 ? (
              <View style={s.emptyWrap}>
                <Bookmark size={40} color="#52525B" />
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
                      {item.restaurant && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="location-outline" size={12} color={TEAL} />
                          <Text style={s.foodlistSub} numberOfLines={1}>{item.restaurant}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )
          )}

          {/* Recipes Tab */}
          {activeTab === 'Recipes' && (
            <View style={s.emptyWrap}>
              <ChefHat size={40} color="#52525B" />
              <Text style={s.emptyText}>No recipes saved yet</Text>
            </View>
          )}

          {/* FoodCard Tab */}
          {activeTab === 'FoodCard' && (
            <View style={s.emptyWrap}>
              <Camera size={40} color="#52525B" />
              <Text style={s.emptyText}>Create your first FoodCard!</Text>
              <TouchableOpacity style={s.emptyBtn} onPress={() => router.push('/(tabs)/create')}>
                <Camera size={16} color="#FFF" />
                <Text style={s.emptyBtnText}>Create FoodCard</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── AI SPARKLE BUTTON (bottom right) ── */}
      <TouchableOpacity style={s.aiSparkle} onPress={() => router.push('/(tabs)/surprise')}>
        <Sparkles size={22} color="#8A2BE2" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DARK_BG },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  signInAvatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: TEAL, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  centeredTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 8 },
  centeredSub: { fontSize: 14, color: '#BDBDBD', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  primaryBtn: { height: 52, borderRadius: 26, backgroundColor: TEAL, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Nav bar
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARK_BG,
  },
  navLogoRow: { flexDirection: 'row', alignItems: 'center' },
  navLogoIcon: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: 'rgba(0,206,209,0.15)',
    alignItems: 'center', justifyContent: 'center', marginRight: 8,
  },
  navLogoText: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  navRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  navIconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  // Hero
  heroWrap: { height: 200, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%' },

  // Glass card
  glassCardWrap: { marginTop: -40, paddingHorizontal: 16, zIndex: 10 },
  glassCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: GLASS_BG, borderRadius: 20, padding: 16, gap: 14,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 3, borderColor: TEAL },
  avatarFallback: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: TEAL, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.2)',
  },
  avatarInitial: { fontSize: 32, fontWeight: '700', color: '#FFFFFF' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  profileHandle: { fontSize: 13, color: '#BDBDBD', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statText: { fontSize: 12, color: '#BDBDBD' },
  statBold: { fontWeight: '700', color: '#FFFFFF' },
  statDot: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  profileBio: { fontSize: 13, color: '#FFFFFF', marginTop: 4 },
  editBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  editBtnText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },

  // Tab bar
  tabBar: {
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: GLASS_BG, marginTop: 8,
    paddingTop: 10, paddingBottom: 8,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tab: { alignItems: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 4 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: TEAL, paddingBottom: 2 },
  tabCount: { fontSize: 11, fontWeight: '500', color: '#BDBDBD', textAlign: 'center' },
  tabCountActive: { color: TEAL, fontWeight: '700' },

  // Tab content
  tabContent: { minHeight: 300, backgroundColor: DARK_BG },
  loadingWrap: { paddingVertical: 60, alignItems: 'center' },

  // Empty state
  emptyWrap: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyText: { fontSize: 15, color: '#BDBDBD', textAlign: 'center', lineHeight: 22 },
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: TEAL, borderRadius: 24,
    paddingHorizontal: 20, paddingVertical: 12, marginTop: 8,
  },
  emptyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // Posts grid
  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 4 },
  postGridItem: {
    width: (SCREEN_W - 16) / 3, aspectRatio: 1, margin: 2,
    borderRadius: 8, overflow: 'hidden', backgroundColor: '#27272A',
  },
  postGridImg: { width: '100%', height: '100%' },

  // Foodlist
  foodlistWrap: { padding: 16, gap: 12 },
  foodlistCard: { flexDirection: 'row', backgroundColor: '#27272A', borderRadius: 16, overflow: 'hidden' },
  foodlistImg: { width: 100, height: 100, backgroundColor: '#3F3F46' },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  foodlistSub: { fontSize: 12, color: '#A1A1AA' },

  // AI sparkle
  aiSparkle: {
    position: 'absolute', bottom: 24, right: 20,
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: 'rgba(138,43,226,0.2)', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#8A2BE2', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
  },
});
