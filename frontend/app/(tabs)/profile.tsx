import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Grid3X3, Star, Bookmark, Repeat2, ChefHat, Fingerprint, Camera, Edit3, Sun, Moon, Globe, Lock, Users, MessageCircle, Compass, Sparkles } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { apiFetch } from '../../src/utils/api';
import { C, themeColors, FALLBACK_IMG } from '../../src/constants/theme';
import CollectionSets from '../../src/components/CollectionSets';

const { width: W } = Dimensions.get('window');

const TABS = [
  { key: 'foodcards', label: 'FoodCards', Icon: Grid3X3 },
  { key: 'reviews', label: 'Reviews', Icon: Star },
  { key: 'foodlist', label: 'Foodlist', Icon: Bookmark },
  { key: 'reposts', label: 'Reposts', Icon: Repeat2 },
  { key: 'sets', label: 'Sets', Icon: Bookmark },
  { key: 'tasteDna', label: 'Taste DNA', Icon: Fingerprint },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const tc = themeColors(isDark);
  const [activeTab, setActiveTab] = useState('foodcards');
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [foodlist, setFoodlist] = useState<any[]>([]);
  const [socialStats, setSocialStats] = useState({ followers_count: 0, following_count: 0 });
  const [foodlistPublic, setFoodlistPublic] = useState(true);
  const [postsLoading, setPostsLoading] = useState(false);

  useEffect(() => {
    if (user) { fetchPosts(); fetchFoodlist(); fetchStats(); fetchPrivacy(); }
  }, [user]);

  const fetchPosts = async () => { setPostsLoading(true); try { const r = await apiFetch('/api/posts/mine'); if (r.ok) setMyPosts((await r.json()).posts || []); } catch {} finally { setPostsLoading(false); } };
  const fetchFoodlist = async () => { try { const r = await apiFetch('/api/foodlist'); if (r.ok) setFoodlist((await r.json()).items || []); } catch {} };
  const fetchStats = async () => { if (!user?.user_id) return; try { const r = await apiFetch(`/api/social/stats/${user.user_id}`); if (r.ok) setSocialStats(await r.json()); } catch {} };
  const fetchPrivacy = async () => { /* privacy endpoint not available yet */ };

  const togglePrivacy = async () => {
    try { const r = await apiFetch('/api/foodlist/privacy', { method: 'PUT', body: JSON.stringify({ is_public: !foodlistPublic }) }); if (r.ok) setFoodlistPublic(!foodlistPublic); } catch {}
  };

  const handleLogout = () => Alert.alert('Sign Out', 'Are you sure?', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign Out', style: 'destructive', onPress: logout }]);

  if (authLoading) return <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]}><View style={s.center}><ActivityIndicator size="large" color={C.primary} /></View></SafeAreaView>;

  if (!user) return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]}>
      <View style={s.center}>
        <LinearGradient colors={C.gradient} style={s.emptyIcon}><Bookmark size={32} color="#FFF" /></LinearGradient>
        <Text style={[s.emptyTitle, { color: tc.text }]}>Sign in to view your profile</Text>
        <Text style={[s.emptySub, { color: tc.textMuted }]}>Track your food discoveries, saved dishes, and personalized recommendations</Text>
        <TouchableOpacity onPress={() => router.push('/auth')}>
          <LinearGradient colors={C.gradient} style={s.emptyBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={s.emptyBtnText}>Sign In</Text></LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  const name = user.name || 'Foodie';
  const initial = name[0].toUpperCase();
  const handle = user.username || user.email?.split('@')[0] || 'user';

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Hero header */}
        <View style={s.heroWrap}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80' }} style={s.heroImg} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={s.heroGrad} />
          <View style={s.heroContent}>
            <View style={s.avatarRow}>
              <LinearGradient colors={C.gradient} style={s.avatar}>
                {user.picture ? <Image source={{ uri: user.picture }} style={s.avatarImg} /> : <Text style={s.avatarText}>{initial}</Text>}
              </LinearGradient>
              <View style={s.heroInfo}>
                <Text style={s.heroName}>{name}</Text>
                <Text style={s.heroHandle}>@{handle}</Text>
                <Text style={s.heroStats}>{socialStats.followers_count} followers · {socialStats.following_count} following</Text>
              </View>
              <TouchableOpacity style={s.editBtn}><Edit3 size={14} color="#FFF" /><Text style={s.editBtnText}>Edit</Text></TouchableOpacity>
            </View>
            <Text style={s.heroBio}>{user.bio || 'Food enthusiast | Global foodie'}</Text>
          </View>
          <TouchableOpacity style={s.themeBtn} onPress={toggleTheme}>
            {isDark ? <Sun size={20} color={C.secondary} /> : <Moon size={20} color="#FFF" />}
          </TouchableOpacity>
        </View>

        {/* Quick Links */}
        <View style={[s.quickLinks, { backgroundColor: tc.surface }]}>
          <TouchableOpacity style={s.qlItem} onPress={() => router.push('/messages')}>
            <View style={[s.qlIcon, { backgroundColor: isDark ? 'rgba(59,130,246,0.15)' : '#EFF6FF' }]}><MessageCircle size={18} color="#3B82F6" /></View>
            <Text style={[s.qlLabel, { color: tc.text }]}>Messages</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.qlItem} onPress={() => router.push('/communities')}>
            <View style={[s.qlIcon, { backgroundColor: isDark ? 'rgba(16,185,129,0.15)' : '#ECFDF5' }]}><Users size={18} color="#10B981" /></View>
            <Text style={[s.qlLabel, { color: tc.text }]}>Communities</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.qlItem} onPress={() => router.push('/discover')}>
            <View style={[s.qlIcon, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : '#FFF7ED' }]}><Compass size={18} color={C.primary} /></View>
            <Text style={[s.qlLabel, { color: tc.text }]}>Discover</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.qlItem} onPress={() => router.push('/ai-chat')}>
            <View style={[s.qlIcon, { backgroundColor: isDark ? 'rgba(139,92,246,0.15)' : '#F5F3FF' }]}><Sparkles size={18} color="#8B5CF6" /></View>
            <Text style={[s.qlLabel, { color: tc.text }]}>AI Chat</Text>
          </TouchableOpacity>
        </View>

        {/* Stats tabs (glass morphism) */}
        <View style={[s.statsBar, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.85)' }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 8 }}>
            {TABS.map(tab => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity key={tab.key} style={[s.statsTab, isActive && s.statsTabActive]} onPress={() => setActiveTab(tab.key)}>
                  <tab.Icon size={16} color={isActive ? C.primary : tc.textMuted} strokeWidth={isActive ? 2.5 : 1.8} />
                  <Text style={[s.statsTabLabel, { color: isActive ? C.primary : tc.textMuted }]}>{tab.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Tab content */}
        <View style={s.tabContent}>
          {activeTab === 'foodcards' && (postsLoading ? <ActivityIndicator color={C.primary} style={{ padding: 40 }} /> : myPosts.length === 0 ? (
            <View style={s.emptyTab}>
              <LinearGradient colors={C.gradient} style={s.emptyTabIcon}><Camera size={28} color="#FFF" /></LinearGradient>
              <Text style={[s.emptyTabTitle, { color: tc.text }]}>No FoodCards yet</Text>
              <Text style={[s.emptyTabSub, { color: tc.textMuted }]}>Create your first FoodCard to share your food discovery!</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/create')}>
                <LinearGradient colors={C.gradient} style={s.emptyBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={s.emptyBtnText}>Create FoodCard</Text></LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.grid}>{myPosts.map((p, i) => <TouchableOpacity key={p.post_id || i} style={s.gridItem}><Image source={{ uri: p.image_url || FALLBACK_IMG }} style={s.gridImg} /></TouchableOpacity>)}</View>
          ))}

          {activeTab === 'foodlist' && (
            <View>
              <View style={[s.privacyRow, { backgroundColor: tc.surface }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {foodlistPublic ? <Globe size={18} color={C.success} /> : <Lock size={18} color={tc.textMuted} />}
                  <Text style={[{ fontSize: 14, fontWeight: '700' }, { color: tc.text }]}>{foodlistPublic ? 'Public' : 'Private'}</Text>
                </View>
                <TouchableOpacity style={[s.toggle, { backgroundColor: foodlistPublic ? C.success : tc.border }]} onPress={togglePrivacy}>
                  <View style={[s.toggleDot, { transform: [{ translateX: foodlistPublic ? 18 : 2 }] }]} />
                </TouchableOpacity>
              </View>
              {foodlist.length === 0 ? <View style={s.emptyTab}><Bookmark size={40} color={tc.textMuted} /><Text style={[s.emptyTabTitle, { color: tc.text }]}>Foodlist empty</Text></View> : (
                <View style={{ padding: 16, gap: 12 }}>{foodlist.map((item, i) => <View key={item.item_id || i} style={[s.flCard, { backgroundColor: tc.card }]}><Image source={{ uri: item.image || FALLBACK_IMG }} style={s.flImg} /><View style={s.flBody}><Text style={[s.flName, { color: tc.text }]} numberOfLines={1}>{item.name}</Text>{item.restaurant && <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{item.restaurant}</Text>}</View></View>)}</View>
              )}
            </View>
          )}

          {activeTab === 'sets' && <CollectionSets />}

          {activeTab === 'tasteDna' && (
            <View style={s.emptyTab}>
              <LinearGradient colors={C.gradient} style={s.emptyTabIcon}><Fingerprint size={28} color="#FFF" /></LinearGradient>
              <Text style={[s.emptyTabTitle, { color: tc.text }]}>Your Taste DNA</Text>
              <Text style={[s.emptyTabSub, { color: tc.textMuted }]}>Discover your unique food personality profile</Text>
              <TouchableOpacity onPress={() => router.push('/taste-dna')}>
                <LinearGradient colors={C.gradient} style={s.emptyBtn} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}><Text style={s.emptyBtnText}>View Taste DNA</Text></LinearGradient>
              </TouchableOpacity>
            </View>
          )}

          {(activeTab === 'reviews' || activeTab === 'reposts') && (
            <View style={s.emptyTab}>
              <Text style={[s.emptyTabTitle, { color: tc.text }]}>No {activeTab} yet</Text>
              <Text style={[s.emptyTabSub, { color: tc.textMuted }]}>Your {activeTab} will appear here</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={s.signOutWrap}>
        <TouchableOpacity style={[s.signOutBtn, { borderColor: tc.border }]} onPress={handleLogout}><Text style={{ color: tc.textMuted, fontSize: 14, fontWeight: '600' }}>Sign Out</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  emptyBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  emptyBtnText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  heroWrap: { height: 240, position: 'relative' },
  heroImg: { width: '100%', height: '100%', position: 'absolute' },
  heroGrad: { ...StyleSheet.absoluteFillObject },
  heroContent: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 66, height: 66, borderRadius: 33 },
  avatarText: { fontSize: 30, fontWeight: '800', color: '#FFF' },
  heroInfo: { flex: 1 },
  heroName: { fontSize: 22, fontWeight: '800', color: '#FFF' },
  heroHandle: { fontSize: 14, color: 'rgba(255,255,255,0.7)' },
  heroStats: { fontSize: 13, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  heroBio: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 8 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  editBtnText: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  themeBtn: { position: 'absolute', top: 12, right: 16, padding: 8 },
  quickLinks: { flexDirection: 'row', justifyContent: 'space-around', marginHorizontal: 16, marginTop: -20, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 8 },
  qlItem: { alignItems: 'center', gap: 6 },
  qlIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  qlLabel: { fontSize: 11, fontWeight: '600' },
  statsBar: { marginHorizontal: 16, marginTop: 12, borderRadius: 16, paddingVertical: 10 },
  statsTab: { alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  statsTabActive: { backgroundColor: 'rgba(255,107,53,0.1)' },
  statsTabLabel: { fontSize: 11, fontWeight: '600' },
  tabContent: { minHeight: 300, marginTop: 8 },
  emptyTab: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyTabIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  emptyTabTitle: { fontSize: 18, fontWeight: '700' },
  emptyTabSub: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 2 },
  gridItem: { width: (W - 8) / 3, aspectRatio: 1, margin: 1, borderRadius: 4, overflow: 'hidden' },
  gridImg: { width: '100%', height: '100%' },
  privacyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 16, marginTop: 16, padding: 14, borderRadius: 12 },
  toggle: { width: 44, height: 26, borderRadius: 13, justifyContent: 'center' },
  toggleDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF' },
  flCard: { flexDirection: 'row', borderRadius: 16, overflow: 'hidden' },
  flImg: { width: 80, height: 80 },
  flBody: { flex: 1, padding: 12, justifyContent: 'center', gap: 4 },
  flName: { fontSize: 15, fontWeight: '700' },
  signOutWrap: { position: 'absolute', bottom: 80, alignItems: 'center', width: '100%' },
  signOutBtn: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 24, paddingVertical: 10 },
});
