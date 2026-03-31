import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Repeat2, Star, Layers, Camera } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';

export default function EngagementBar({
  reposts = 0,
  reviews = 0,
  foodlistCount = 0,
  foodcardCount = 0,
  onRepost,
  onReview,
  onFoodlist,
  onFoodcard,
  textColor = CC.textDark,
  mutedColor = CC.textLight,
}) {
  const items = [
    { icon: Repeat2, count: reposts, label: 'Reposts', onPress: onRepost },
    {
      icon: null, count: reviews, label: 'Reviews', onPress: onReview,
      custom: (
        <View style={s.googleBadge}>
          <Star size={12} color="#FBBF24" fill="#FBBF24" />
          <Text style={s.googleG}>G</Text>
        </View>
      ),
    },
    { icon: Layers, count: foodlistCount, label: 'Foodlist', onPress: onFoodlist },
    { icon: Camera, count: foodcardCount, label: 'FoodCard', onPress: onFoodcard },
  ];

  return (
    <View style={s.bar}>
      {items.map((item, i) => (
        <TouchableOpacity key={i} style={s.item} onPress={item.onPress} activeOpacity={0.7}>
          {item.custom || <item.icon size={20} color={textColor} />}
          {item.count > 0 && (
            <Text style={[s.count, { color: textColor }]}>{item.count}</Text>
          )}
          <Text style={[s.label, { color: mutedColor }]}>{item.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: 12,
    borderTopWidth: 1, borderBottomWidth: 1,
    borderColor: CC.border,
  },
  item: { alignItems: 'center', minWidth: 60 },
  count: { fontSize: 13, fontWeight: '700', marginTop: 3 },
  label: { fontSize: 10, fontWeight: '500', marginTop: 1 },
  googleBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  googleG: { fontSize: 14, fontWeight: '800', color: CC.googleBlue },
});
