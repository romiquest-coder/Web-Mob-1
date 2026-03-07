import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, RADIUS, SPACING, FALLBACK_IMG } from '../../constants/theme';
import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';

const { width: SCREEN_W } = Dimensions.get('window');

type FoodPostCardProps = {
  post: {
    post_id?: string;
    id?: string;
    image_url?: string;
    image?: string;
    caption?: string;
    dish_name?: string;
    user_name?: string;
    user_picture?: string;
    location?: string;
    city?: string;
    cuisine?: string;
    vibe?: string;
    venue_name?: string;
    likes_count?: number;
    comments_count?: number;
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
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export default function FoodPostCard({ post, onPress, onLike, onComment, onShare, onSave, onFollow, compact }: FoodPostCardProps) {
  const imgUri = post.image_url || post.image || FALLBACK_IMG;
  const name = post.user_name || 'Foodie';
  const city = post.city || post.location || '';
  const title = post.dish_name || post.caption?.split(/[.!?,]/)[0] || 'Delicious Dish';
  const badges = [post.vibe, post.cuisine, post.venue_name].filter(Boolean);

  if (compact) {
    return (
      <TouchableOpacity style={compactStyles.card} onPress={onPress} activeOpacity={0.85}>
        <Image source={{ uri: imgUri }} style={compactStyles.img} />
        {badges.length > 0 && (
          <View style={compactStyles.badgeRow}>
            {badges.slice(0, 2).map((b, i) => (
              <View key={i} style={compactStyles.badge}>
                <Text style={compactStyles.badgeText}>{b}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={compactStyles.body}>
          <Text style={compactStyles.title} numberOfLines={1}>{title}</Text>
          <View style={compactStyles.metaRow}>
            <Text style={compactStyles.author} numberOfLines={1}>{name}</Text>
            {city ? <><Text style={compactStyles.dot}>·</Text><Text style={compactStyles.meta} numberOfLines={1}>{city.split(',')[0]}</Text></> : null}
          </View>
          <View style={compactStyles.statsRow}>
            <Ionicons name="heart" size={14} color={COLORS.like} />
            <Text style={compactStyles.statText}>{post.likes_count || 0}</Text>
            <Ionicons name="chatbubble" size={13} color={COLORS.gray400} style={{ marginLeft: 8 }} />
            <Text style={compactStyles.statText}>{post.comments_count || 0}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {/* Image */}
      <View style={styles.imgWrap}>
        <Image source={{ uri: imgUri }} style={styles.img} />
        {badges.length > 0 && (
          <View style={styles.badgeRow}>
            {badges.map((b, i) => (
              <View key={i} style={styles.badge}>
                <Text style={styles.badgeText}>{b}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Author row */}
      <View style={styles.authorRow}>
        <Avatar uri={post.user_picture} name={name} size={32} borderColor="transparent" />
        <View style={{ flex: 1 }}>
          <Text style={styles.authorName} numberOfLines={1}>
            {name}
            {city ? <Text style={styles.authorMeta}> · {city.split(',')[0]}</Text> : null}
            {post.created_at ? <Text style={styles.authorMeta}> · {timeAgo(post.created_at)}</Text> : null}
          </Text>
        </View>
        {onFollow && (
          <TouchableOpacity style={styles.followBtn} onPress={onFollow}>
            <Text style={styles.followText}>Follow</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Engagement row */}
      <View style={styles.engagementRow}>
        <TouchableOpacity style={styles.engBtn} onPress={onLike}>
          <Ionicons name="heart-outline" size={22} color={COLORS.white} />
          <Text style={styles.engText}>{post.likes_count || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.engBtn} onPress={onComment}>
          <Ionicons name="chatbubble-outline" size={22} color={COLORS.white} />
          <Text style={styles.engText}>{post.comments_count || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.engBtn} onPress={onShare}>
          <Ionicons name="arrow-redo-outline" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={onSave}>
          <Ionicons name="bookmark-outline" size={22} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    backgroundColor: '#18181B',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  imgWrap: { position: 'relative' },
  img: { width: '100%', aspectRatio: 4 / 3, backgroundColor: COLORS.gray800 },
  badgeRow: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 11, ...FONT.semibold, color: COLORS.white },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  authorName: { fontSize: 14, ...FONT.semibold, color: COLORS.white },
  authorMeta: { ...FONT.regular, color: COLORS.gray400 },
  followBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  followText: { fontSize: 12, ...FONT.bold, color: COLORS.white },
  engagementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 4,
  },
  engBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 12 },
  engText: { fontSize: 13, ...FONT.semibold, color: COLORS.white },
});

const compactStyles = StyleSheet.create({
  card: {
    width: SCREEN_W * 0.6,
    borderRadius: 20,
    backgroundColor: '#18181B',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  img: { width: '100%', aspectRatio: 4 / 3, backgroundColor: COLORS.gray800 },
  badgeRow: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    gap: 4,
  },
  badge: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 10, ...FONT.semibold, color: COLORS.white },
  body: { padding: 12 },
  title: { fontSize: 14, ...FONT.bold, color: COLORS.white },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  author: { fontSize: 12, ...FONT.medium, color: COLORS.gray400 },
  dot: { fontSize: 12, color: COLORS.gray600, marginHorizontal: 4 },
  meta: { fontSize: 12, color: COLORS.gray500 },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  statText: { fontSize: 12, ...FONT.medium, color: COLORS.gray400, marginLeft: 3 },
});
