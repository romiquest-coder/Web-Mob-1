import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Dimensions, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Plus, Send, Sparkles, X, MessageCircle, Clock } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors, FALLBACK_IMG } from '../src/constants/theme';

const { width: W } = Dimensions.get('window');

const SUGGESTIONS = [
  'Best pizza near me under $20', 'Romantic dinner for two',
  'Quick healthy lunch', 'Late-night street food',
  'Vegan brunch spots', "Show me something I've never tried",
  'Family dinner, kid-friendly', 'Comfort food for a rainy day',
];

type Msg = { role: 'user' | 'assistant'; text: string; results?: any[]; suggestions?: string[] };

export default function AIChatScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => { fetchSessions(); }, []);

  const fetchSessions = async () => {
    try { const r = await apiFetch('/api/chat/sessions'); if (r.ok) setSessions((await r.json()).sessions || []); } catch {}
  };

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages(prev => [...prev, { role: 'user', text: text.trim() }]);
    setInput('');
    setLoading(true);
    try {
      const r = await apiFetch('/api/chat/chat', { method: 'POST', body: JSON.stringify({ message: text.trim(), session_id: sessionId, location: 'New York' }) });
      if (r.ok) {
        const d = await r.json();
        if (d.session_id) setSessionId(d.session_id);
        setMessages(prev => [...prev, { role: 'assistant', text: d.message || '', results: d.results || [], suggestions: d.suggestions || [] }]);
      }
    } catch {} finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
    }
  };

  const newChat = () => { setMessages([]); setSessionId(null); fetchSessions(); };

  const isEmpty = messages.length === 0;

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      {/* Header */}
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Sparkles size={18} color={C.primary} />
        <Text style={[s.headerTitle, { color: tc.text }]}>AI Food Discovery</Text>
        <View style={[s.badge, { backgroundColor: isDark ? C.darkElevated : '#F3F4F6' }]}><Text style={{ fontSize: 11, color: tc.textMuted }}>Multi-turn</Text></View>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={() => router.back()}><X size={22} color={tc.textMuted} /></TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView ref={scrollRef} style={s.body} contentContainerStyle={s.bodyContent}>
        {isEmpty ? (
          <View style={s.emptyState}>
            <LinearGradient colors={C.gradient} style={s.emptyIcon}><Sparkles size={32} color="#FFF" /></LinearGradient>
            <Text style={[s.emptyTitle, { color: tc.text }]}>What are you craving?</Text>
            <Text style={[s.emptySub, { color: tc.textMuted }]}>I'll find the best picks for you. Refine as we go — I remember everything.</Text>
            <View style={s.sugGrid}>
              {SUGGESTIONS.map(sug => (
                <TouchableOpacity key={sug} style={[s.sugCard, { backgroundColor: tc.surface, borderColor: isDark ? tc.borderSubtle : '#E5E7EB' }]} onPress={() => send(sug)}>
                  <Text style={[s.sugText, { color: tc.text }]}>{sug}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          messages.map((msg, i) => (
            <View key={i} style={msg.role === 'user' ? s.userWrap : s.aiWrap}>
              <View style={[msg.role === 'user' ? s.userBubble : s.aiBubble, { backgroundColor: msg.role === 'user' ? 'rgba(255,107,53,0.1)' : tc.surface }]}>
                <Text style={[s.msgText, { color: tc.text }]}>{msg.text}</Text>
              </View>
              {msg.results && msg.results.length > 0 && (
                <FlatList data={msg.results} horizontal showsHorizontalScrollIndicator={false}
                  keyExtractor={(_, j) => `r-${i}-${j}`} contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
                  renderItem={({ item: r }) => (
                    <View style={[s.resultCard, { backgroundColor: tc.card }]}>
                      <Image source={{ uri: r.image || FALLBACK_IMG }} style={s.resultImg} />
                      <View style={s.resultBody}>
                        <Text style={[s.resultName, { color: tc.text }]} numberOfLines={1}>{r.name}</Text>
                        <Text style={{ color: tc.textMuted, fontSize: 12 }} numberOfLines={1}>{r.venue_name}</Text>
                        {r.price && <Text style={{ color: C.primary, fontSize: 12, fontWeight: '600' }}>{r.price} · {r.cuisine}</Text>}
                      </View>
                    </View>
                  )}
                />
              )}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <View style={s.sugChips}>{msg.suggestions.map((sug, k) => (
                  <TouchableOpacity key={k} style={[s.sugChip, { borderColor: C.primary }]} onPress={() => send(sug)}>
                    <Text style={{ color: C.primary, fontSize: 13, fontWeight: '600' }}>{sug}</Text>
                  </TouchableOpacity>
                ))}</View>
              )}
            </View>
          ))
        )}
        {loading && <View style={s.aiWrap}><View style={[s.aiBubble, { backgroundColor: tc.surface, flexDirection: 'row', gap: 8 }]}><ActivityIndicator size="small" color={C.primary} /><Text style={{ color: tc.textMuted }}>Thinking...</Text></View></View>}
      </ScrollView>

      {/* Input */}
      <View style={[s.inputBar, { backgroundColor: tc.navBg, borderTopColor: tc.border }]}>
        <TextInput style={[s.input, { backgroundColor: tc.inputBg, color: tc.text, borderColor: tc.inputBorder }]} placeholder="What are you craving?" placeholderTextColor={tc.textMuted} value={input} onChangeText={setInput} onSubmitEditing={() => send(input)} returnKeyType="send" />
        <TouchableOpacity onPress={() => send(input)} disabled={!input.trim() || loading}>
          <LinearGradient colors={C.gradient} style={[s.sendBtn, !input.trim() && { opacity: 0.4 }]}><Send size={18} color="#FFF" /></LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  body: { flex: 1 },
  bodyContent: { padding: 16, gap: 16 },
  emptyState: { alignItems: 'center', paddingTop: 40, gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 24, fontWeight: '800' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 22, maxWidth: 300 },
  sugGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 16 },
  sugCard: { width: (W - 56) / 2, padding: 14, borderRadius: 12, borderWidth: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  sugText: { fontSize: 14, fontWeight: '500' },
  userWrap: { alignItems: 'flex-end' },
  aiWrap: { alignItems: 'flex-start' },
  userBubble: { maxWidth: '80%', borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 16, paddingVertical: 10 },
  aiBubble: { maxWidth: '90%', borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 10 },
  msgText: { fontSize: 15, lineHeight: 22 },
  resultCard: { width: W * 0.55, borderRadius: 12, overflow: 'hidden' },
  resultImg: { width: '100%', height: 90 },
  resultBody: { padding: 8, gap: 2 },
  resultName: { fontSize: 14, fontWeight: '700' },
  sugChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  sugChip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1 },
  input: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, fontSize: 15, borderWidth: 1 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
