import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, RADIUS, SPACING } from '../../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

type QuestCardProps = {
  quest: {
    quest_id?: string;
    title?: string;
    blurb?: string;
    description?: string;
    disclosure?: string;
    cuisine?: string;
    vibe?: string;
    difficulty?: string;
    points?: number;
    streak?: number;
    [key: string]: any;
  };
  isAiPick?: boolean;
  onVerify?: () => void;
  onSkip?: () => void;
  width?: number;
};

export default function QuestCard({ quest, isAiPick, onVerify, onSkip, width }: QuestCardProps) {
  const cardWidth = width || SCREEN_W * 0.82;
  const points = quest.points || 50;
  const streak = quest.streak || 0;

  return (
    <View style={[styles.card, { width: cardWidth }]}>
      {/* Badge */}
      <View style={[styles.badge, isAiPick ? styles.badgeAi : styles.badgeQuest]}>
        <Text style={styles.badgeText}>
          {isAiPick ? '✨ AI Pick' : '🎯 TODAY\'S QUEST'}
        </Text>
      </View>

      {/* Title & description */}
      <Text style={styles.title}>{quest.title || 'Local Food Explorer'}</Text>
      <Text style={styles.blurb} numberOfLines={3}>
        {quest.blurb || quest.description || 'Discover something new today!'}
      </Text>

      {/* Points & streak */}
      <View style={styles.pointsRow}>
        <View style={styles.pointsBadge}>
          <Ionicons name="flash" size={14} color={COLORS.success} />
          <Text style={styles.pointsText}>+{points} pts</Text>
        </View>
        {streak > 0 && (
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={14} color={COLORS.primary} />
            <Text style={styles.streakText}>Day {streak} Streak</Text>
          </View>
        )}
      </View>

      {/* Disclaimer */}
      <Text style={styles.disclaimer}>
        {quest.disclosure || 'AI-suggested idea only. Verify with your own experience!'}
      </Text>

      {/* Action row */}
      <View style={styles.actionRow}>
        <TouchableOpacity testID="quest-verify-btn" style={styles.verifyBtn} onPress={onVerify}>
          <Ionicons name="checkmark-circle-outline" size={16} color="#FFF" />
          <Text style={styles.verifyText}>Verify & Post</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={onSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn}>
          <Text style={styles.skipText}>?</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: '#18181B',
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    marginBottom: 12,
  },
  badgeQuest: { backgroundColor: COLORS.primary },
  badgeAi: { backgroundColor: COLORS.accent },
  badgeText: { fontSize: 11, ...FONT.bold, color: '#FFF' },
  title: { fontSize: 18, ...FONT.bold, color: '#FFF', marginBottom: 6 },
  blurb: { fontSize: 14, color: 'rgba(255,255,255,0.75)', lineHeight: 20, marginBottom: 12 },
  pointsRow: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  pointsBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(34,197,94,0.15)', borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  pointsText: { fontSize: 12, ...FONT.bold, color: COLORS.success },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,107,53,0.15)', borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  streakText: { fontSize: 12, ...FONT.bold, color: COLORS.primary },
  disclaimer: { fontSize: 10, color: 'rgba(255,255,255,0.35)', fontStyle: 'italic', marginBottom: 14 },
  actionRow: { flexDirection: 'row', gap: 8 },
  verifyBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: COLORS.success, borderRadius: 12, paddingVertical: 11,
  },
  verifyText: { fontSize: 13, ...FONT.bold, color: '#FFF' },
  skipBtn: {
    paddingHorizontal: 16, paddingVertical: 11, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  skipText: { fontSize: 13, ...FONT.medium, color: 'rgba(255,255,255,0.6)' },
});
