import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, TextInput, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Upload, MapPin, Sparkles, Send, RefreshCw, Check } from 'lucide-react-native';
import Svg, { Rect, Circle, Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT } from '../../src/constants/theme';

const DARK_BG = '#1C1C1C';
const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';

type Stage = 'upload' | 'analyzing' | 'preview' | 'publishing' | 'success';

/* ── FoodQuest Logo SVG ─────────────────────────── */
function FoodQuestLogo() {
  return (
    <View style={{ width: 36, height: 36 }}>
      <Svg width={36} height={36} viewBox="0 0 40 40">
        <Rect x="2" y="2" width="36" height="36" rx="8" stroke="#FF6B35" strokeWidth="2" fill="none" />
        <Circle cx="20" cy="16" r="8" stroke="#00CED1" strokeWidth="1.5" fill="none" />
        <Path d="M10 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M8 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M12 10V14" stroke="#FFD700" strokeWidth="1" strokeLinecap="round" />
        <Path d="M30 10V22" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M30 10C32 10 33 12 33 14C33 16 31 17 30 17" stroke="#FFD700" strokeWidth="1" fill="none" />
        <Path d="M35 5V11" stroke="#FF6B35" strokeWidth="1.5" strokeLinecap="round" />
        <Path d="M32 8H38" stroke="#FF6B35" strokeWidth="1.5" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export default function CreateFoodCardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [stage, setStage] = useState<Stage>('upload');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [venueName, setVenueName] = useState('');
  const [cardData, setCardData] = useState<any>(null);
  const [dishName, setDishName] = useState('');
  const [description, setDescription] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [vibe, setVibe] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [caption, setCaption] = useState('');

  const pickImage = async (useCamera: boolean) => {
    const { status } = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera/gallery access');
      return;
    }

    const fn = useCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await fn({
      mediaTypes: ['images'],
      quality: 0.8,
      base64: true,
      allowsEditing: true,
      aspect: [4, 3],
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 || null);
    }
  };

  const analyzeWithAI = async () => {
    if (!imageBase64) {
      Alert.alert('Error', 'Please select an image first');
      return;
    }
    setStage('analyzing');
    try {
      const res = await apiFetch('/api/foodcard/analyze-gemini', {
        method: 'POST',
        body: JSON.stringify({
          image_base64: imageBase64,
          location: 'New York',
          venue_name: venueName,
        }),
      });
      if (!res.ok) throw new Error('Analysis failed');
      const data = await res.json();
      if (data.error && !data.dish_name) throw new Error(data.error);
      setCardData(data);
      setDishName(data.dish_name || '');
      setDescription(data.description || '');
      setCuisine(data.cuisine || '');
      setVibe(data.vibe || '');
      setHashtags(data.hashtags || ['#FoodQuest']);
      setCaption(data.suggested_caption || '');
      setStage('preview');
    } catch (e: any) {
      Alert.alert('Analysis Failed', 'Could not identify the dish. Try a clearer photo.');
      setStage('upload');
    }
  };

  const publishCard = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }
    setStage('publishing');
    try {
      const body: any = {
        dish_name: dishName,
        description,
        cuisine,
        venue_name: venueName,
        location: 'New York',
        vibe,
        hashtags: hashtags.join(','),
      };
      if (imageBase64) body.image_base64 = imageBase64;

      const res = await apiFetch('/api/foodcard/create', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('Failed to create');
      setStage('success');
    } catch (e: any) {
      Alert.alert('Publish Failed', e.message);
      setStage('preview');
    }
  };

  const resetFlow = () => {
    setStage('upload');
    setImageUri(null);
    setImageBase64(null);
    setCardData(null);
    setDishName('');
    setDescription('');
    setCuisine('');
    setVibe('');
    setHashtags([]);
    setCaption('');
  };

  const vibeOptions = ['Comfort', 'Elegant', 'Casual', 'Healthy', 'Indulgent', 'Fresh', 'Rustic', 'Modern'];

  if (!user) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centeredContent}>
          <View style={styles.iconCircle}>
            <Camera size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.centeredTitle}>Create a FoodCard</Text>
          <Text style={styles.centeredSub}>Sign in to snap food photos and let AI create beautiful FoodCards</Text>
          <TouchableOpacity testID="create-signin-btn" style={styles.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── TOP NAV BAR ── */}
      <View style={styles.navBar}>
        <View style={styles.navLogoRow}>
          <FoodQuestLogo />
          <Text style={styles.navLogoText}>
            <Text style={{ color: PRIMARY }}>Food</Text>
            <Text style={{ color: ACCENT }}>Quest</Text>
          </Text>
        </View>
        <TouchableOpacity style={styles.phoneIcon}>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Rect x="5" y="2" width="14" height="20" rx="2" stroke={PRIMARY} strokeWidth="2" fill="none" />
          </Svg>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── HERO BANNER ── */}
        <View style={styles.heroBanner}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80' }}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay} />
        </View>

        {/* Stage: Upload */}
        {stage === 'upload' && (
          <View style={styles.uploadSection}>
            <TouchableOpacity
              testID="upload-area"
              style={[styles.uploadArea, imageUri && styles.uploadAreaActive]}
              onPress={() => pickImage(false)}
              activeOpacity={0.8}
            >
              {imageUri ? (
                <View style={{ width: '100%' }}>
                  <Image source={{ uri: imageUri }} style={styles.previewImg} />
                  <TouchableOpacity style={styles.removeImgBtn} onPress={resetFlow}>
                    <Text style={{ color: '#FFF', fontSize: 20 }}>×</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <View style={styles.uploadIconCircle}>
                    <Camera size={36} color="#FFFFFF" />
                  </View>
                  <Text style={styles.uploadTitle}>Snap or Upload</Text>
                  <Text style={styles.uploadSub}>Take a photo of your food or choose from gallery</Text>
                  <View style={styles.uploadActions}>
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(true)}>
                      <Camera size={18} color="#A1A1AA" />
                      <Text style={styles.uploadActionText}>Camera</Text>
                    </TouchableOpacity>
                    <View style={styles.uploadDivider} />
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(false)}>
                      <Upload size={18} color="#A1A1AA" />
                      <Text style={styles.uploadActionText}>Upload</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.venueInput}>
              <MapPin size={18} color="#71717A" />
              <TextInput
                testID="venue-input"
                style={styles.venueTextInput}
                placeholder="Where are you? (Optional)"
                placeholderTextColor="#71717A"
                value={venueName}
                onChangeText={setVenueName}
              />
            </View>
            <Text style={styles.venueHint}>Restaurant or cafe name...</Text>

            <TouchableOpacity
              testID="analyze-button"
              style={[styles.analyzeBtn, !imageUri && styles.analyzeBtnDisabled]}
              onPress={analyzeWithAI}
              disabled={!imageUri}
              activeOpacity={0.8}
            >
              <Sparkles size={18} color="#FFFFFF" />
              <Text style={styles.analyzeBtnText}>Let AI Identify This Dish</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stage: Analyzing */}
        {stage === 'analyzing' && (
          <View style={styles.centeredContent}>
            {imageUri && (
              <View style={styles.analyzingImgWrap}>
                <Image source={{ uri: imageUri }} style={styles.analyzingImg} />
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator size="large" color="#FFFFFF" />
                </View>
              </View>
            )}
            <Text style={styles.centeredTitle}>AI is analyzing your photo...</Text>
            <Text style={styles.centeredSub}>Identifying dish, estimating nutrition, generating hashtags</Text>
          </View>
        )}

        {/* Stage: Preview */}
        {stage === 'preview' && cardData && (
          <View style={styles.previewSection}>
            <View style={styles.previewCard}>
              <Image source={{ uri: imageUri || '' }} style={styles.previewCardImg} />
              <View style={styles.aiBadge}>
                <Sparkles size={12} color="#FFFFFF" />
                <Text style={styles.aiBadgeText}>AI Validated</Text>
              </View>
              <View style={styles.previewDishName}>
                <Text style={styles.previewDishText}>{dishName}</Text>
                {venueName ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12} color="rgba(255,255,255,0.8)" />
                    <Text style={styles.previewVenueText}>{venueName}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.previewDetails}>
              <Text style={styles.detailLabel}>Description</Text>
              <Text style={styles.detailText}>{description}</Text>

              {(cuisine || vibe) && (
                <View style={styles.tagRow}>
                  {cuisine ? (
                    <View style={[styles.tag, { backgroundColor: '#FFF7ED' }]}>
                      <Text style={[styles.tagText, { color: '#EA580C' }]}>{cuisine}</Text>
                    </View>
                  ) : null}
                  {vibe ? (
                    <View style={[styles.tag, { backgroundColor: '#F3E8FF' }]}>
                      <Text style={[styles.tagText, { color: '#7C3AED' }]}>{vibe}</Text>
                    </View>
                  ) : null}
                </View>
              )}

              {cardData.macros && (
                <View style={styles.macrosBox}>
                  <Text style={styles.macrosLabel}>Estimated Nutrition</Text>
                  <View style={styles.macrosGrid}>
                    {[
                      { val: cardData.macros.estimated_calories, unit: 'kcal', color: '#18181B' },
                      { val: `${cardData.macros.protein_g}g`, unit: 'Protein', color: '#2563EB' },
                      { val: `${cardData.macros.carbs_g}g`, unit: 'Carbs', color: '#D97706' },
                      { val: `${cardData.macros.fat_g}g`, unit: 'Fat', color: '#DC2626' },
                    ].map((m, i) => (
                      <View key={i} style={styles.macroItem}>
                        <Text style={[styles.macroVal, { color: m.color }]}>{m.val}</Text>
                        <Text style={styles.macroUnit}>{m.unit}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Vibe selector */}
              <Text style={styles.detailLabel}>Vibe</Text>
              <View style={styles.vibeRow}>
                {vibeOptions.map(v => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.vibeChip, vibe === v && styles.vibeChipActive]}
                    onPress={() => setVibe(v)}
                  >
                    <Text style={[styles.vibeChipText, vibe === v && styles.vibeChipTextActive]}>{v}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {hashtags.length > 0 && (
                <>
                  <Text style={styles.detailLabel}>Hashtags</Text>
                  <View style={styles.tagRow}>
                    {hashtags.map((tag, i) => (
                      <View key={i} style={[styles.tag, { backgroundColor: '#EFF6FF' }]}>
                        <Text style={[styles.tagText, { color: '#2563EB' }]}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {caption ? (
                <View style={styles.captionBox}>
                  <Text style={styles.captionLabel}>Suggested Caption</Text>
                  <Text style={styles.captionText}>{caption}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.secondaryBtn} onPress={resetFlow}>
                <RefreshCw size={16} color="#52525B" />
                <Text style={styles.secondaryBtnText}>Start Over</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="publish-button" style={styles.publishBtn} onPress={publishCard}>
                <Send size={16} color="#FFFFFF" />
                <Text style={styles.publishBtnText}>Publish FoodCard</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Stage: Publishing */}
        {stage === 'publishing' && (
          <View style={styles.centeredContent}>
            <View style={[styles.iconCircle, { backgroundColor: PRIMARY }]}>
              <ActivityIndicator size="large" color="#FFFFFF" />
            </View>
            <Text style={styles.centeredTitle}>Publishing your FoodCard...</Text>
            <Text style={styles.centeredSub}>This will just take a moment</Text>
          </View>
        )}

        {/* Stage: Success */}
        {stage === 'success' && (
          <View style={styles.centeredContent}>
            <View style={[styles.iconCircle, { backgroundColor: '#22C55E' }]}>
              <Check size={40} color="#FFFFFF" />
            </View>
            <Text style={styles.centeredTitle}>FoodCard Published!</Text>
            <Text style={styles.centeredSub}>Your FoodCard is now live on your feed</Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => { resetFlow(); router.push('/(tabs)'); }}>
              <Text style={styles.primaryBtnText}>View Feed</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: DARK_BG },
  scrollContent: { paddingBottom: 32 },

  // Nav
  navBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12, backgroundColor: DARK_BG,
  },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  navLogoText: { fontSize: 20, fontWeight: '700' },
  phoneIcon: { padding: 4 },

  // Hero
  heroBanner: { height: 160, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },

  // Upload
  uploadSection: { padding: 16, marginTop: -40, gap: 12 },
  uploadArea: {
    borderRadius: 16, borderWidth: 2, borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)', overflow: 'hidden', backgroundColor: DARK_BG,
  },
  uploadAreaActive: { borderColor: PRIMARY, borderStyle: 'solid' },
  previewImg: { width: '100%', aspectRatio: 4 / 3 },
  removeImgBtn: {
    position: 'absolute', top: 12, right: 12,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  uploadPlaceholder: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  uploadIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: PRIMARY,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  uploadTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  uploadSub: { fontSize: 14, color: '#A1A1AA', textAlign: 'center', paddingHorizontal: 24 },
  uploadActions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  uploadActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  uploadActionText: { fontSize: 13, color: '#A1A1AA' },
  uploadDivider: { width: 1, height: 16, backgroundColor: 'rgba(255,255,255,0.2)' },

  venueInput: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12,
    paddingHorizontal: 16, height: 52,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  venueTextInput: { flex: 1, fontSize: 14, color: '#FFFFFF' },
  venueHint: { fontSize: 12, color: '#71717A', marginLeft: 4, marginTop: -4 },

  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 52, borderRadius: 26, backgroundColor: PRIMARY, marginTop: 8,
  },
  analyzeBtnDisabled: { opacity: 0.5 },
  analyzeBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },

  // Analyzing
  analyzingImgWrap: { width: 120, height: 120, borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  analyzingImg: { width: '100%', height: '100%' },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },

  // Preview
  previewSection: { padding: 16, gap: 12 },
  previewCard: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#27272A' },
  previewCardImg: { width: '100%', aspectRatio: 4 / 3 },
  aiBadge: {
    position: 'absolute', top: 12, left: 12,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#22C55E', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  aiBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  previewDishName: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  previewDishText: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  previewVenueText: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  previewDetails: {
    backgroundColor: '#27272A', borderRadius: 16,
    padding: 16, gap: 12,
  },
  detailLabel: { fontSize: 11, fontWeight: '500', color: '#A1A1AA', textTransform: 'uppercase' },
  detailText: { fontSize: 14, color: '#E4E4E7', lineHeight: 20 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  tagText: { fontSize: 12, fontWeight: '500' },

  macrosBox: {
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 12,
  },
  macrosLabel: { fontSize: 11, fontWeight: '500', color: '#A1A1AA', marginBottom: 8 },
  macrosGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  macroItem: { alignItems: 'center' },
  macroVal: { fontSize: 18, fontWeight: '700' },
  macroUnit: { fontSize: 11, color: '#A1A1AA' },

  vibeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vibeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  vibeChipActive: { backgroundColor: PRIMARY },
  vibeChipText: { fontSize: 13, color: '#A1A1AA' },
  vibeChipTextActive: { color: '#FFFFFF', fontWeight: '600' },

  captionBox: {
    backgroundColor: 'rgba(255,107,53,0.1)', borderRadius: 12, padding: 12,
  },
  captionLabel: { fontSize: 11, fontWeight: '500', color: PRIMARY, marginBottom: 4 },
  captionText: { fontSize: 13, color: '#E4E4E7', lineHeight: 18 },

  actionRow: { flexDirection: 'row', gap: 12 },
  secondaryBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 52, borderRadius: 26, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'transparent',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '600', color: '#A1A1AA' },
  publishBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 52, borderRadius: 26, backgroundColor: PRIMARY,
  },
  publishBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // Centered content
  centeredContent: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32, paddingVertical: 80,
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: PRIMARY,
    alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  centeredTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', marginBottom: 8 },
  centeredSub: { fontSize: 14, color: '#A1A1AA', textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  primaryBtn: {
    height: 52, borderRadius: 26, backgroundColor: PRIMARY,
    paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
