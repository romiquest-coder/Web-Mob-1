import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Animated, Easing, Dimensions, Image,
} from 'react-native';
import { CARD_COLORS as CC } from '../../constants/colors';
import { LOGO_IMAGE } from '../CustomIcons';

const { width: W } = Dimensions.get('window');

const MESSAGES = [
  'Finding your perfect dish...',
  'Curating flavors just for you...',
  'Scanning the best spots nearby...',
  'Preparing something delicious...',
  'AI is tasting the options...',
];

export default function LoadingScreen({ message, dark = false }) {
  const pulse = useRef(new Animated.Value(0.85)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;
  const msgIdx = useRef(0);
  const [displayMsg, setDisplayMsg] = React.useState(
    message || MESSAGES[0]
  );

  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.12,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.85,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Rotate ring
    Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Dot bounce sequence
    const animateDots = () => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(dot1, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot1, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3, { toValue: 0.3, duration: 300, useNativeDriver: true }),
        ])
      ).start();
    };
    animateDots();

    // Cycle messages
    if (!message) {
      const interval = setInterval(() => {
        msgIdx.current = (msgIdx.current + 1) % MESSAGES.length;
        setDisplayMsg(MESSAGES[msgIdx.current]);
      }, 2800);
      return () => clearInterval(interval);
    }
  }, []);

  const spin = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const bg = dark ? '#0F0F0F' : '#FFFFFF';
  const textColor = dark ? '#FFFFFF' : CC.textDark;
  const mutedColor = dark ? 'rgba(255,255,255,0.5)' : CC.textLight;

  return (
    <View style={[s.container, { backgroundColor: bg }]}> 
      <View style={s.center}>
        {/* Outer rotating ring */}
        <Animated.View style={[s.ring, { transform: [{ rotate: spin }] }]}>
          <View style={s.ringArc} />
        </Animated.View>

        {/* Inner pulsing icon */}
        <Animated.View style={[s.iconWrap, { transform: [{ scale: pulse }] }]}> 
          <View style={s.iconCircle}>
            <Image source={LOGO_IMAGE} style={s.logoImage} resizeMode="contain" />
          </View>
        </Animated.View>
      </View>

      {/* Brand */}
      <Text style={[s.brand, { color: textColor }]}>
        Food<Text style={{ color: CC.primary }}>Quest</Text>
      </Text>

      {/* Message with animated dots */}
      <View style={s.msgRow}>
        <Text style={[s.msg, { color: mutedColor }]}>{displayMsg}</Text>
        <View style={s.dots}>
          <Animated.View style={[s.dot, { opacity: dot1, backgroundColor: CC.primary }]} />
          <Animated.View style={[s.dot, { opacity: dot2, backgroundColor: CC.secondary }]} />
          <Animated.View style={[s.dot, { opacity: dot3, backgroundColor: CC.primary }]} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingBottom: 60,
  },
  center: {
    width: 100, height: 100,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 28,
  },
  ring: {
    position: 'absolute', width: 100, height: 100,
    borderRadius: 50, borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: CC.primary,
    borderRightColor: CC.secondary,
  },
  ringArc: {},
  iconWrap: {
    alignItems: 'center', justifyContent: 'center',
  },
  iconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: CC.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4, shadowRadius: 20, elevation: 8,
    overflow: 'hidden',
  },
  logoImage: {
    width: 56, height: 56,
  },
  brand: {
    fontSize: 22, fontWeight: '800', letterSpacing: -0.5,
    marginBottom: 12,
  },
  msgRow: {
    alignItems: 'center', gap: 10,
  },
  msg: {
    fontSize: 14, fontWeight: '500', textAlign: 'center',
  },
  dots: {
    flexDirection: 'row', gap: 6, marginTop: 4,
  },
  dot: {
    width: 7, height: 7, borderRadius: 4,
  },
});
