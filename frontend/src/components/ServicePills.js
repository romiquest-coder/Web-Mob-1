import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Linking, Alert,
} from 'react-native';
import { ChevronDown, ChevronUp, ExternalLink, UtensilsCrossed, ShoppingCart, Play } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';

const MODES = {
  'dine-out': [
    { key: 'reserve', label: 'Reserve Table', color: CC.openTable, emoji: '🍽️',
      action: (r) => Linking.openURL(`https://www.opentable.com/s?term=${encodeURIComponent(r)}`) },
    { key: 'maps', label: 'View on Maps', color: CC.primary, emoji: '📍',
      action: (r) => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r)}`) },
  ],
  'order-in': [
    { key: 'ubereats', label: 'Uber Eats', color: CC.uberEats, emoji: '🚗',
      action: (r) => Linking.openURL(`https://www.ubereats.com/search?q=${encodeURIComponent(r)}`) },
    { key: 'doordash', label: 'DoorDash', color: CC.doorDash, emoji: '🏃',
      action: (r) => Linking.openURL(`https://www.doordash.com/search/store/${encodeURIComponent(r)}`) },
  ],
  'prepare-it': [
    { key: 'cook', label: 'Cook This', color: CC.primary, emoji: '👨‍🍳',
      action: (r, d) => Alert.alert('Recipe', `Opening recipe for ${d}...`) },
    { key: 'grocery', label: 'Grocery Cart', color: CC.instacart, emoji: '🛒',
      action: (r, d) => Alert.alert('Grocery', `Adding ${d} ingredients to cart...`) },
    { key: 'video', label: 'Watch Recipe', color: '#FF0000', emoji: '▶️',
      action: (r, d) => Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(d + ' recipe')}`) },
  ],
  'cook-at-home': [
    { key: 'cook', label: 'Cook This', color: CC.primary, emoji: '👨‍🍳',
      action: (r, d) => Alert.alert('Recipe', `Opening recipe for ${d}...`) },
    { key: 'grocery', label: 'Grocery Cart', color: CC.instacart, emoji: '🛒',
      action: (r, d) => Alert.alert('Grocery', `Adding ${d} ingredients to cart...`) },
    { key: 'video', label: 'Watch Recipe', color: '#FF0000', emoji: '▶️',
      action: (r, d) => Linking.openURL(`https://www.youtube.com/results?search_query=${encodeURIComponent(d + ' recipe')}`) },
  ],
};

export default function ServicePills({ mode = 'dine-out', restaurant = '', dishName = '' }) {
  const [expanded, setExpanded] = useState(false);
  const pills = MODES[mode] || MODES['dine-out'];
  const modeLabel = mode === 'dine-out' ? 'Dine Out' 
    : mode === 'order-in' ? 'Order In' 
    : 'Cook at Home';

  return (
    <View style={s.wrap}>
      <TouchableOpacity
        style={s.toggle}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <ExternalLink size={16} color={CC.primary} />
        <Text style={s.toggleText}>{modeLabel} Options</Text>
        {expanded ? <ChevronUp size={16} color={CC.textLight} /> : <ChevronDown size={16} color={CC.textLight} />}
      </TouchableOpacity>

      {expanded && (
        <View style={s.pills}>
          {pills.map((p) => (
            <TouchableOpacity
              key={p.key}
              style={[s.pill, { backgroundColor: p.color }]}
              onPress={() => p.action(restaurant, dishName)}
              activeOpacity={0.8}
            >
              <Text style={s.pillEmoji}>{p.emoji}</Text>
              <Text style={s.pillLabel}>{p.label}</Text>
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
  pills: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6,
  },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 999,
    paddingHorizontal: 16, paddingVertical: 10,
  },
  pillEmoji: { fontSize: 14 },
  pillLabel: { fontSize: 13, fontWeight: '700', color: '#FFF' },
});
