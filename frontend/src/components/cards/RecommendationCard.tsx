import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, Star, MapPin, Clock, Share2, Layers, ExternalLink } from 'lucide-react-native';
import { COLORS, FONT, RADIUS, FALLBACK_IMG } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { LOGO_IMAGE } from '../CustomIcons';

const { width: SCREEN_W } = Dimensions.get('window');

type RecommendationCardProps = {
  item: {
    id?: string; name?: string; dish_name?: string; title?: string;
    restaurant?: string; restaurantName?: string;
    location?: string; locationArea?: string;
    cuisine?: string; description?: string; whyItFits?: string;
    rating?: number; priceRange?: string; price?: string;
    distance?: string; isOpen?: boolean; openNow?: boolean;
    image?: string; image_url?: string;
    match_score?: number; discount?: number;
    foodlistCount?: number; foodcardCount?: number; reviewCount?: number;
    [key: string]: any;
  };
  onPress?: () => void;
  onSave?: () => void;
  compact?: boolean;
  showCTA?: boolean;
};

export default function RecommendationCard({ item, onPress, onSave, compact, showCTA }: RecommendationCardProps) {
  const [isSaved, setIsSaved] = useState(false);
  const [foodlistCount, setFoodlistCount] = useState(item.foodlistCount || 14);
  const { colors, isDark } = useTheme();

  const imgUri = item.image || item.image_url || FALLBACK_IMG;
  const dishName = item.name || item.dish_name || item.title || 'Dish';
  const restaurant = item.restaurant || item.restaurantName || '';
  const location = item.location || item.locationArea || '';
  const locationShort = location.split(',')[0];
  const isOpen = item.isOpen ?? item.openNow;
  const reason = item.whyItFits || item.description || '';

  const handleSave = () => { setIsSaved(!isSaved); onSave?.(); };
  const handleFoodlist = () => { setFoodlistCount(p => p + 1); };

  const openGoogleMaps = () => {
    const q = encodeURIComponent(`${restaurant} ${locationShort}`);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  };
  const getDirections = () => {
    const q = encodeURIComponent(`${restaurant} ${locationShort}`);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${q}`);
  };

  if (compact) {
    return (
      <TouchableOpacity style={[compactS.card, { backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.85}>
        <Image source={{ uri: imgUri }} style={compactS.img} />
        {item.rating && (
          <View style={compactS.ratingPill}>
            <Star size={10} color="#FBBF24" fill="#FBBF24" />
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
          <Text style={[compactS.title, { color: colors.text }]} numberOfLines={1}>{dishName}</Text>
          {restaurant ? <Text style={[compactS.sub, { color: colors.textSecondary }]} numberOfLines={1}>{restaurant}</Text> : null}
          {locationShort ? (
            <View style={compactS.locRow}>
              <MapPin size={10} color={colors.textMuted} />
              <Text style={[compactS.locText, { color: colors.textMuted }]} numberOfLines={1}>{locationShort}</Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card }]}>
      {/* IMAGE */}
      <View style={styles.imgWrap}>
        <Image source={{ uri: imgUri }} style={styles.img} />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.imgGradient} />

        {/* Match badge top-left */}
        {item.match_score && (
          <View style={styles.matchBadge}>
            <Text style={styles.matchPercent}>{item.match_score}%</Text>
            <Text style={styles.matchLabel}>Match</Text>
          </View>
        )}

        {/* Save heart top-right */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Heart size={20} color={isSaved ? '#EF4444' : '#FFFFFF'} fill={isSaved ? '#EF4444' : 'transparent'} />
        </TouchableOpacity>

        {/* Info bar at bottom of image */}
        <View style={styles.infoBar}>
          {item.rating && (
            <View style={styles.infoItem}>
              <Star size={14} color="#FBBF24" fill="#FBBF24" />
              <Text style={styles.infoText}>{item.rating}</Text>
            </View>
          )}
          {item.priceRange && <Text style={styles.infoText}>{item.priceRange}</Text>}
          {item.distance && item.distance !== 'nearby' && (
            <View style={styles.infoItem}>
              <MapPin size={12} color="#FFFFFF" />
              <Text style={styles.infoText}>{item.distance}</Text>
            </View>
          )}
          {isOpen !== undefined && (
            <View style={styles.infoItem}>
              <View style={[styles.statusDot, { backgroundColor: isOpen ? '#22C55E' : '#EF4444' }]} />
              <Text style={styles.infoText}>{isOpen ? 'Open' : 'Closed'}</Text>
            </View>
          )}
        </View>
      </View>

      {/* CONTENT */}
      <View style={styles.content}>
        <Text style={[styles.dishName, { color: colors.text }]}>{dishName}</Text>
        {(restaurant || locationShort) && (
          <Text style={[styles.restaurantName, { color: colors.textMuted }]}>
            {restaurant}{restaurant && locationShort ? ' · ' : ''}{locationShort}
          </Text>
        )}
        {reason ? <Text style={[styles.aiReason, { color: colors.textSecondary }]} numberOfLines={2}>"{reason}"</Text> : null}

        {/* ICON ROW - 4 Icons */}
        <View style={[styles.iconRow, { borderTopColor: colors.border, borderBottomColor: colors.border }]}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleFoodlist}>
            <Layers size={20} color={colors.text} />
            <Text style={[styles.iconCount, { color: colors.text }]}>{foodlistCount}</Text>
            <Text style={[styles.iconLabel, { color: colors.textMuted }]}>FoodList</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Image source={LOGO_IMAGE} style={{ width: 22, height: 22 }} resizeMode="contain" />
            <Text style={[styles.iconCount, { color: colors.text }]}>{item.foodcardCount || 64}</Text>
            <Text style={[styles.iconLabel, { color: colors.textMuted }]}>FoodCard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <View style={styles.googleIcon}>
              <Star size={14} color="#FBBF24" fill="#FBBF24" />
              <Text style={[styles.googleG, { color: colors.text }]}>G</Text>
            </View>
            <Text style={[styles.iconCount, { color: colors.text }]}>{item.reviewCount || 128}</Text>
            <Text style={[styles.iconLabel, { color: colors.textMuted }]}>Reviews</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <Share2 size={20} color={colors.text} />
            <Text style={[styles.iconLabel, { color: colors.textMuted }]}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* PRIMARY CTA */}
        {showCTA && (
          <>
            <TouchableOpacity style={styles.primaryCta} onPress={openGoogleMaps}>
              <ExternalLink size={18} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>View on Google Maps</Text>
            </TouchableOpacity>
            <View style={styles.secondaryLinks}>
              <TouchableOpacity onPress={getDirections}>
                <Text style={styles.secondaryLink}>Get Directions</Text>
              </TouchableOpacity>
              <Text style={[styles.linkDot, { color: colors.textMuted }]}>·</Text>
              <TouchableOpacity onPress={handleSave}>
                <Text style={styles.secondaryLink}>{isSaved ? 'Saved' : 'Save Venue'}</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 6,
  },
  imgWrap: { position: 'relative' },
  img: { width: '100%', aspectRatio: 4 / 3, backgroundColor: '#E4E4E7' },
  imgGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%' },
  matchBadge: {
    position: 'absolute', top: 12, left: 12,
    backgroundColor: '#22C55E', borderRadius: 12,
    paddingVertical: 8, paddingHorizontal: 12, alignItems: 'center',
  },
  matchPercent: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  matchLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '500' },
  saveBtn: {
    position: 'absolute', top: 12, right: 12,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20, padding: 10,
  },
  infoBar: {
    position: 'absolute', bottom: 12, left: 12, right: 12,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12,
    paddingVertical: 8, paddingHorizontal: 12, gap: 12,
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  content: { padding: 16 },
  dishName: { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  restaurantName: { fontSize: 15, marginBottom: 8 },
  aiReason: { fontSize: 14, fontStyle: 'italic', lineHeight: 20, marginBottom: 16 },
  iconRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  iconBtn: { alignItems: 'center', minWidth: 60 },
  iconCount: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  iconLabel: { fontSize: 11, marginTop: 2 },
  googleIcon: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  googleG: { fontSize: 12, fontWeight: '700' },
  primaryCta: {
    backgroundColor: '#FF6B35', borderRadius: 12,
    paddingVertical: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 12,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryLinks: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  secondaryLink: { color: '#FF6B35', fontSize: 14, fontWeight: '600' },
  linkDot: { marginHorizontal: 12 },
});

const compactS = StyleSheet.create({
  card: {
    width: SCREEN_W * 0.7, borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  img: { width: '100%', height: 170, backgroundColor: '#E4E4E7' },
  ratingPill: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4,
  },
  ratingText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  dot: { fontSize: 11, color: 'rgba(255,255,255,0.5)' },
  discountBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: '#EF4444', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4,
  },
  discountText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  body: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 14, fontWeight: '800' },
  sub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 },
  locText: { fontSize: 11 },
});
