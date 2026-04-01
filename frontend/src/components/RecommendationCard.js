import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, StyleSheet,
  Dimensions,
} from 'react-native';
import { MapPin, ChevronDown, ChevronUp, Heart, MessageCircle, Send, HelpCircle, Flame, Zap, ThumbsUp } from 'lucide-react-native';
import { CARD_COLORS as CC } from '../constants/colors';
import { useTheme } from '../contexts/ThemeContext';
import ImageCarousel from './ImageCarousel';
import EngagementBar from './EngagementBar';
import ShareSection from './ShareSection';
import ServicePills from './ServicePills';

const { width: SCREEN_W } = Dimensions.get('window');

// Nutrition tag palette
const TAG_COLORS = {
  calories: CC.calorie, protein: CC.protein, vegan: CC.vegan,
  'gluten-free': CC.glutenFree, halal: CC.halal, keto: CC.keto,
  organic: CC.organic, vegetarian: CC.vegan,
};

export default function RecommendationCard({ dish = {}, mode = 'dine-out' }) {
  const { colors: tc, isDark } = useTheme();
  const [whyExpanded, setWhyExpanded] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(dish.likes || 0);
  const [commentText, setCommentText] = useState('');
  const [comments, setComments] = useState(dish.comments || []);

  // Normalize data fields
  const name = dish.name || dish.dish_name || dish.title || 'Delicious Dish';
  const restaurant = dish.restaurant || dish.restaurantName || dish.restaurant_name || '';
  const location = dish.location || dish.locationArea || dish.address || '';
  const rating = dish.rating;
  const priceRange = dish.priceRange || dish.price_range || dish.price || '';
  const distance = dish.distance || '';
  const isOpen = dish.isOpen ?? dish.openNow ?? dish.is_open;
  const cuisineTag = dish.cuisine || dish.cuisine_type || '';
  const vibeTag = dish.vibe || '';
  const whyText = dish.whyItFits || dish.why_it_fits || dish.description || dish.ai_reason || '';
  const aiBlurb = dish.aiDescription || dish.ai_description || dish.blurb || whyText;
  const images = dish.images || (dish.image ? [dish.image] : dish.image_url ? [dish.image_url] : []);
  const nutritionTags = dish.nutritionTags || dish.nutrition_tags || dish.dietary || [];
  const reposts = dish.reposts || 0;
  const reviews = dish.reviewCount || dish.review_count || 0;
  const foodlistCount = dish.foodlistCount || dish.foodlist_count || 0;
  const foodcardCount = dish.foodcardCount || dish.foodcard_count || 0;

  const handleLike = () => {
    setLiked(!liked);
    setLikeCount(prev => liked ? prev - 1 : prev + 1);
  };

  const handleComment = () => {
    if (!commentText.trim()) return;
    setComments(prev => [...prev, { text: commentText.trim(), user: 'You', time: 'now' }]);
    setCommentText('');
  };

  // Parse nutrition tags (can be array of strings or objects)
  const parsedTags = typeof nutritionTags === 'string'
    ? nutritionTags.split(',').map(t => t.trim())
    : Array.isArray(nutritionTags)
      ? nutritionTags.map(t => typeof t === 'string' ? t : t.label || t.name || '')
      : [];

  return (
    <View style={[s.card, { backgroundColor: tc.card || CC.white }]}>
      {/* 1. IMAGE CAROUSEL */}
      <ImageCarousel
        images={images}
        rating={rating}
        priceRange={priceRange}
        distance={distance}
        isOpen={isOpen}
        cuisineTag={cuisineTag}
        vibeTag={vibeTag}
        reviews={reviews}
      />

      <View style={s.body}>
        {/* 2. TITLE */}
        <Text style={[s.title, { color: tc.text }]}>{name}</Text>

        {/* 3. RESTAURANT NAME */}
        {restaurant ? <Text style={[s.restaurant, { color: tc.textMuted }]}>{restaurant}</Text> : null}

        {/* 4. LOCATION */}
        {location ? (
          <View style={s.locRow}>
            <MapPin size={12} color={tc.textMuted} />
            <Text style={[s.locText, { color: tc.textMuted }]}>{location}</Text>
          </View>
        ) : null}

        {/* 5. "WHY THIS?" EXPANDABLE */}
        {whyText ? (
          <TouchableOpacity
            style={s.whyToggle}
            onPress={() => setWhyExpanded(!whyExpanded)}
            activeOpacity={0.7}
          >
            <HelpCircle size={14} color={CC.primary} />
            <Text style={s.whyLabel}>Why this?</Text>
            {whyExpanded
              ? <ChevronUp size={14} color={CC.primary} />
              : <ChevronDown size={14} color={CC.primary} />}
          </TouchableOpacity>
        ) : null}
        {whyExpanded && whyText ? (
          <View style={[s.whyBox, isDark && { backgroundColor: 'rgba(255,107,53,0.1)' }]}>
            <Text style={[s.whyText, { color: tc.textMuted }]}>{whyText}</Text>
          </View>
        ) : null}

        {/* 6. NUTRITION TAGS */}
        {parsedTags.length > 0 && (
          <View style={s.tagRow}>
            {parsedTags.filter(Boolean).map((tag, i) => {
              const color = TAG_COLORS[tag.toLowerCase()] || CC.textMedium;
              return (
                <View key={i} style={[s.nutTag, { backgroundColor: color + '18', borderColor: color + '40' }]}>
                  <Text style={[s.nutTagText, { color }]}>{tag}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* 7. AI DESCRIPTION BLURB */}
        {aiBlurb ? (
          <View style={[s.aiBlurbBox, isDark && { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
            <Text style={[s.aiBlurbText, { color: tc.textMuted }]}>{aiBlurb}</Text>
            <View style={s.aiBlurbActions}>
              <TouchableOpacity style={s.likeBtn} onPress={handleLike} activeOpacity={0.7}>
                <ThumbsUp size={14} color={liked ? CC.primary : tc.textMuted} fill={liked ? CC.primary : 'transparent'} />
                <Text style={[s.likeBtnText, liked && { color: CC.primary }, { color: tc.textMuted }]}>{likeCount}</Text>
              </TouchableOpacity>
              <View style={s.commentBubble}>
                <MessageCircle size={14} color={tc.textMuted} />
                <Text style={[s.commentCount, { color: tc.textMuted }]}>{comments.length}</Text>
              </View>
            </View>
            {/* Comments */}
            {comments.length > 0 && (
              <View style={s.commentsList}>
                {comments.slice(-2).map((c, i) => (
                  <View key={i} style={s.commentItem}>
                    <Text style={[s.commentUser, { color: tc.text }]}>{c.user || 'User'}</Text>
                    <Text style={[s.commentContent, { color: tc.textMuted }]}>{c.text}</Text>
                  </View>
                ))}
              </View>
            )}
            {/* Comment input */}
            <View style={[s.commentInput, { borderColor: tc.border }]}>
              <TextInput
                style={[s.commentField, { color: tc.text }]}
                placeholder="Add a comment..."
                placeholderTextColor={tc.textMuted}
                value={commentText}
                onChangeText={setCommentText}
                onSubmitEditing={handleComment}
              />
              <TouchableOpacity onPress={handleComment} activeOpacity={0.7}>
                <Send size={16} color={commentText.trim() ? CC.primary : tc.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* 8. ENGAGEMENT BAR */}
        <EngagementBar
          reposts={reposts}
          reviews={reviews}
          foodlistCount={foodlistCount}
          foodcardCount={foodcardCount}
        />

        {/* 9. SHARE SECTION */}
        <ShareSection dishName={name} restaurant={restaurant} />

        {/* 10. SERVICE PILLS */}
        <ServicePills mode={mode} restaurant={restaurant} dishName={name} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: CC.white,
    borderRadius: 22,
    overflow: 'hidden',
    marginHorizontal: 16,
    marginVertical: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 5,
  },
  body: { padding: 16, paddingTop: 14 },

  // 2. Title
  title: { fontSize: 19, fontWeight: '800', color: CC.textDark, marginBottom: 3, letterSpacing: -0.3 },

  // 3. Restaurant
  restaurant: { fontSize: 14, fontWeight: '600', color: CC.textMedium, marginBottom: 4, letterSpacing: 0.1 },

  // 4. Location
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  locText: { fontSize: 12, color: CC.textLight, letterSpacing: 0.1 },

  // 5. Why this?
  whyToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4,
  },
  whyLabel: { fontSize: 14, fontWeight: '700', color: CC.primary },
  whyBox: {
    backgroundColor: CC.primaryLight, borderRadius: 10,
    padding: 12, marginBottom: 10,
  },
  whyText: { fontSize: 13, color: CC.textMedium, lineHeight: 19 },

  // 6. Nutrition tags
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  nutTag: {
    borderWidth: 1, borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  nutTagText: { fontSize: 11, fontWeight: '600' },

  // 7. AI description blurb
  aiBlurbBox: {
    backgroundColor: CC.bgSubtle,
    borderRadius: 12, padding: 14, marginBottom: 12,
  },
  aiBlurbText: {
    fontSize: 13, color: CC.textMedium, lineHeight: 19, marginBottom: 10,
  },
  aiBlurbActions: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    marginBottom: 8,
  },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeBtnText: { fontSize: 13, fontWeight: '600', color: CC.textLight },
  commentBubble: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  commentCount: { fontSize: 13, fontWeight: '600', color: CC.textLight },
  commentsList: { gap: 6, marginBottom: 8 },
  commentItem: { flexDirection: 'row', gap: 6 },
  commentUser: { fontSize: 12, fontWeight: '700', color: CC.textDark },
  commentContent: { fontSize: 12, color: CC.textMedium, flex: 1 },
  commentInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderTopWidth: 1, borderColor: CC.border, paddingTop: 8,
  },
  commentField: {
    flex: 1, fontSize: 13, color: CC.textDark,
    paddingVertical: 4,
  },
});
