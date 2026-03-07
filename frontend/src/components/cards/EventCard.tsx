import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, RADIUS, FALLBACK_IMG } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

const { width: SCREEN_W } = Dimensions.get('window');

type EventCardProps = {
  event: {
    id?: string;
    title?: string;
    description?: string;
    date?: string;
    time?: string;
    location?: string;
    price?: string;
    category?: string;
    attendees?: number;
    featured?: boolean;
    image?: string;
    [key: string]: any;
  };
  onPress?: () => void;
  width?: number;
};

export default function EventCard({ event, onPress, width }: EventCardProps) {
  const { colors, isDark } = useTheme();
  const cardWidth = width || SCREEN_W * 0.7;
  const imgUri = event.image || FALLBACK_IMG;

  return (
    <TouchableOpacity style={[styles.card, { width: cardWidth, backgroundColor: colors.card }]} onPress={onPress} activeOpacity={0.85}>
      <Image source={{ uri: imgUri }} style={styles.img} />
      {event.featured && (
        <View style={styles.featuredBadge}>
          <Ionicons name="star" size={10} color="#FFF" />
          <Text style={styles.featuredText}>Featured</Text>
        </View>
      )}
      {event.category && (
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>{event.category}</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>{event.title || 'Event'}</Text>
        {event.date && (
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={13} color={COLORS.primary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>{event.date}{event.time ? ` · ${event.time}` : ''}</Text>
          </View>
        )}
        {event.location && (
          <View style={styles.metaRow}>
            <Ionicons name="location-outline" size={13} color={COLORS.primary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>{event.location}</Text>
          </View>
        )}
        <View style={styles.bottomRow}>
          {event.price ? <Text style={styles.price}>{event.price}</Text> : null}
          {event.attendees !== undefined ? (
            <View style={styles.attendeesRow}>
              <Ionicons name="people-outline" size={13} color={colors.textMuted} />
              <Text style={[styles.attendeesText, { color: colors.textMuted }]}>{event.attendees}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  img: { width: '100%', height: 140, backgroundColor: '#E4E4E7' },
  featuredBadge: {
    position: 'absolute', top: 10, left: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  featuredText: { fontSize: 10, ...FONT.bold, color: '#FFF' },
  categoryBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: RADIUS.full,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  categoryText: { fontSize: 10, ...FONT.semibold, color: '#FFF' },
  body: { padding: 12 },
  title: { fontSize: 14, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  metaText: { fontSize: 12 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  price: { fontSize: 14, ...FONT.bold, color: COLORS.primary },
  attendeesRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  attendeesText: { fontSize: 12 },
});
