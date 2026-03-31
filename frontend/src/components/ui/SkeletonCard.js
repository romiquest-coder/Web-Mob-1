import React, { useEffect, useRef } from 'react';
import {
  View, StyleSheet, Animated, Easing, Dimensions,
} from 'react-native';
import { CARD_COLORS as CC } from '../../constants/colors';

const { width: W } = Dimensions.get('window');
const CARD_W = W - 32;

function ShimmerBlock({ width, height, borderRadius = 8, style }) {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.08, 0.18],
  });

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: '#000', opacity },
        style,
      ]}
    />
  );
}

export default function SkeletonCard({ dark = false }) {
  const bg = dark ? '#1A1A1A' : CC.white;
  const shimBase = dark ? '#FFF' : '#000';

  return (
    <View style={[s.card, { backgroundColor: bg }]}>
      {/* Image placeholder */}
      <ShimmerBlock width={CARD_W} height={CARD_W * 0.65} borderRadius={0} />

      <View style={s.body}>
        {/* Title */}
        <ShimmerBlock width={CARD_W * 0.75} height={20} style={{ marginBottom: 8 }} />

        {/* Restaurant */}
        <ShimmerBlock width={CARD_W * 0.5} height={14} style={{ marginBottom: 6 }} />

        {/* Location */}
        <ShimmerBlock width={CARD_W * 0.6} height={12} style={{ marginBottom: 14 }} />

        {/* AI blurb box */}
        <View style={s.blurbBox}>
          <ShimmerBlock width={CARD_W * 0.85} height={12} style={{ marginBottom: 6 }} />
          <ShimmerBlock width={CARD_W * 0.7} height={12} style={{ marginBottom: 6 }} />
          <ShimmerBlock width={CARD_W * 0.55} height={12} />
        </View>

        {/* Engagement bar */}
        <View style={s.engRow}>
          <ShimmerBlock width={48} height={36} borderRadius={8} />
          <ShimmerBlock width={48} height={36} borderRadius={8} />
          <ShimmerBlock width={48} height={36} borderRadius={8} />
          <ShimmerBlock width={48} height={36} borderRadius={8} />
        </View>

        {/* Share + Service rows */}
        <ShimmerBlock width={CARD_W * 0.3} height={14} style={{ marginTop: 12 }} />
        <ShimmerBlock width={CARD_W * 0.4} height={14} style={{ marginTop: 8 }} />
      </View>
    </View>
  );
}

export function SkeletonList({ count = 2, dark = false }) {
  return (
    <View style={s.list}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} dark={dark} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 20, overflow: 'hidden',
    marginHorizontal: 16, marginVertical: 10,
  },
  body: { padding: 16 },
  blurbBox: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 12, padding: 14, marginBottom: 14,
  },
  engRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1, borderColor: CC.border,
  },
  list: { gap: 0 },
});
