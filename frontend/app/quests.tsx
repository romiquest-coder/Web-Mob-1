import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import QuestCard from '../src/components/cards/QuestCard';
import EmptyState from '../src/components/ui/EmptyState';
import { COLORS, API_URL } from '../src/constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

export default function QuestsScreen() {
  const router = useRouter();
  const [quest, setQuest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchQuest = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/quests/daily?city=New%20York`);
      if (res.ok) setQuest(await res.json());
    } catch (e) {
      console.log('Quest fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchQuest(); }, [fetchQuest]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#18181B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Daily Quests</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchQuest(); }} tintColor={COLORS.primary} />
          }
        >
          {/* Streak info */}
          <View style={styles.streakCard}>
            <Ionicons name="flame" size={32} color={COLORS.primary} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.streakTitle}>Your Quest Streak</Text>
              <Text style={styles.streakSub}>Complete daily quests to build your streak!</Text>
            </View>
            <View style={styles.streakBadge}>
              <Text style={styles.streakNum}>{quest?.streak || 0}</Text>
              <Text style={styles.streakLabel}>days</Text>
            </View>
          </View>

          {/* Today's quest */}
          <Text style={styles.sectionTitle}>Today's Quest</Text>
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
              <Text style={[styles.sectionTitle, { marginTop: 24 }]}>AI Picks For You</Text>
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
          <View style={styles.tipsCard}>
            <Ionicons name="bulb-outline" size={20} color={COLORS.primary} />
            <Text style={styles.tipsText}>
              Complete quests to earn points, unlock badges, and climb the leaderboard!
            </Text>
          </View>
        </ScrollView>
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, gap: 16 },
  streakCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFF7ED', borderRadius: 16,
    padding: 16, borderWidth: 1, borderColor: 'rgba(255,107,53,0.15)',
  },
  streakTitle: { fontSize: 16, fontWeight: '700', color: '#18181B' },
  streakSub: { fontSize: 13, color: '#71717A', marginTop: 2 },
  streakBadge: {
    alignItems: 'center', backgroundColor: COLORS.primary,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
  },
  streakNum: { fontSize: 22, fontWeight: '800', color: '#FFF' },
  streakLabel: { fontSize: 10, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#18181B' },
  tipsCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F4F4F5', borderRadius: 12,
    padding: 14, marginTop: 8,
  },
  tipsText: { fontSize: 13, color: '#52525B', flex: 1, lineHeight: 18 },
});
