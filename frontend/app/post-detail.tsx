import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Image,
  TextInput, FlatList, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { apiFetch } from '../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT, FALLBACK_IMG } from '../src/constants/theme';

const REACTION_EMOJIS = [
  { type: 'fire', emoji: '🔥', label: 'Fire' },
  { type: 'heart_eyes', emoji: '😍', label: 'Love' },
  { type: 'drooling', emoji: '🤤', label: 'Drool' },
  { type: 'yum', emoji: '😋', label: 'Yum' },
  { type: 'chef_kiss', emoji: '👨‍🍳', label: 'Chef' },
  { type: 'clap', emoji: '👏', label: 'Clap' },
];

export default function PostDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string }>();
  const { user } = useAuth();
  const postId = params.postId || '';

  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [reactions, setReactions] = useState<any>({});
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  const fetchPost = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const [commentsRes, reactionsRes] = await Promise.allSettled([
        apiFetch(`/api/comments/${postId}`),
        apiFetch(`/api/reactions/summary/${postId}`),
      ]);
      if (commentsRes.status === 'fulfilled' && commentsRes.value.ok) {
        const d = await commentsRes.value.json();
        setComments(d.comments || []);
      }
      if (reactionsRes.status === 'fulfilled' && reactionsRes.value.ok) {
        const d = await reactionsRes.value.json();
        setReactions(d);
      }
    } catch {} finally { setLoading(false); }
  }, [postId]);

  useEffect(() => { fetchPost(); }, [fetchPost]);

  const addComment = async () => {
    if (!newComment.trim() || !user) return;
    setSubmitting(true);
    try {
      const res = await apiFetch(`/api/comments/${postId}`, {
        method: 'POST',
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (res.ok) {
        setNewComment('');
        fetchPost();
      }
    } catch {} finally { setSubmitting(false); }
  };

  const toggleReaction = async (type: string) => {
    if (!user) { router.push('/auth'); return; }
    try {
      await apiFetch('/api/reactions/toggle', {
        method: 'POST',
        body: JSON.stringify({ post_id: postId, reaction_type: type }),
      });
      fetchPost();
    } catch {}
    setShowReactions(false);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Post</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        {loading ? (
          <View style={s.centered}><ActivityIndicator color={COLORS.primary} /></View>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item, i) => item.comment_id || `c-${i}`}
            contentContainerStyle={s.content}
            ListHeaderComponent={
              <View>
                {/* Reactions bar */}
                <View style={s.reactionsBar}>
                  {REACTION_EMOJIS.map(r => {
                    const count = reactions.summary?.[r.type] || 0;
                    return (
                      <TouchableOpacity
                        key={r.type}
                        testID={`reaction-${r.type}`}
                        style={[s.reactionChip, count > 0 && s.reactionChipActive]}
                        onPress={() => toggleReaction(r.type)}
                      >
                        <Text style={s.reactionEmoji}>{r.emoji}</Text>
                        {count > 0 && <Text style={s.reactionCount}>{count}</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Comments header */}
                <Text style={s.commentsTitle}>
                  Comments ({comments.length})
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={s.commentCard}>
                <View style={s.commentAvatar}>
                  <Text style={s.commentAvatarText}>
                    {(item.user_name || 'U')[0]}
                  </Text>
                </View>
                <View style={s.commentBody}>
                  <View style={s.commentHeader}>
                    <Text style={s.commentAuthor}>{item.user_name || 'User'}</Text>
                    <Text style={s.commentTime}>
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                    </Text>
                  </View>
                  <Text style={s.commentText}>{item.content}</Text>
                  <View style={s.commentActions}>
                    <TouchableOpacity
                      style={s.commentAction}
                      onPress={() => {
                        if (user && item.comment_id) {
                          apiFetch(`/api/comments/${postId}/comments/${item.comment_id}/like`, { method: 'POST' });
                        }
                      }}
                    >
                      <Ionicons name="heart-outline" size={14} color={COLORS.gray400} />
                      <Text style={s.commentActionText}>{item.likes || 0}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={s.commentAction}>
                      <Ionicons name="chatbubble-outline" size={14} color={COLORS.gray400} />
                      <Text style={s.commentActionText}>Reply</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={s.emptyComments}>
                <Ionicons name="chatbubble-outline" size={32} color={COLORS.gray600} />
                <Text style={s.emptyText}>No comments yet. Be the first!</Text>
              </View>
            }
          />
        )}

        {/* Comment input */}
        <View style={s.inputBar}>
          <TextInput
            testID="comment-input"
            style={s.commentInput}
            placeholder="Add a comment..."
            placeholderTextColor={COLORS.gray400}
            value={newComment}
            onChangeText={setNewComment}
          />
          <TouchableOpacity
            testID="comment-send-btn"
            style={[s.sendBtn, !newComment.trim() && { opacity: 0.4 }]}
            onPress={addComment}
            disabled={!newComment.trim() || submitting}
          >
            {submitting ? <ActivityIndicator size="small" color={COLORS.white} /> : (
              <Ionicons name="send" size={16} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgDark },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    backgroundColor: COLORS.bgCard, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerTitle: { fontSize: 18, ...FONT.bold, color: COLORS.white },
  backBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.md, paddingBottom: SPACING.xxl },

  // Reactions
  reactionsBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.lg },
  reactionChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.bgCard, borderRadius: RADIUS.full,
    paddingHorizontal: 12, paddingVertical: 8,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  reactionChipActive: { borderColor: COLORS.primary, backgroundColor: 'rgba(255,107,53,0.1)' },
  reactionEmoji: { fontSize: 18 },
  reactionCount: { fontSize: 12, ...FONT.bold, color: COLORS.white },

  commentsTitle: { fontSize: 18, ...FONT.bold, color: COLORS.white, marginBottom: SPACING.md },

  commentCard: {
    flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md,
  },
  commentAvatar: {
    width: 36, height: 36, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  commentAvatarText: { fontSize: 14, ...FONT.bold, color: COLORS.white },
  commentBody: { flex: 1, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md },
  commentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  commentAuthor: { fontSize: 13, ...FONT.bold, color: COLORS.white },
  commentTime: { fontSize: 11, color: COLORS.gray500 },
  commentText: { fontSize: 14, color: COLORS.gray300, lineHeight: 20 },
  commentActions: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
  commentAction: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  commentActionText: { fontSize: 12, color: COLORS.gray400 },

  emptyComments: { alignItems: 'center', paddingVertical: SPACING.xxl, gap: SPACING.sm },
  emptyText: { fontSize: 14, color: COLORS.gray500 },

  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bgCard, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)',
  },
  commentInput: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md, paddingVertical: 10, fontSize: 14, color: COLORS.white,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
});
