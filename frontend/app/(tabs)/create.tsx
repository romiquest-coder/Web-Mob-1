import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, TextInput, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../src/contexts/AuthContext';
import { apiFetch } from '../../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT, API_URL } from '../../src/constants/theme';

type Stage = 'upload' | 'analyzing' | 'preview' | 'publishing' | 'success';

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
            <Ionicons name="camera" size={40} color={COLORS.white} />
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
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={20} color={COLORS.accent} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Create FoodCard</Text>
            <Text style={styles.headerSub}>Snap → AI Magic → Share</Text>
          </View>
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
                    <Ionicons name="close" size={20} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <View style={styles.uploadIconCircle}>
                    <Ionicons name="camera" size={36} color={COLORS.white} />
                  </View>
                  <Text style={styles.uploadTitle}>Snap or Upload</Text>
                  <Text style={styles.uploadSub}>Take a photo of your food or choose from gallery</Text>
                  <View style={styles.uploadActions}>
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(true)}>
                      <Ionicons name="camera-outline" size={18} color={COLORS.gray500} />
                      <Text style={styles.uploadActionText}>Camera</Text>
                    </TouchableOpacity>
                    <View style={styles.uploadDivider} />
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(false)}>
                      <Ionicons name="image-outline" size={18} color={COLORS.gray500} />
                      <Text style={styles.uploadActionText}>Gallery</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.venueInput}>
              <Ionicons name="storefront-outline" size={18} color={COLORS.gray400} />
              <TextInput
                testID="venue-input"
                style={styles.venueTextInput}
                placeholder="Where are you? (Optional)"
                placeholderTextColor={COLORS.gray400}
                value={venueName}
                onChangeText={setVenueName}
              />
            </View>

            <TouchableOpacity
              testID="analyze-button"
              style={[styles.analyzeBtn, !imageUri && styles.analyzeBtnDisabled]}
              onPress={analyzeWithAI}
              disabled={!imageUri}
              activeOpacity={0.8}
            >
              <Ionicons name="sparkles" size={18} color={COLORS.white} />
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
                  <ActivityIndicator size="large" color={COLORS.white} />
                </View>
              </View>
            )}
            <Text style={styles.centeredTitle}>AI is analyzing your photo...</Text>
            <Text style={styles.centeredSub}>Identifying dish, estimating nutrition, generating hashtags</Text>
            <View style={styles.analyzingIcons}>
              <Ionicons name="restaurant-outline" size={18} color={COLORS.gray400} />
              <Ionicons name="flame-outline" size={18} color={COLORS.gray400} />
              <Ionicons name="pricetag-outline" size={18} color={COLORS.gray400} />
            </View>
          </View>
        )}

        {/* Stage: Preview */}
        {stage === 'preview' && cardData && (
          <View style={styles.previewSection}>
            <View style={styles.previewCard}>
              <Image source={{ uri: imageUri || '' }} style={styles.previewCardImg} />
              <View style={styles.previewImgOverlay} />
              <View style={styles.aiBadge}>
                <Ionicons name="flash" size={12} color={COLORS.white} />
                <Text style={styles.aiBadgeText}>AI Validated</Text>
              </View>
              <View style={styles.previewDishName}>
                <Text style={styles.previewDishText}>{dishName}</Text>
                {venueName ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="storefront-outline" size={12} color="rgba(255,255,255,0.8)" />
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
                      { val: cardData.macros.estimated_calories, unit: 'kcal', color: COLORS.gray900 },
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
                <Ionicons name="refresh" size={16} color={COLORS.gray600} />
                <Text style={styles.secondaryBtnText}>Start Over</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="publish-button" style={styles.publishBtn} onPress={publishCard}>
                <Ionicons name="send" size={16} color={COLORS.white} />
                <Text style={styles.publishBtnText}>Publish FoodCard</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Stage: Publishing */}
        {stage === 'publishing' && (
          <View style={styles.centeredContent}>
            <View style={[styles.iconCircle, { backgroundColor: COLORS.primary }]}>
              <ActivityIndicator size="large" color={COLORS.white} />
            </View>
            <Text style={styles.centeredTitle}>Publishing your FoodCard...</Text>
            <Text style={styles.centeredSub}>This will just take a moment</Text>
          </View>
        )}

        {/* Stage: Success */}
        {stage === 'success' && (
          <View style={styles.centeredContent}>
            <View style={[styles.iconCircle, { backgroundColor: COLORS.success }]}>
              <Ionicons name="checkmark" size={40} color={COLORS.white} />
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
  safe: { flex: 1, backgroundColor: COLORS.gray50 },
  scrollContent: { paddingBottom: SPACING.xxl },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.gray100,
  },
  headerIcon: {
    width: 40, height: 40, borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(244,196,48,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, ...FONT.bold, color: COLORS.gray900 },
  headerSub: { fontSize: 13, color: COLORS.gray500 },

  // Upload
  uploadSection: { padding: SPACING.md, gap: SPACING.md },
  uploadArea: {
    borderRadius: RADIUS.xxl, borderWidth: 2, borderStyle: 'dashed',
    borderColor: COLORS.gray300, overflow: 'hidden', backgroundColor: COLORS.white,
  },
  uploadAreaActive: { borderColor: COLORS.primary, borderStyle: 'solid' },
  previewImg: { width: '100%', aspectRatio: 4 / 3 },
  removeImgBtn: {
    position: 'absolute', top: 12, right: 12,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
  },
  uploadPlaceholder: { paddingVertical: 48, alignItems: 'center', gap: SPACING.sm },
  uploadIconCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  uploadTitle: { fontSize: 18, ...FONT.bold, color: COLORS.gray900 },
  uploadSub: { fontSize: 14, color: COLORS.gray500, textAlign: 'center', paddingHorizontal: SPACING.xl },
  uploadActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginTop: SPACING.md },
  uploadActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  uploadActionText: { fontSize: 13, color: COLORS.gray500 },
  uploadDivider: { width: 1, height: 16, backgroundColor: COLORS.gray300 },

  venueInput: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md, height: 52,
    borderWidth: 1, borderColor: COLORS.gray200,
  },
  venueTextInput: { flex: 1, fontSize: 14, color: COLORS.gray900 },

  analyzeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    height: 56, borderRadius: RADIUS.xl, backgroundColor: COLORS.primary,
  },
  analyzeBtnDisabled: { opacity: 0.5 },
  analyzeBtnText: { fontSize: 16, ...FONT.bold, color: COLORS.white },

  // Analyzing
  analyzingImgWrap: { width: 120, height: 120, borderRadius: RADIUS.xl, overflow: 'hidden', marginBottom: SPACING.lg },
  analyzingImg: { width: '100%', height: '100%' },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center',
  },
  analyzingIcons: { flexDirection: 'row', gap: SPACING.lg, marginTop: SPACING.md },

  // Preview
  previewSection: { padding: SPACING.md, gap: SPACING.md },
  previewCard: { borderRadius: RADIUS.xxl, overflow: 'hidden', backgroundColor: COLORS.white },
  previewCardImg: { width: '100%', aspectRatio: 4 / 3 },
  previewImgOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 100,
    backgroundColor: 'rgba(0,0,0,0.01)',
  },
  aiBadge: {
    position: 'absolute', top: 12, left: 12,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.success, borderRadius: RADIUS.full,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  aiBadgeText: { fontSize: 11, ...FONT.bold, color: COLORS.white },
  previewDishName: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  previewDishText: { fontSize: 22, ...FONT.bold, color: COLORS.white },
  previewVenueText: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  previewDetails: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl,
    padding: SPACING.md, gap: SPACING.md,
  },
  detailLabel: { fontSize: 11, ...FONT.medium, color: COLORS.gray500, textTransform: 'uppercase' },
  detailText: { fontSize: 14, color: COLORS.gray700, lineHeight: 20 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.full },
  tagText: { fontSize: 12, ...FONT.medium },

  macrosBox: {
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.lg, padding: SPACING.md,
  },
  macrosLabel: { fontSize: 11, ...FONT.medium, color: COLORS.gray500, marginBottom: 8 },
  macrosGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  macroItem: { alignItems: 'center' },
  macroVal: { fontSize: 18, ...FONT.bold },
  macroUnit: { fontSize: 11, color: COLORS.gray500 },

  vibeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vibeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.full,
    backgroundColor: COLORS.gray100,
  },
  vibeChipActive: { backgroundColor: COLORS.primary },
  vibeChipText: { fontSize: 13, color: COLORS.gray600 },
  vibeChipTextActive: { color: COLORS.white, ...FONT.semibold },

  captionBox: {
    backgroundColor: '#FFF5F0', borderRadius: RADIUS.lg, padding: SPACING.md,
  },
  captionLabel: { fontSize: 11, ...FONT.medium, color: COLORS.primary, marginBottom: 4 },
  captionText: { fontSize: 13, color: COLORS.gray700, lineHeight: 18 },

  actionRow: { flexDirection: 'row', gap: SPACING.md },
  secondaryBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 52, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.gray200,
    backgroundColor: COLORS.white,
  },
  secondaryBtnText: { fontSize: 14, ...FONT.semibold, color: COLORS.gray600 },
  publishBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    height: 52, borderRadius: RADIUS.xl, backgroundColor: COLORS.primary,
  },
  publishBtnText: { fontSize: 14, ...FONT.bold, color: COLORS.white },

  // Centered content (auth gate, success, analyzing)
  centeredContent: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.xxl * 2,
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.lg,
  },
  centeredTitle: { fontSize: 20, ...FONT.bold, color: COLORS.gray900, textAlign: 'center', marginBottom: SPACING.sm },
  centeredSub: { fontSize: 14, color: COLORS.gray500, textAlign: 'center', marginBottom: SPACING.lg, lineHeight: 20 },
  primaryBtn: {
    height: 52, borderRadius: RADIUS.xl, backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl, alignItems: 'center', justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 16, ...FONT.bold, color: COLORS.white },
});
