import React, { useState, useRef, memo } from 'react';
import {
  View, Text, ScrollView, Dimensions, StyleSheet,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, ImageOff } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';

const { width: SCREEN_W } = Dimensions.get('window');
const IMG_W = SCREEN_W - 32;
const IMG_H = 240;

const FALLBACK = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&q=75';
const BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';

function optimizeImageUrl(url) {
  if (!url) return FALLBACK;
  if (url.includes('unsplash.com')) {
    const base = url.split('?')[0];
    return `${base}?w=400&q=75&auto=format`;
  }
  return url;
}

export default memo(function ImageCarousel({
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

  // Build the info string for top-left pill
  const hasTopInfo = rating != null || priceRange || (distance && distance !== 'nearby');

  return (
    <View style={s.wrap}>
      {/* ── Image Scroll ── */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={s.scrollView}
      >
        {imgs.map((uri, i) =>
          imgErrors[i] ? (
            <View key={i} style={s.errorFrame}>
              <ImageOff size={36} color="#9CA3AF" />
              <Text style={s.errorText}>Image unavailable</Text>
            </View>
          ) : (
            <Image
              key={i}
              source={{ uri: optimizeImageUrl(uri) }}
              style={s.img}
              contentFit="cover"
              placeholder={{ blurhash: BLURHASH }}
              transition={250}
              cachePolicy="memory-disk"
              onError={() => handleImageError(i)}
            />
          )
        )}
      </ScrollView>

      {/* ── Bottom Gradient (subtle fade) ── */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.50)']}
        style={s.gradient}
      />

      {/* ── Top-Left: Glass Info Pill ── */}
      {hasTopInfo && (
        <View style={s.glassPillTopLeft}>
          {rating != null && (
            <>
              <Star size={11} color="#FBBF24" fill="#FBBF24" />
              <Text style={s.pillValue}>{rating}</Text>
            </>
          )}
          {priceRange ? (
            <>
              <Text style={s.pillDot}>•</Text>
              <Text style={s.pillValue}>{priceRange}</Text>
            </>
          ) : null}
          {distance && distance !== 'nearby' ? (
            <>
              <Text style={s.pillDot}>•</Text>
              <Text style={s.pillValue}>{distance}</Text>
            </>
          ) : null}
        </View>
      )}

      {/* ── Top-Right: Open / Closed Glass Badge ── */}
      {isOpen !== undefined && (
        <View style={[s.glassBadgeTopRight, isOpen ? s.badgeOpen : s.badgeClosed, imgs.length > 1 && { top: 40 }]}>
          <View style={[s.statusDot, { backgroundColor: isOpen ? '#34D399' : '#FCA5A5' }]} />
          <Text style={s.badgeText}>{isOpen ? 'Open' : 'Closed'}</Text>
        </View>
      )}

      {/* ── Top-Right: Slide Counter ── */}
      {imgs.length > 1 && (
        <View style={s.slideCounter}>
          <Text style={s.slideCounterText}>{activeIdx + 1}/{imgs.length}</Text>
        </View>
      )}

      {/* ── Bottom-Left: Cuisine + Vibe Glass Tags (floating above gradient) ── */}
      {(cuisineTag || vibeTag) ? (
        <View style={s.bottomTagRow}>
          {cuisineTag ? (
            <View style={s.glassTagBottom}>
              <Text style={s.glassTagText}>{cuisineTag}</Text>
            </View>
          ) : null}
          {vibeTag ? (
            <View style={s.vibeTag}>
              <Text style={s.vibeTagText}>{vibeTag}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* ── Bottom-Center: Dot Indicators (subtle) ── */}
      {imgs.length > 1 && (
        <View style={s.dots}>
          {imgs.map((_, i) => (
            <View
              key={i}
              style={[
                s.dot,
                activeIdx === i && s.dotActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
});

// ─── Premium Styles ───────────────────────────────
const GLASS_BG = 'rgba(255,255,255,0.14)';
const GLASS_BORDER = 'rgba(255,255,255,0.22)';
const GLASS_DARK_BG = 'rgba(0,0,0,0.32)';
const GLASS_DARK_BORDER = 'rgba(255,255,255,0.12)';

const s = StyleSheet.create({
  wrap: {
    position: 'relative',
    borderRadius: 18,
    overflow: 'hidden',
  },

  scrollView: {
    width: IMG_W,
    height: IMG_H,
  },

  img: {
    width: IMG_W,
    height: IMG_H,
  },

  errorFrame: {
    width: IMG_W,
    height: IMG_H,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 8,
    fontWeight: '500',
  },

  // ── Gradient ──
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: IMG_H * 0.48,
    pointerEvents: 'none',
  },

  // ── Top-Left Glass Pill ──
  glassPillTopLeft: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: GLASS_DARK_BG,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  pillValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  pillDot: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.45)',
    marginHorizontal: 1,
  },

  // ── Top-Right Open/Closed Badge ──
  glassBadgeTopRight: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    zIndex: 5,
  },
  badgeOpen: {
    backgroundColor: 'rgba(16,185,129,0.22)',
    borderColor: 'rgba(52,211,153,0.35)',
  },
  badgeClosed: {
    backgroundColor: 'rgba(239,68,68,0.22)',
    borderColor: 'rgba(252,165,165,0.35)',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  // ── Bottom-Left Cuisine Glass Tag ──
  bottomTagRow: {
    position: 'absolute',
    bottom: 32,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  glassTagBottom: {
    backgroundColor: GLASS_BG,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  glassTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  vibeTag: {
    backgroundColor: GLASS_BG,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  vibeTagText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#FFFFFF',
  },

  // ── Top-Right Slide Counter ──
  slideCounter: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: GLASS_DARK_BG,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    zIndex: 10,
  },
  slideCounterText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '500',
  },

  // ── Dot Indicators ──
  dots: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    width: 16,
    borderRadius: 2.5,
  },
});
