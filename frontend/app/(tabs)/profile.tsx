import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, ActivityIndicator, Alert, TextInput, FlatList, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG, API_URL } from '../../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

const TABS = ['Posts', 'Reviews', 'Foodlist', 'Taste'];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('Posts');
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [socialStats, setSocialStats] = useState({ followers_count: 0, following_count: 0 });
  const [foodlist, setFoodlist] = useState<any[]>([]);
  const [foodlistLoading, setFoodlistLoading] = useState(false);
  const [streakData, setStreakData] = useState<any>(null);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchMyPosts();
      fetchSocialStats();
      fetchFoodlist();
      fetchStreak();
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
    try {
      const res = await apiFetch(`/api/social/stats/${user.user_id}`);
      if (res.ok) setSocialStats(await res.json());
    } catch {}
  };

  const fetchFoodlist = async () => {
    setFoodlistLoading(true);
    try {
      const res = await apiFetch('/api/foodlist');
      if (res.ok) { const d = await res.json(); setFoodlist(d.items || []); }
    } catch {} finally { setFoodlistLoading(false); }
  };

  const fetchStreak = async () => {
    try {
      const res = await apiFetch('/api/quests/streak');
      if (res.ok) setStreakData(await res.json());
    } catch {}
  };

  const saveProfile = async () => {
    setEditSaving(true);
    try {
      const res = await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: editName, bio: editBio }),
      });
      if (res.ok) {
        setEditMode(false);
      }
    } catch {} finally { setEditSaving(false); }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centeredContent}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centeredContent}>
          <View style={styles.iconCircle}>
            <Ionicons name="log-in" size={36} color={COLORS.white} />
          </View>
          <Text style={styles.centeredTitle}>Sign in to view your profile</Text>
          <Text style={styles.centeredSub}>Track your food discoveries, saved dishes, and personalised recommendations</Text>
          <TouchableOpacity testID="profile-signin-btn" style={styles.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const displayName = user.name || 'Foodie';
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header with hero image */}
        <View style={styles.heroWrap}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80' }}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.heroOverlay} />

          <View style={styles.profileCard}>
            {/* Avatar */}
            <View style={styles.avatarWrap}>
              {user.picture ? (
                <Image source={{ uri: user.picture }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitials}>{initials}</Text>
                </View>
              )}
            </View>

            <View style={{ flex: 1 }}>
              {editMode ? (
                <TextInput
                  testID="edit-name-input"
                  style={styles.editNameInput}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="Your name"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                />
              ) : (
                <Text style={styles.profileName}>{displayName}</Text>
              )}
              <Text style={styles.profileHandle}>{user.username || user.email}</Text>
              <View style={styles.statsRow}>
                <Text style={styles.statText}>
                  <Text style={styles.statNum}>{socialStats.followers_count}</Text> followers
                </Text>
                <Text style={styles.statDot}>·</Text>
                <Text style={styles.statText}>
                  <Text style={styles.statNum}>{socialStats.following_count}</Text> following
                </Text>
              </View>
              {editMode ? (
                <TextInput
                  testID="edit-bio-input"
                  style={styles.editBioInput}
                  value={editBio}
                  onChangeText={setEditBio}
                  placeholder="Your bio"
                  placeholderTextColor="rgba(255,255,255,0.5)"
                  multiline
                />
              ) : (
                <Text style={styles.profileBio}>{user.bio || 'Food enthusiast | Global foodie'}</Text>
              )}
            </View>

            {/* Edit / Logout */}
            <View style={styles.profileActions}>
              {editMode ? (
                <View style={{ gap: 6 }}>
                  <TouchableOpacity testID="save-profile-btn" style={styles.editBtn} onPress={saveProfile} disabled={editSaving}>
                    <Ionicons name="checkmark" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.editBtn} onPress={() => setEditMode(false)}>
                    <Ionicons name="close" size={16} color={COLORS.gray400} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 6 }}>
                  <TouchableOpacity testID="edit-profile-btn" style={styles.editBtn} onPress={() => { setEditName(displayName); setEditBio(user.bio || ''); setEditMode(true); }}>
                    <Ionicons name="create-outline" size={16} color={COLORS.white} />
                  </TouchableOpacity>
                  <TouchableOpacity testID="logout-btn" style={styles.editBtn} onPress={handleLogout}>
                    <Ionicons name="log-out-outline" size={16} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* Stats bar */}
          <View style={styles.glassStatsBar}>
            {[
              { label: 'Posts', val: myPosts.length, icon: 'grid-outline' },
              { label: 'Foodlist', val: foodlist.length, icon: 'bookmark-outline' },
              { label: 'Streak', val: streakData?.current || 0, icon: 'flame-outline' },
            ].map(s => (
              <TouchableOpacity key={s.label} style={styles.glassStat} onPress={() => setActiveTab(s.label === 'Streak' ? 'Taste' : s.label)}>
                <Ionicons name={s.icon as any} size={18} color={activeTab === s.label ? COLORS.accent : 'rgba(255,255,255,0.6)'} />
                <Text style={[styles.glassStatVal, activeTab === s.label && { color: COLORS.accent }]}>{s.val}</Text>
                <Text style={styles.glassStatLabel}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {TABS.map(tab => (
            <TouchableOpacity
              key={tab}
              testID={`tab-${tab.toLowerCase()}`}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {activeTab === 'Posts' && (
            postsLoading ? (
              <View style={styles.loadingWrap}><ActivityIndicator color={COLORS.primary} /></View>
            ) : myPosts.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="camera-outline" size={48} color={COLORS.gray300} />
                <Text style={styles.emptyTitle}>No posts yet</Text>
                <Text style={styles.emptySub}>Create your first FoodCard!</Text>
                <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(tabs)/create')}>
                  <Ionicons name="add-circle" size={18} color={COLORS.white} />
                  <Text style={styles.emptyBtnText}>Create FoodCard</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.postsGrid}>
                {myPosts.map((post, i) => (
                  <TouchableOpacity key={post.post_id || i} style={styles.postGridItem}>
                    <Image source={{ uri: post.image_url || FALLBACK_IMG }} style={styles.postGridImg} />
                    <View style={styles.postGridOverlay}>
                      <View style={styles.postGridStats}>
                        <Ionicons name="heart" size={12} color={COLORS.white} />
                        <Text style={styles.postGridStatText}>{post.likes_count || 0}</Text>
                      </View>
                    </View>
                    {post.caption && (
                      <Text style={styles.postGridCaption} numberOfLines={1}>{post.caption}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )
          )}

          {activeTab === 'Reviews' && (
            <View style={styles.emptyWrap}>
              <Ionicons name="star-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyTitle}>No reviews yet</Text>
              <Text style={styles.emptySub}>Visit a restaurant to leave a review and earn points!</Text>
            </View>
          )}

          {activeTab === 'Foodlist' && (
            foodlistLoading ? (
              <View style={styles.loadingWrap}><ActivityIndicator color={COLORS.primary} /></View>
            ) : foodlist.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="bookmark-outline" size={48} color={COLORS.gray300} />
                <Text style={styles.emptyTitle}>Your Foodlist is empty</Text>
                <Text style={styles.emptySub}>Save dishes from recommendations to build your food collection</Text>
                <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(tabs)/surprise')}>
                  <Ionicons name="sparkles" size={18} color={COLORS.white} />
                  <Text style={styles.emptyBtnText}>Explore</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.foodlistWrap}>
                {foodlist.map((item, i) => (
                  <View key={item.item_id || i} style={styles.foodlistCard}>
                    <Image source={{ uri: item.image || FALLBACK_IMG }} style={styles.foodlistImg} />
                    <View style={styles.foodlistBody}>
                      <Text style={styles.foodlistName} numberOfLines={1}>{item.name}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="location-outline" size={12} color={COLORS.primary} />
                        <Text style={styles.foodlistSub} numberOfLines={1}>{item.restaurant || ''}</Text>
                      </View>
                      {item.cuisine && (
                        <View style={styles.foodlistPill}>
                          <Text style={styles.foodlistPillText}>{item.cuisine}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )
          )}

          {activeTab === 'Taste' && (
            <View style={styles.tasteContent}>
              {/* Streak */}
              {streakData && (
                <View style={styles.streakCard}>
                  <View style={styles.streakRow}>
                    <View style={styles.streakItem}>
                      <Ionicons name="flame" size={24} color={COLORS.primary} />
                      <Text style={styles.streakVal}>{streakData.current || 0}</Text>
                      <Text style={styles.streakLabel}>Current</Text>
                    </View>
                    <View style={styles.streakDivider} />
                    <View style={styles.streakItem}>
                      <Ionicons name="trophy" size={24} color={COLORS.accent} />
                      <Text style={styles.streakVal}>{streakData.best || 0}</Text>
                      <Text style={styles.streakLabel}>Best</Text>
                    </View>
                    <View style={styles.streakDivider} />
                    <View style={styles.streakItem}>
                      <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
                      <Text style={styles.streakVal}>{streakData.verified_count || 0}</Text>
                      <Text style={styles.streakLabel}>Verified</Text>
                    </View>
                  </View>
                  {streakData.badges?.length > 0 && (
                    <View style={styles.badgesRow}>
                      {streakData.badges.map((badge: string, i: number) => (
                        <View key={i} style={styles.badge}>
                          <Text style={styles.badgeText}>{badge}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              )}
              <TouchableOpacity style={styles.tasteBtn} onPress={() => router.push('/(tabs)/surprise')}>
                <Ionicons name="sparkles" size={18} color={COLORS.white} />
                <Text style={styles.tasteBtnText}>Generate My Food Personality</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.gray50 },
  centeredContent: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  iconCircle: {
    width: 80, height: 80, borderRadius: 28, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg,
  },
  centeredTitle: { fontSize: 22, ...FONT.bold, color: COLORS.gray900, textAlign: 'center', marginBottom: SPACING.sm },
  centeredSub: { fontSize: 14, color: COLORS.gray500, textAlign: 'center', marginBottom: SPACING.lg, lineHeight: 20 },
  primaryBtn: {
    height: 52, borderRadius: RADIUS.xl, backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl, alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, ...FONT.bold, color: COLORS.white },

  // Hero
  heroWrap: { height: 340, justifyContent: 'flex-end' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  profileCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md,
    marginHorizontal: SPACING.md, marginBottom: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: RADIUS.xl,
    padding: SPACING.md,
  },
  avatarWrap: { },
  avatar: { width: 72, height: 72, borderRadius: RADIUS.xl, borderWidth: 3, borderColor: COLORS.primary },
  avatarFallback: {
    width: 72, height: 72, borderRadius: RADIUS.xl,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarInitials: { fontSize: 24, ...FONT.bold, color: COLORS.white },
  profileName: { fontSize: 22, ...FONT.bold, color: COLORS.white },
  profileHandle: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statText: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statNum: { ...FONT.bold, color: 'rgba(255,255,255,0.9)' },
  statDot: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  profileBio: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  profileActions: { },
  editBtn: {
    width: 32, height: 32, borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  editNameInput: {
    fontSize: 20, ...FONT.bold, color: COLORS.white,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.4)',
    paddingVertical: 2,
  },
  editBioInput: {
    fontSize: 12, color: COLORS.white, marginTop: 4,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 2,
  },

  // Glass stats bar
  glassStatsBar: {
    flexDirection: 'row', justifyContent: 'space-around',
    marginHorizontal: SPACING.md, marginBottom: -20,
    backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: RADIUS.xl,
    padding: SPACING.md,
  },
  glassStat: { alignItems: 'center', gap: 2 },
  glassStatVal: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  glassStatLabel: { fontSize: 10, color: 'rgba(255,255,255,0.6)' },

  // Tabs
  tabRow: {
    flexDirection: 'row', marginTop: 28,
    borderBottomWidth: 1, borderBottomColor: COLORS.gray200,
    paddingHorizontal: SPACING.md,
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 14, ...FONT.medium, color: COLORS.gray400 },
  tabTextActive: { color: COLORS.primary, ...FONT.bold },

  tabContent: { minHeight: 300, paddingBottom: SPACING.xxl },
  loadingWrap: { paddingVertical: SPACING.xxl, alignItems: 'center' },

  // Empty
  emptyWrap: { alignItems: 'center', paddingVertical: SPACING.xxl * 2, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontSize: 18, ...FONT.bold, color: COLORS.gray700, marginTop: SPACING.md },
  emptySub: { fontSize: 14, color: COLORS.gray500, textAlign: 'center', marginTop: 4, marginBottom: SPACING.md },
  emptyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.lg, paddingVertical: 12,
  },
  emptyBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },

  // Posts grid
  postsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', padding: SPACING.sm,
  },
  postGridItem: {
    width: (SCREEN_W - SPACING.sm * 4) / 3,
    margin: SPACING.sm / 2,
    borderRadius: RADIUS.lg, overflow: 'hidden',
    backgroundColor: COLORS.gray200,
  },
  postGridImg: { width: '100%', aspectRatio: 1 },
  postGridOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0)', justifyContent: 'center', alignItems: 'center',
  },
  postGridStats: { flexDirection: 'row', alignItems: 'center', gap: 4, display: 'none' },
  postGridStatText: { fontSize: 12, ...FONT.bold, color: COLORS.white },
  postGridCaption: { fontSize: 10, color: COLORS.gray600, padding: 6 },

  // Foodlist
  foodlistWrap: { padding: SPACING.md, gap: SPACING.md },
  foodlistCard: {
    flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.xl,
    overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  foodlistImg: { width: 100, height: 100, backgroundColor: COLORS.gray200 },
  foodlistBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  foodlistName: { fontSize: 15, ...FONT.bold, color: COLORS.gray900 },
  foodlistSub: { fontSize: 12, color: COLORS.gray600 },
  foodlistPill: {
    alignSelf: 'flex-start', backgroundColor: '#FFF7ED',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full, marginTop: 4,
  },
  foodlistPillText: { fontSize: 11, color: '#EA580C', ...FONT.medium },

  // Taste
  tasteContent: { padding: SPACING.md, gap: SPACING.md },
  streakCard: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  streakRow: { flexDirection: 'row', justifyContent: 'space-around' },
  streakItem: { alignItems: 'center', gap: 4 },
  streakVal: { fontSize: 24, ...FONT.bold, color: COLORS.gray900 },
  streakLabel: { fontSize: 11, color: COLORS.gray500 },
  streakDivider: { width: 1, backgroundColor: COLORS.gray200, marginVertical: 4 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: SPACING.md },
  badge: {
    backgroundColor: COLORS.background, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: RADIUS.full, borderWidth: 1, borderColor: 'rgba(255,107,53,0.2)',
  },
  badgeText: { fontSize: 12, ...FONT.medium, color: COLORS.primary },
  tasteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, paddingVertical: 14,
  },
  tasteBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },
});
