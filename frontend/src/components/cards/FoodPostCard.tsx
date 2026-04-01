import React, { useState } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, MessageCircle, Send, Bookmark, MapPin } from 'lucide-react-native';
import { COLORS, FONT, RADIUS, FALLBACK_IMG } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import Avatar from '../ui/Avatar';

const { width: SCREEN_W } = Dimensions.get('window');

type FoodPostCardProps = {
  post: {
    post_id?: string; id?: string;
    image_url?: string; image?: string;
    caption?: string; dish_name?: string;
    user_name?: string; user_picture?: string;
    location?: string; city?: string;
    cuisine?: string; vibe?: string; venue_name?: string;
    likes_count?: number; comments_count?: number;
    created_at?: string;
    [key: string]: any;
  };
  onPress?: () => void;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onFollow?: () => void;
  compact?: boolean;
};

function timeAgo(dateStr?: string) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function FoodPostCard({ post, onPress, onLike, onComment, onShare, onSave, onFollow, compact }: FoodPostCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes_count || 0);
  const { colors, isDark } = useTheme();

  const imgUri = post.image_url || post.image || FALLBACK_IMG;
  const name = post.user_name || 'Foodie';
  const city = post.city || post.location || '';
  const cityShort = city.split(',')[0];
  const title = post.dish_name || post.caption?.split(/[.!?,]/)[0] || 'Delicious Dish';
  const badges = [post.cuisine, post.vibe, post.venue_name].filter(Boolean);

  const handleLike = () => {
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
    onLike?.();
  };

  const handleSave = () => {
    setIsSaved(!isSaved);
    onSave?.();
  };

  if (compact) {
    return (
      <TouchableOpacity style={[compactStyles.card, { backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.85}>
        <Image source={{ uri: imgUri }} style={compactStyles.img} />
        {badges.length > 0 && (
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.6)']} style={compactStyles.gradient}>
            <View style={compactStyles.badgeRow}>
              {badges.slice(0, 2).map((b, i) => (
                <View key={i} style={compactStyles.badge}>
                  <Text style={compactStyles.badgeText}>{b}</Text>
                </View>
              ))}
            </View>
          </LinearGradient>
        )}
        <View style={compactStyles.body}>
          <Text style={[compactStyles.title, { color: colors.text }]} numberOfLines={1}>{title}</Text>
          <View style={compactStyles.metaRow}>
            <Text style={[compactStyles.author, { color: colors.textMuted }]} numberOfLines={1}>{name}</Text>
            {cityShort ? <><Text style={[compactStyles.dot, { color: colors.textMuted }]}>·</Text><Text style={[compactStyles.meta, { color: colors.textMuted }]} numberOfLines={1}>{cityShort}</Text></> : null}
          </View>
          <View style={compactStyles.statsRow}>
            <Heart size={14} color={COLORS.like} fill={COLORS.like} />
            <Text style={[compactStyles.statText, { color: colors.textMuted }]}>{post.likes_count || 0}</Text>
            <MessageCircle size={13} color={colors.textMuted} style={{ marginLeft: 8 }} />
            <Text style={[compactStyles.statText, { color: colors.textMuted }]}>{post.comments_count || 0}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[styles.card, { backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.95}>
      {/* IMAGE */}
      <View style={styles.imgWrap}>
        <Image source={{ uri: imgUri }} style={styles.img} />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={styles.imgGradient} />
        {badges.length > 0 && (
          <View style={styles.badgeRow}>
            {badges.map((b, i) => (
              <View key={i} style={styles.badge}>
                <Text style={styles.badgeText}>{i === 0 ? '🍽️ ' : i === 1 ? '✨ ' : '📍 '}{b}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* AUTHOR ROW */}
      <View style={[styles.authorRow, { borderBottomColor: colors.border }]}>
        <View style={styles.authorInfo}>
          <Avatar uri={post.user_picture} name={name} size={36} borderColor="transparent" />
          <View style={styles.authorMeta}>
            <Text style={[styles.authorName, { color: colors.text }]} numberOfLines={1}>{name}</Text>
            <View style={styles.metaRow}>
              {cityShort ? <Text style={[styles.metaText, { color: colors.textMuted }]}>{cityShort}</Text> : null}
              {cityShort && post.created_at ? <Text style={[styles.metaDot, { color: colors.textMuted }]}>·</Text> : null}
              {post.created_at ? <Text style={[styles.metaText, { color: colors.textMuted }]}>{timeAgo(post.created_at)}</Text> : null}
            </View>
          </View>
        </View>
        {onFollow && (
          <TouchableOpacity style={styles.followBtn} onPress={onFollow}>
            <Text style={styles.followText}>Follow</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* CAPTION */}
      {post.caption && (
        <Text style={[styles.caption, { color: colors.textSecondary }]} numberOfLines={2}>{post.caption}</Text>
      )}

      {/* ENGAGEMENT BAR */}
      <View style={styles.engBar}>
        <TouchableOpacity style={styles.engItem} onPress={handleLike}>
          <Heart size={22} color={isLiked ? '#EF4444' : colors.textMuted} fill={isLiked ? '#EF4444' : 'transparent'} />
          <Text style={[styles.engCount, { color: colors.textMuted }, isLiked && { color: '#EF4444' }]}>{likeCount > 0 ? likeCount : ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.engItem} onPress={onComment}>
          <MessageCircle size={22} color={colors.textMuted} />
          <Text style={[styles.engCount, { color: colors.textMuted }]}>{post.comments_count || ''}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.engItem} onPress={onShare}>
          <Send size={20} color={colors.textMuted} />
          <Text style={[styles.engLabel, { color: colors.textMuted }]}>Share</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity style={styles.engItem} onPress={handleSave}>
          <Bookmark size={22} color={isSaved ? '#FF6B35' : colors.textMuted} fill={isSaved ? '#FF6B35' : 'transparent'} />
          <Text style={[styles.engLabel, { color: isSaved ? '#FF6B35' : colors.textMuted }]}>{isSaved ? 'Saved' : 'Save'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 5,
  },
  imgWrap: { position: 'relative' },
  img: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#E4E4E7' },
  imgGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '48%' },
  badgeRow: {
    position: 'absolute', bottom: 12, left: 12, right: 12,
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  badge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
    paddingVertical: 5, paddingHorizontal: 10, borderRadius: 10,
  },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.2 },
  authorRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1,
  },
  authorInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  authorMeta: { marginLeft: 10, flex: 1 },
  authorName: { fontSize: 15, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  metaText: { fontSize: 13 },
  metaDot: { marginHorizontal: 6 },
  followBtn: { backgroundColor: '#FF6B35', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20 },
  followText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  caption: { fontSize: 14, paddingHorizontal: 14, paddingTop: 10, lineHeight: 20 },
  engBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    paddingVertical: 12, paddingHorizontal: 8,
  },
  engItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 10 },
  engCount: { fontSize: 14, fontWeight: '600', marginLeft: 6 },
  engLabel: { fontSize: 13, fontWeight: '600', marginLeft: 6 },
});

const compactStyles = StyleSheet.create({
  card: {
    width: SCREEN_W * 0.6, borderRadius: 22, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 4,
  },
  img: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#E4E4E7' },
  gradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 60,
    justifyContent: 'flex-end', paddingBottom: 8, paddingHorizontal: 8,
  },
  badgeRow: { flexDirection: 'row', gap: 4 },
  badge: { backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF', letterSpacing: 0.2 },
  body: { padding: 12 },
  title: { fontSize: 14, fontWeight: '800', letterSpacing: -0.2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  author: { fontSize: 12, fontWeight: '600' },
  dot: { fontSize: 12, marginHorizontal: 4 },
  meta: { fontSize: 12 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statText: { fontSize: 12, fontWeight: '600', marginLeft: 3 },
});
