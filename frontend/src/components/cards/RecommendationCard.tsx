import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, RADIUS, SPACING, FALLBACK_IMG } from '../../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');

type RecommendationCardProps = {
  item: {
    id?: string;
    name?: string;
    dish_name?: string;
    title?: string;
    restaurant?: string;
    restaurantName?: string;
    location?: string;
    locationArea?: string;
    cuisine?: string;
    description?: string;
    whyItFits?: string;
    rating?: number;
    priceRange?: string;
    price?: string;
    distance?: string;
    isOpen?: boolean;
    openNow?: boolean;
    image?: string;
    image_url?: string;
    match_score?: number;
    discount?: number;
    [key: string]: any;
  };
  onPress?: () => void;
  onSave?: () => void;
  compact?: boolean;
  showCTA?: boolean;
};

export default function RecommendationCard({ item, onPress, onSave, compact, showCTA }: RecommendationCardProps) {
  const imgUri = item.image || item.image_url || FALLBACK_IMG;
  const dishName = item.name || item.dish_name || item.title || 'Dish';
  const restaurant = item.restaurant || item.restaurantName || '';
  const location = item.location || item.locationArea || '';
  const locationShort = location.split(',')[0];
  const isOpen = item.isOpen ?? item.openNow;
  const reason = item.whyItFits || item.description || '';

  if (compact) {
    return (
      <TouchableOpacity style={compactS.card} onPress={onPress} activeOpacity={0.85}>
        <Image source={{ uri: imgUri }} style={compactS.img} />
        {item.rating && (
          <View style={compactS.ratingPill}>
            <Ionicons name="star" size={10} color={COLORS.accent} />
            <Text style={compactS.ratingText}>{item.rating}</Text>
            {item.priceRange && <><Text style={compactS.dot}>·</Text><Text style={compactS.ratingText}>{item.priceRange}</Text></>}
          </View>
        )}
        {item.discount && (
          <View style={compactS.discountBadge}>
            <Text style={compactS.discountText}>{item.discount}% OFF</Text>
          </View>
        )}
        <View style={compactS.body}>
          <Text style={compactS.title} numberOfLines={1}>{dishName}</Text>
          {restaurant ? <Text style={compactS.sub} numberOfLines={1}>{restaurant}</Text> : null}
          {locationShort ? (
            <View style={compactS.locRow}>
              <Ionicons name="location-outline" size={10} color={COLORS.gray400} />
              <Text style={compactS.locText} numberOfLines={1}>{locationShort}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {/* Image */}
      <View style={styles.imgWrap}>
        <Image source={{ uri: imgUri }} style={styles.img} />
        {/* Match badge */}
        {item.match_score && (
          <View style={styles.matchBadge}>
            <Text style={styles.matchText}>{item.match_score}%</Text>
            <Text style={styles.matchLabel}>Match</Text>
          </View>
        )}
        {/* Save button */}
        {onSave && (
          <TouchableOpacity style={styles.saveBtn} onPress={onSave}>
            <Ionicons name="heart-outline" size={18} color={COLORS.white} />
          </TouchableOpacity>
        )}
        {/* Info bar on image */}
        <View style={styles.infoBar}>
          {item.rating && (
            <><Ionicons name="star" size={12} color={COLORS.accent} />
            <Text style={styles.infoText}>{item.rating}</Text></>          )}
          {item.priceRange && <><Text style={styles.infoDot}>·</Text><Text style={styles.infoText}>{item.priceRange}</Text></>}
          {item.distance && item.distance !== 'nearby' && <><Text style={styles.infoDot}>·</Text><Text style={styles.infoText}>{item.distance}</Text></>}
          {isOpen !== undefined && (
            <><Text style={styles.infoDot}>·</Text>
            <Text style={[styles.infoText, { color: isOpen ? COLORS.success : COLORS.error }]}>
              {isOpen ? 'Open' : 'Closed'}
            </Text></>
          )}
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>{dishName}</Text>
        {(restaurant || locationShort) && (
          <Text style={styles.sub} numberOfLines={1}>
            {restaurant}{restaurant && locationShort ? ' · ' : ''}{locationShort}
          </Text>
        )}
        {reason ? <Text style={styles.reason} numberOfLines={2}>"{reason}"</Text> : null}

        {/* Action icons */}
        <View style={styles.iconRow}>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="bookmark-outline" size={18} color={COLORS.white} />
            <Text style={styles.iconLabel}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="camera-outline" size={18} color={COLORS.white} />
            <Text style={styles.iconLabel}>FoodCard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="star-outline" size={18} color={COLORS.white} />
            <Text style={styles.iconLabel}>Review</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Ionicons name="arrow-redo-outline" size={18} color={COLORS.white} />
            <Text style={styles.iconLabel}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* CTA */}
        {showCTA && (
          <TouchableOpacity style={styles.cta} onPress={onPress}>
            <Text style={styles.ctaText}>View Details</Text>
          </TouchableOpacity>
        )}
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
  matchBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: COLORS.success, borderRadius: RADIUS.md,
    paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center',
  },
  matchText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
  matchLabel: { fontSize: 9, ...FONT.medium, color: 'rgba(255,255,255,0.8)' },
  saveBtn: {
    position: 'absolute', top: 12, right: 12,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  infoBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12, paddingVertical: 8,
  },
  infoText: { fontSize: 12, ...FONT.semibold, color: COLORS.white },
  infoDot: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  body: { padding: 16 },
  title: { fontSize: 20, ...FONT.bold, color: COLORS.white },
  sub: { fontSize: 14, color: COLORS.gray400, marginTop: 2 },
  reason: { fontSize: 14, color: COLORS.gray300, fontStyle: 'italic', marginTop: 8, lineHeight: 20 },
  iconRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  iconBtn: { alignItems: 'center', gap: 4 },
  iconLabel: { fontSize: 10, color: COLORS.gray500 },
  cta: {
    marginTop: 16, backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    paddingVertical: 12, alignItems: 'center',
  },
  ctaText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
});

const compactS = StyleSheet.create({
  card: {
    width: SCREEN_W * 0.7,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  img: { width: '100%', height: 170, backgroundColor: '#E4E4E7' },
  ratingPill: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  ratingText: { fontSize: 11, ...FONT.semibold, color: '#FFF' },
  dot: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  discountBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: '#EF4444', borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  discountText: { fontSize: 11, ...FONT.bold, color: '#FFF' },
  body: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 14, ...FONT.bold, color: '#18181B' },
  sub: { fontSize: 12, ...FONT.medium, color: '#52525B', marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  locText: { fontSize: 11, color: '#A1A1AA' },
});
