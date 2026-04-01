import React, { useState, useRef } from 'react';
import {
  View, Text, ScrollView, Dimensions, StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Image } from 'expo-image';
import { Star, MapPin, ImageOff } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';

const { width: SCREEN_W } = Dimensions.get('window');
const IMG_W = SCREEN_W - 32; // 16px padding each side
const IMG_H = 220; // Fixed height for card images

const FALLBACK = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=75';
const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';

// Optimize image URLs - downsize Unsplash images for faster loading
function optimizeImageUrl(url) {
  if (!url) return FALLBACK;
  // Unsplash URLs: replace large sizes with mobile-optimized
  if (url.includes('unsplash.com')) {
    // Remove existing size params and add optimized ones
    const base = url.split('?')[0];
    return `${base}?w=400&q=75&auto=format`;
  }
  return url;
}

export default function ImageCarousel({
  images = [],
  rating,
  priceRange,
  distance,
  isOpen,
  cuisineTag,
  vibeTag,
  reviews,
  fallback = FALLBACK,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [imgErrors, setImgErrors] = useState({});
  const scrollRef = useRef(null);
  const imgs = images.length > 0 ? images : [fallback];

  const onScroll = (e) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / IMG_W);
    setActiveIdx(idx);
  };

  const handleImageError = (idx) => {
    setImgErrors(prev => ({ ...prev, [idx]: true }));
  };

  return (
    <View style={s.wrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ width: IMG_W, height: IMG_H, borderRadius: 16, overflow: 'hidden' }}
      >
        {imgs.map((uri, i) => (
          imgErrors[i] ? (
            <View key={i} style={[{ width: IMG_W, height: IMG_H, backgroundColor: '#F3F4F6', alignItems: 'center', justifyContent: 'center' }]}>
              <ImageOff size={40} color="#9CA3AF" />
              <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 8 }}>Image unavailable</Text>
            </View>
          ) : (
            <Image 
              key={i} 
              source={{ uri: optimizeImageUrl(uri) }} 
              style={{ width: IMG_W, height: IMG_H }} 
              contentFit="cover"
              placeholder={{ blurhash: BLURHASH }}
              transition={300}
              cachePolicy="memory-disk"
              onError={() => handleImageError(i)}
            />
          )
        ))}
      </ScrollView>

      {/* Top-left: Rating · Price · Distance pill */}
      <View style={s.topLeftPill}>
        {rating != null && (
          <>
            <Star size={11} color="#FBBF24" fill="#FBBF24" />
            <Text style={s.pillText}>{rating}</Text>
          </>
        )}
        {priceRange && (
          <>
            <Text style={s.pillDot}>·</Text>
            <Text style={s.pillText}>{priceRange}</Text>
          </>
        )}
        {distance && distance !== 'nearby' && (
          <>
            <Text style={s.pillDot}>·</Text>
            <MapPin size={10} color="#FFF" />
            <Text style={s.pillText}>{distance}</Text>
          </>
        )}
      </View>

      {/* Top-right: Open/Closed badge */}
      {isOpen !== undefined && (
        <View style={[s.openBadge, { backgroundColor: isOpen ? CC.success : CC.error }]}>
          <View style={[s.openDot, { backgroundColor: '#FFF' }]} />
          <Text style={s.openText}>{isOpen ? 'Open' : 'Closed'}</Text>
        </View>
      )}

      {/* Google Reviews badge - below Open badge */}
      {reviews > 0 && (
        <View style={s.googleBadge}>
          <Text style={s.googleG}>G</Text>
          <Star size={10} color="#FBBF24" fill="#FBBF24" />
          <Text style={s.googleText}>{reviews >= 1000 ? `${(reviews / 1000).toFixed(1)}k` : reviews}</Text>
        </View>
      )}

      {/* Top-right: Slide counter (if multiple) */}
      {imgs.length > 1 && (
        <View style={s.slideCounter}>
          <Text style={s.slideCounterText}>{activeIdx + 1}/{imgs.length}</Text>
        </View>
      )}

      {/* Bottom-left: Cuisine + Vibe tags */}
      <View style={s.bottomTags}>
        {cuisineTag && (
          <View style={s.tag}>
            <Text style={s.tagText}>{cuisineTag}</Text>
          </View>
        )}
        {vibeTag && (
          <View style={[s.tag, { backgroundColor: 'rgba(139,92,246,0.85)' }]}>
            <Text style={s.tagText}>{vibeTag}</Text>
          </View>
        )}
      </View>

      {/* Bottom-center: Dot indicators */}
      {imgs.length > 1 && (
        <View style={s.dots}>
          {imgs.map((_, i) => (
            <View key={i} style={[s.dot, activeIdx === i && s.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'relative' },
  topLeftPill: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: CC.bgOverlay, borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  pillText: { fontSize: 12, fontWeight: '700', color: '#FFF' },
  pillDot: { fontSize: 10, color: 'rgba(255,255,255,0.5)' },
  openBadge: {
    position: 'absolute', top: 10, right: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
  },
  openDot: { width: 6, height: 6, borderRadius: 3 },
  openText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  googleBadge: {
    position: 'absolute', top: 38, right: 10,
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: CC.bgOverlay, borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  googleG: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  googleText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  slideCounter: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: CC.bgOverlay, borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  slideCounterText: { fontSize: 11, fontWeight: '600', color: '#FFF' },
  bottomTags: {
    position: 'absolute', bottom: 36, left: 10,
    flexDirection: 'row', gap: 6,
  },
  tag: {
    backgroundColor: 'rgba(255,107,53,0.85)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  tagText: { fontSize: 11, fontWeight: '700', color: '#FFF' },
  dots: {
    position: 'absolute', bottom: 10,
    flexDirection: 'row', alignSelf: 'center',
    left: 0, right: 0, justifyContent: 'center', gap: 5,
  },
  dot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: { backgroundColor: '#FFF', width: 18, borderRadius: 3 },
});
