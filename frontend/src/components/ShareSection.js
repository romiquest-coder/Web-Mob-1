import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert,
} from 'react-native';
import { Share2, ChevronDown, ChevronUp, Link2 } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';

const SHARE_TARGETS = [
  { key: 'instagram', label: 'Instagram', color: CC.instagram, emoji: '📸' },
  { key: 'whatsapp', label: 'WhatsApp', color: CC.whatsapp, emoji: '💬' },
  { key: 'linkedin', label: 'LinkedIn', color: CC.linkedin, emoji: '💼' },
  { key: 'copy', label: 'Copy Link', color: CC.textMedium, emoji: '🔗' },
];

export default function ShareSection({ dishName = '', restaurant = '', onShare }) {
  const [expanded, setExpanded] = useState(false);

  const handleShare = async (target) => {
    try {
      const msg = `Check out ${dishName} at ${restaurant} on FoodQuest! 🍽️`;
      if (target === 'copy') {
        try {
          const Clipboard = require('expo-clipboard');
          await Clipboard.setStringAsync(msg);
          Alert.alert('Copied!', 'Link copied to clipboard');
        } catch {
          Alert.alert('Shared!', msg);
        }
      } else {
        Alert.alert(`Share via ${target}`, msg);
      }
      onShare?.(target);
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  return (
    <View style={s.wrap}>
      <TouchableOpacity
        style={s.toggle}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <Share2 size={16} color={CC.primary} />
        <Text style={s.toggleText}>Share</Text>
        {expanded ? <ChevronUp size={16} color={CC.textLight} /> : <ChevronDown size={16} color={CC.textLight} />}
      </TouchableOpacity>

      {expanded && (
        <View style={s.targets}>
          {SHARE_TARGETS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[s.pill, { borderColor: t.color }]}
              onPress={() => handleShare(t.key)}
              activeOpacity={0.7}
            >
              <Text style={s.pillEmoji}>{t.emoji}</Text>
              <Text style={[s.pillLabel, { color: t.color }]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 4 },
  toggle: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: 8,
  },
  toggleText: { fontSize: 14, fontWeight: '600', color: CC.primary, flex: 1 },
  targets: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6,
  },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1.5, borderRadius: 999,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  pillEmoji: { fontSize: 14 },
  pillLabel: { fontSize: 13, fontWeight: '600' },
});
