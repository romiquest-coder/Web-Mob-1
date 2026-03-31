import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, Animated, Easing, Dimensions,
} from 'react-native';

const { width: W } = Dimensions.get('window');
const HERO_H = 420;

// Curated food images mapped to mode + vibe combinations
const HERO_IMAGES = {
  // Dine Out
  'dine-out': {
    default: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=80',
    romantic: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200&q=80',
    casual:   'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=80',
    family:   'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80',
    trendy:   'https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1200&q=80',
    cozy:     'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=1200&q=80',
  },
  // Order In
  'order-in': {
    default:  'https://images.unsplash.com/photo-1526367790999-0150786686a2?w=1200&q=80',
    romantic: 'https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=1200&q=80',
    casual:   'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80',
    family:   'https://images.unsplash.com/photo-1476224203421-9ac39bcb3327?w=1200&q=80',
    trendy:   'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1200&q=80',
    cozy:     'https://images.unsplash.com/photo-1490818387583-1baba5e638af?w=1200&q=80',
  },
  // Cook at Home / Prepare It
  'prepare-it': {
    default:  'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=1200&q=80',
    romantic: 'https://images.unsplash.com/photo-1507048331197-7d4ac70811cf?w=1200&q=80',
    casual:   'https://images.unsplash.com/photo-1543353071-873f17a7a088?w=1200&q=80',
    family:   'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1200&q=80',
    trendy:   'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=1200&q=80',
    cozy:     'https://images.unsplash.com/photo-1547592180-85f173990554?w=1200&q=80',
  },
};

// Auto-cycle through these combos when idle
const AUTO_CYCLE = [
  { mode: 'dine-out', vibe: 'default' },
  { mode: 'dine-out', vibe: 'romantic' },
  { mode: 'order-in', vibe: 'default' },
  { mode: 'dine-out', vibe: 'trendy' },
  { mode: 'prepare-it', vibe: 'default' },
  { mode: 'order-in', vibe: 'cozy' },
  { mode: 'dine-out', vibe: 'casual' },
  { mode: 'prepare-it', vibe: 'casual' },
];

function getImageUrl(mode, vibe) {
  const modeImages = HERO_IMAGES[mode] || HERO_IMAGES['dine-out'];
  return modeImages[vibe] || modeImages.default;
}

export default function HeroBackground({ mode = 'dine-out', vibe = '' }) {
  const [imgA, setImgA] = useState(getImageUrl(mode, vibe || 'default'));
  const [imgB, setImgB] = useState(getImageUrl(mode, vibe || 'default'));
  const [showA, setShowA] = useState(true);
  const crossfade = useRef(new Animated.Value(1)).current;
  const zoomA = useRef(new Animated.Value(1)).current;
  const zoomB = useRef(new Animated.Value(1)).current;
  const cycleIdx = useRef(0);
  const timerRef = useRef(null);
  const userInteracted = useRef(false);

  // Transition to a new image with crossfade + zoom
  const transitionTo = useCallback((newUrl) => {
    if (showA) {
      // Load new image into B, fade B in
      setImgB(newUrl);
      zoomB.setValue(1);
      Animated.parallel([
        Animated.timing(crossfade, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(zoomB, {
          toValue: 1.08,
          duration: 6000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
      setShowA(false);
    } else {
      // Load new image into A, fade A in
      setImgA(newUrl);
      zoomA.setValue(1);
      Animated.parallel([
        Animated.timing(crossfade, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(zoomA, {
          toValue: 1.08,
          duration: 6000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();
      setShowA(true);
    }
  }, [showA, crossfade, zoomA, zoomB]);

  // React to user mode/vibe changes
  useEffect(() => {
    const vibeKey = vibe || 'default';
    const newUrl = getImageUrl(mode, vibeKey);
    userInteracted.current = true;
    transitionTo(newUrl);

    // Reset auto-cycle timer after user interaction
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setTimeout(() => {
      userInteracted.current = false;
      startAutoCycle();
    }, 8000); // Resume auto-cycle 8s after last interaction
  }, [mode, vibe]);

  // Auto-cycle when idle
  const startAutoCycle = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (userInteracted.current) return;
      cycleIdx.current = (cycleIdx.current + 1) % AUTO_CYCLE.length;
      const combo = AUTO_CYCLE[cycleIdx.current];
      const newUrl = getImageUrl(combo.mode, combo.vibe);
      transitionTo(newUrl);
    }, 5000);
  }, [transitionTo]);

  // Initial auto-cycle + gentle zoom on first image
  useEffect(() => {
    Animated.timing(zoomA, {
      toValue: 1.06,
      duration: 6000,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    const initialTimer = setTimeout(() => {
      if (!userInteracted.current) startAutoCycle();
    }, 5000);

    return () => {
      clearTimeout(initialTimer);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const opacityA = crossfade;
  const opacityB = crossfade.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  return (
    <View style={s.container}>
      {/* Layer A */}
      <Animated.Image
        source={{ uri: imgA }}
        style={[
          s.img,
          {
            opacity: opacityA,
            transform: [{ scale: zoomA }],
          },
        ]}
        resizeMode="cover"
      />
      {/* Layer B */}
      <Animated.Image
        source={{ uri: imgB }}
        style={[
          s.img,
          {
            opacity: opacityB,
            transform: [{ scale: zoomB }],
          },
        ]}
        resizeMode="cover"
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    position: 'absolute', top: 0, left: 0, right: 0,
    width: '100%', height: HERO_H, overflow: 'hidden',
  },
  img: {
    position: 'absolute', top: 0, left: 0,
    width: '100%', height: HERO_H,
  },
});
