import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  ScrollView, TextInput, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Upload, MapPin, Sparkles, Send, RefreshCw, Check, Sun, Moon } from 'lucide-react-native';
import Svg, { Rect, Circle, Path, Ellipse } from 'react-native-svg';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { apiFetch } from '../../src/utils/api';

const PRIMARY = '#FF6B35';
const ACCENT = '#FFB347';
const GOLD = '#D4A84B';

type Stage = 'upload' | 'analyzing' | 'preview' | 'publishing' | 'success';

/* ── FoodQuest Logo SVG ── */
function FoodQuestLogo() {
  return (
    <Svg width={40} height={40} viewBox="0 0 100 100">
      <Rect x="5" y="5" width="90" height="90" rx="16" stroke={GOLD} strokeWidth="4" fill="none" />
      <Path d="M22 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Path d="M18 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M22 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Path d="M26 20V30" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="22" cy="30" rx="6" ry="3" stroke={GOLD} strokeWidth="1.5" fill="none" />
      <Path d="M78 20V45" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <Ellipse cx="78" cy="25" rx="5" ry="8" fill={GOLD} />
      <Circle cx="50" cy="50" r="22" stroke={GOLD} strokeWidth="3" fill="none" />
      <Circle cx="50" cy="50" r="18" fill="#1a1a3a" />
      <Path d="M38 45C42 42 48 40 55 42C60 44 65 50 62 58C58 64 48 66 42 62C36 58 35 50 38 45Z" fill="#D4A84B" opacity="0.6" />
      <Path d="M66 66L78 78" stroke={GOLD} strokeWidth="4" strokeLinecap="round" />
      <Path d="M85 75V90" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
      <Path d="M77.5 82.5H92.5" stroke={PRIMARY} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}

export default function CreateFoodCardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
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
    const { status } = useCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Please grant camera/gallery access'); return; }
    const fn = useCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await fn({ mediaTypes: ['images'], quality: 0.8, base64: true, allowsEditing: true, aspect: [4, 3] });
    if (!result.canceled && result.assets[0]) { setImageUri(result.assets[0].uri); setImageBase64(result.assets[0].base64 || null); }
  };

  const analyzeWithAI = async () => {
    if (!imageBase64) { Alert.alert('Error', 'Please select an image first'); return; }
    setStage('analyzing');
    try {
      const res = await apiFetch('/api/foodcard/analyze-gemini', { method: 'POST', body: JSON.stringify({ image_base64: imageBase64, location: 'New York', venue_name: venueName }) });
      if (!res.ok) throw new Error('Analysis failed');
      const data = await res.json();
      if (data.error && !data.dish_name) throw new Error(data.error);
      setCardData(data); setDishName(data.dish_name || ''); setDescription(data.description || ''); setCuisine(data.cuisine || ''); setVibe(data.vibe || ''); setHashtags(data.hashtags || ['#FoodQuest']); setCaption(data.suggested_caption || '');
      setStage('preview');
    } catch (e: any) { Alert.alert('Analysis Failed', 'Could not identify the dish. Try a clearer photo.'); setStage('upload'); }
  };

  const publishCard = async () => {
    if (!user) { router.push('/auth'); return; }
    setStage('publishing');
    try {
      const body: any = { dish_name: dishName, description, cuisine, venue_name: venueName, location: 'New York', vibe, hashtags: hashtags.join(',') };
      if (imageBase64) body.image_base64 = imageBase64;
      const res = await apiFetch('/api/foodcard/create', { method: 'POST', body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Failed to create');
      setStage('success');
    } catch (e: any) { Alert.alert('Publish Failed', e.message); setStage('preview'); }
  };

  const resetFlow = () => { setStage('upload'); setImageUri(null); setImageBase64(null); setCardData(null); setDishName(''); setDescription(''); setCuisine(''); setVibe(''); setHashtags([]); setCaption(''); };

  const vibeOptions = ['Comfort', 'Elegant', 'Casual', 'Healthy', 'Indulgent', 'Fresh', 'Rustic', 'Modern'];

  if (!user) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={styles.centeredContent}>
          <View style={styles.iconCircle}><Camera size={40} color="#FFFFFF" /></View>
          <Text style={[styles.centeredTitle, { color: colors.text }]}>Create a FoodCard</Text>
          <Text style={[styles.centeredSub, { color: colors.textMuted }]}>Sign in to snap food photos and let AI create beautiful FoodCards</Text>
          <TouchableOpacity testID="create-signin-btn" style={styles.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* TOP NAV */}
      <View style={[styles.navBar, { backgroundColor: colors.background }]}>
        <View style={styles.navLogoRow}>
          <FoodQuestLogo />
          <Text style={styles.navLogoText}><Text style={{ color: PRIMARY }}>Food</Text><Text style={{ color: ACCENT }}>Quest</Text></Text>
        </View>
        <TouchableOpacity style={styles.themeBtn} onPress={toggleTheme}>
          {isDark ? <Sun size={22} color={ACCENT} strokeWidth={2} /> : <Moon size={22} color="#18181B" strokeWidth={2} />}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 }]} showsVerticalScrollIndicator={false}>
        {/* HERO BANNER */}
        <View style={styles.heroBanner}>
          <Image source={{ uri: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=1200&q=80' }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.heroOverlay} />
        </View>

        {/* Stage: Upload */}
        {stage === 'upload' && (
          <View style={styles.uploadSection}>
            <TouchableOpacity testID="upload-area" style={[styles.uploadArea, { borderColor: imageUri ? PRIMARY : colors.border, backgroundColor: colors.card }, imageUri && styles.uploadAreaActive]} onPress={() => pickImage(false)} activeOpacity={0.8}>
              {imageUri ? (
                <View style={{ width: '100%' }}>
                  <Image source={{ uri: imageUri }} style={styles.previewImg} />
                  <TouchableOpacity style={styles.removeImgBtn} onPress={resetFlow}><Text style={{ color: '#FFF', fontSize: 20 }}>×</Text></TouchableOpacity>
                </View>
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <View style={styles.uploadIconCircle}><Camera size={36} color="#FFFFFF" /></View>
                  <Text style={[styles.uploadTitle, { color: colors.text }]}>Snap or Upload</Text>
                  <Text style={[styles.uploadSub, { color: colors.textMuted }]}>Take a photo of your food or choose from gallery</Text>
                  <View style={styles.uploadActions}>
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(true)}>
                      <Camera size={18} color={colors.textMuted} /><Text style={[styles.uploadActionText, { color: colors.textMuted }]}>Camera</Text>
                    </TouchableOpacity>
                    <View style={[styles.uploadDivider, { backgroundColor: colors.border }]} />
                    <TouchableOpacity style={styles.uploadActionBtn} onPress={() => pickImage(false)}>
                      <Upload size={18} color={colors.textMuted} /><Text style={[styles.uploadActionText, { color: colors.textMuted }]}>Upload</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </TouchableOpacity>

            <View style={[styles.venueInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MapPin size={18} color={colors.textMuted} />
              <TextInput testID="venue-input" style={[styles.venueTextInput, { color: colors.text }]} placeholder="Where are you? (Optional)" placeholderTextColor={colors.textMuted} value={venueName} onChangeText={setVenueName} />
            </View>
            <Text style={[styles.venueHint, { color: colors.textMuted }]}>Restaurant or cafe name...</Text>

            <TouchableOpacity testID="analyze-button" style={[styles.analyzeBtn, !imageUri && styles.analyzeBtnDisabled]} onPress={analyzeWithAI} disabled={!imageUri} activeOpacity={0.8}>
              <Sparkles size={18} color="#FFFFFF" strokeWidth={2.5} />
              <Text style={styles.analyzeBtnText}>Let AI Identify This Dish</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Stage: Analyzing */}
        {stage === 'analyzing' && (
          <View style={styles.centeredContent}>
            {imageUri && <View style={styles.analyzingImgWrap}><Image source={{ uri: imageUri }} style={styles.analyzingImg} /><View style={styles.analyzingOverlay}><ActivityIndicator size="large" color="#FFFFFF" /></View></View>}
            <Text style={[styles.centeredTitle, { color: colors.text }]}>AI is analyzing your photo...</Text>
            <Text style={[styles.centeredSub, { color: colors.textMuted }]}>Identifying dish, estimating nutrition, generating hashtags</Text>
          </View>
        )}

        {/* Stage: Preview */}
        {stage === 'preview' && cardData && (
          <View style={styles.previewSection}>
            <View style={[styles.previewCard, { backgroundColor: colors.card }]}>
              <Image source={{ uri: imageUri || '' }} style={styles.previewCardImg} />
              <View style={styles.aiBadge}><Sparkles size={12} color="#FFFFFF" /><Text style={styles.aiBadgeText}>AI Validated</Text></View>
              <View style={styles.previewDishName}>
                <Text style={styles.previewDishText}>{dishName}</Text>
                {venueName ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><MapPin size={12} color="rgba(255,255,255,0.8)" /><Text style={styles.previewVenueText}>{venueName}</Text></View> : null}
              </View>
            </View>

            <View style={[styles.previewDetails, { backgroundColor: colors.card }]}>
              <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Description</Text>
              <Text style={[styles.detailText, { color: colors.textSecondary }]}>{description}</Text>
              {(cuisine || vibe) && <View style={styles.tagRow}>{cuisine && <View style={[styles.tag, { backgroundColor: isDark ? '#3F2F1F' : '#FFF7ED' }]}><Text style={[styles.tagText, { color: '#EA580C' }]}>{cuisine}</Text></View>}{vibe && <View style={[styles.tag, { backgroundColor: isDark ? '#2F1F3F' : '#F3E8FF' }]}><Text style={[styles.tagText, { color: '#7C3AED' }]}>{vibe}</Text></View>}</View>}
              {cardData.macros && (
                <View style={[styles.macrosBox, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F4F4F5' }]}>
                  <Text style={[styles.macrosLabel, { color: colors.textMuted }]}>Estimated Nutrition</Text>
                  <View style={styles.macrosGrid}>
                    {[{ val: cardData.macros.estimated_calories, unit: 'kcal', color: colors.text }, { val: `${cardData.macros.protein_g}g`, unit: 'Protein', color: '#2563EB' }, { val: `${cardData.macros.carbs_g}g`, unit: 'Carbs', color: '#D97706' }, { val: `${cardData.macros.fat_g}g`, unit: 'Fat', color: '#DC2626' }].map((m, i) => <View key={i} style={styles.macroItem}><Text style={[styles.macroVal, { color: m.color }]}>{m.val}</Text><Text style={[styles.macroUnit, { color: colors.textMuted }]}>{m.unit}</Text></View>)}
                  </View>
                </View>
              )}
              <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Vibe</Text>
              <View style={styles.vibeRow}>
                {vibeOptions.map(v => <TouchableOpacity key={v} style={[styles.vibeChip, { backgroundColor: vibe === v ? PRIMARY : (isDark ? 'rgba(255,255,255,0.1)' : '#E4E4E7') }]} onPress={() => setVibe(v)}><Text style={[styles.vibeChipText, { color: vibe === v ? '#FFFFFF' : colors.textMuted }]}>{v}</Text></TouchableOpacity>)}
              </View>
              {hashtags.length > 0 && <><Text style={[styles.detailLabel, { color: colors.textMuted }]}>Hashtags</Text><View style={styles.tagRow}>{hashtags.map((tag, i) => <View key={i} style={[styles.tag, { backgroundColor: isDark ? '#1F2F3F' : '#EFF6FF' }]}><Text style={[styles.tagText, { color: '#2563EB' }]}>{tag}</Text></View>)}</View></>}
              {caption && <View style={[styles.captionBox, { backgroundColor: isDark ? 'rgba(255,107,53,0.15)' : 'rgba(255,107,53,0.1)' }]}><Text style={[styles.captionLabel, { color: PRIMARY }]}>Suggested Caption</Text><Text style={[styles.captionText, { color: colors.textSecondary }]}>{caption}</Text></View>}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={[styles.secondaryBtn, { borderColor: colors.border }]} onPress={resetFlow}><RefreshCw size={16} color={colors.textMuted} /><Text style={[styles.secondaryBtnText, { color: colors.textMuted }]}>Start Over</Text></TouchableOpacity>
              <TouchableOpacity testID="publish-button" style={styles.publishBtn} onPress={publishCard}><Send size={16} color="#FFFFFF" /><Text style={styles.publishBtnText}>Publish FoodCard</Text></TouchableOpacity>
            </View>
          </View>
        )}

        {/* Stage: Publishing */}
        {stage === 'publishing' && <View style={styles.centeredContent}><View style={[styles.iconCircle, { backgroundColor: PRIMARY }]}><ActivityIndicator size="large" color="#FFFFFF" /></View><Text style={[styles.centeredTitle, { color: colors.text }]}>Publishing your FoodCard...</Text><Text style={[styles.centeredSub, { color: colors.textMuted }]}>This will just take a moment</Text></View>}

        {/* Stage: Success */}
        {stage === 'success' && <View style={styles.centeredContent}><View style={[styles.iconCircle, { backgroundColor: '#22C55E' }]}><Check size={40} color="#FFFFFF" /></View><Text style={[styles.centeredTitle, { color: colors.text }]}>FoodCard Published!</Text><Text style={[styles.centeredSub, { color: colors.textMuted }]}>Your FoodCard is now live on your feed</Text><TouchableOpacity style={styles.primaryBtn} onPress={() => { resetFlow(); router.push('/(tabs)'); }}><Text style={styles.primaryBtnText}>View Feed</Text></TouchableOpacity></View>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {},
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  navLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  navLogoText: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  themeBtn: { padding: 8, borderRadius: 20 },
  heroBanner: { height: 160, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.3)' },
  uploadSection: { padding: 16, marginTop: -40, gap: 12 },
  uploadArea: { borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', overflow: 'hidden' },
  uploadAreaActive: { borderStyle: 'solid' },
  previewImg: { width: '100%', aspectRatio: 4 / 3 },
  removeImgBtn: { position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  uploadPlaceholder: { paddingVertical: 48, alignItems: 'center', gap: 8 },
  uploadIconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  uploadTitle: { fontSize: 20, fontWeight: '800' },
  uploadSub: { fontSize: 15, textAlign: 'center', paddingHorizontal: 24 },
  uploadActions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  uploadActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  uploadActionText: { fontSize: 14, fontWeight: '500' },
  uploadDivider: { width: 1, height: 16 },
  venueInput: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 16, height: 52, borderWidth: 1 },
  venueTextInput: { flex: 1, fontSize: 15, fontWeight: '500' },
  venueHint: { fontSize: 13, marginLeft: 4, marginTop: -4 },
  analyzeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 52, borderRadius: 26, backgroundColor: PRIMARY, marginTop: 8 },
  analyzeBtnDisabled: { opacity: 0.5 },
  analyzeBtnText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  analyzingImgWrap: { width: 120, height: 120, borderRadius: 16, overflow: 'hidden', marginBottom: 20 },
  analyzingImg: { width: '100%', height: '100%' },
  analyzingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  previewSection: { padding: 16, gap: 12 },
  previewCard: { borderRadius: 20, overflow: 'hidden' },
  previewCardImg: { width: '100%', aspectRatio: 4 / 3 },
  aiBadge: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#22C55E', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  aiBadgeText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  previewDishName: { position: 'absolute', bottom: 16, left: 16, right: 16 },
  previewDishText: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  previewVenueText: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  previewDetails: { borderRadius: 16, padding: 16, gap: 12 },
  detailLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  detailText: { fontSize: 15, lineHeight: 22 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  tagText: { fontSize: 13, fontWeight: '600' },
  macrosBox: { borderRadius: 12, padding: 12 },
  macrosLabel: { fontSize: 12, fontWeight: '600', marginBottom: 8 },
  macrosGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  macroItem: { alignItems: 'center' },
  macroVal: { fontSize: 20, fontWeight: '800' },
  macroUnit: { fontSize: 12 },
  vibeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vibeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  vibeChipText: { fontSize: 14, fontWeight: '600' },
  captionBox: { borderRadius: 12, padding: 12 },
  captionLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  captionText: { fontSize: 14, lineHeight: 20 },
  actionRow: { flexDirection: 'row', gap: 12 },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 52, borderRadius: 26, borderWidth: 1, backgroundColor: 'transparent' },
  secondaryBtnText: { fontSize: 15, fontWeight: '600' },
  publishBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 52, borderRadius: 26, backgroundColor: PRIMARY },
  publishBtnText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  centeredContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, paddingVertical: 80 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  centeredTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  centeredSub: { fontSize: 15, textAlign: 'center', marginBottom: 20, lineHeight: 22 },
  primaryBtn: { height: 52, borderRadius: 26, backgroundColor: PRIMARY, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
});
