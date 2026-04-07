import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Flame, Lightbulb, Flag } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import QuestCard from '../src/components/cards/QuestCard';
import EmptyState from '../src/components/ui/EmptyState';
import { SkeletonList } from '../src/components/ui/SkeletonCard';
import { usePrefetch } from '../src/contexts/PrefetchContext';
import { COLORS, API_URL } from '../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

export default function QuestsScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const [quest, setQuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { getCached, setCached } = usePrefetch();

  const fetchQuest = useCallback(async () => {
    // Cache-first for instant load
    const cached = getCached('quests:Sydney, Australia');
    if (cached) {
      setQuest(cached);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/quests/daily?city=Sydney%2C%20Australia`);
      if (res.ok) {
        const data = await res.json();
        setQuest(data);
        setCached('quests:Sydney, Australia', data);
      }
    } catch (e) {
      console.log('Quest fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getCached, setCached]);

  useEffect(() => { fetchQuest(); }, [fetchQuest]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>AI Daily Quests</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <SkeletonList count={2} dark={isDark} />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchQuest(); }} tintColor={COLORS.primary} />
          }
        >
          {/* Streak info */}
          <View style={[styles.streakCard, { backgroundColor: isDark ? 'rgba(255,107,53,0.1)' : '#FFF7ED', borderColor: isDark ? 'rgba(255,107,53,0.2)' : 'rgba(255,107,53,0.15)' }]}>
            <Flame size={32} color={COLORS.primary} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.streakTitle, { color: colors.text }]}>Your Quest Streak</Text>
              <Text style={[styles.streakSub, { color: colors.textMuted }]}>Complete daily quests to build your streak!</Text>
            </View>
            <View style={styles.streakBadge}>
              <Text style={styles.streakNum}>{quest?.streak || 0}</Text>
              <Text style={styles.streakLabel}>days</Text>
            </View>
          </View>

          {/* Today's quest */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Quest</Text>
          {quest ? (
            <QuestCard
              quest={quest}
              width={SCREEN_W - 32}
              onVerify={() => router.push('/(tabs)/create')}
              onSkip={() => {}}
            />
          ) : (
            <EmptyState
              icon="flag-outline"
              title="No quest available"
              subtitle="Check back tomorrow for a new challenge!"
            />
          )}

          {/* AI Picks */}
          {quest && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: 24, color: colors.text }]}>AI Picks For You</Text>
              <QuestCard
                quest={{
                  title: `Hidden ${quest.title?.split(' ')[0] || 'Food'} Spot`,
                  blurb: `AI thinks you'll love this! Discover the best ${quest.cuisine || 'local'} food near you.`,
                  disclosure: 'AI-suggested idea · Explore at your own pace',
                  points: 30,
                }}
                isAiPick
                width={SCREEN_W - 32}
                onVerify={() => router.push('/(tabs)/surprise')}
                onSkip={() => {}}
              />
            </>
          )}

          {/* Tips */}
          <View style={[styles.tipsCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F4F4F5' }]}>
            <Lightbulb size={20} color={COLORS.primary} />
            <Text style={[styles.tipsText, { color: colors.textSecondary }]}>
              Complete quests to earn points, unlock badges, and climb the leaderboard!
            </Text>
          </View>
        </ScrollView>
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, gap: 16 },
  streakCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 20, padding: 16, borderWidth: 1,
  },
  streakTitle: { fontSize: 16, fontWeight: '800' },
  streakSub: { fontSize: 13, marginTop: 2 },
  streakBadge: {
    alignItems: 'center', backgroundColor: COLORS.primary,
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8,
  },
  streakNum: { fontSize: 22, fontWeight: '800', color: '#FFF' },
  streakLabel: { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  sectionTitle: { fontSize: 18, fontWeight: '800' },
  tipsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 14, padding: 14, marginTop: 8,
  },
  tipsText: { fontSize: 13, flex: 1, lineHeight: 18 },
});
