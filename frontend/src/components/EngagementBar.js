import React, { memo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Layers, ThumbsDown } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';
import { RepostIcon, FoodCardIcon } from './CustomIcons';

export default memo(function EngagementBar({
  reposts = 0,
  reviews = 0,
  foodlistCount = 0,
  foodcardCount = 0,
  reposted = false,
  foodlisted = false,
  disliked = false,
  onRepost,
  onDislike,
  onFoodlist,
  onFoodcard,
  textColor = CC.textDark,
  mutedColor = CC.textLight,
}) {
  return (
    <View style={s.bar}>
      {/* Reposts */}
      <TouchableOpacity style={s.item} onPress={onRepost} activeOpacity={0.7}>
        <RepostIcon size={22} color={reposted ? '#10B981' : '#9CA3AF'} />
        {reposts > 0 && <Text style={[s.count, { color: reposted ? '#10B981' : textColor }]}>{reposts}</Text>}
        <Text style={[s.label, { color: mutedColor }]}>Reposts</Text>
      </TouchableOpacity>

      {/* Dislike */}
      <TouchableOpacity style={s.item} onPress={onDislike} activeOpacity={0.7}>
        <ThumbsDown size={22} color={disliked ? '#EF4444' : '#9CA3AF'} fill={disliked ? '#EF4444' : 'transparent'} />
        <Text style={[s.label, { color: disliked ? '#EF4444' : mutedColor }]}>Not for me</Text>
      </TouchableOpacity>

      {/* Foodlist */}
      <TouchableOpacity style={s.item} onPress={onFoodlist} activeOpacity={0.7}>
        <Layers size={22} color={foodlisted ? CC.primary : '#9CA3AF'} />
        {foodlistCount > 0 && <Text style={[s.count, { color: foodlisted ? CC.primary : textColor }]}>{foodlistCount}</Text>}
        <Text style={[s.label, { color: mutedColor }]}>Foodlist</Text>
      </TouchableOpacity>

      {/* FoodCard */}
      <TouchableOpacity style={s.item} onPress={onFoodcard} activeOpacity={0.7}>
        <FoodCardIcon size={22} active={false} color="#9CA3AF" />
        {foodcardCount > 0 && <Text style={[s.count, { color: textColor }]}>{foodcardCount}</Text>}
        <Text style={[s.label, { color: mutedColor }]}>FoodCard</Text>
      </TouchableOpacity>
    </View>
  );
});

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
});
