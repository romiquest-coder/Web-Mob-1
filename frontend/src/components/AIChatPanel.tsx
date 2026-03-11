import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Image, ActivityIndicator, KeyboardAvoidingView,
  Platform, Dimensions,
} from 'react-native';
import { Send, RefreshCw, MessageCircle, X } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { apiFetch } from '../utils/api';
import { FALLBACK_IMG } from '../constants/theme';

const { width: SCREEN_W } = Dimensions.get('window');
const PRIMARY = '#FF6B35';

const STARTER_PROMPTS = [
  'Best pizza near me under $20',
  'Romantic dinner for two',
  'Late-night ramen spots',
  'Healthy lunch options',
  'Best brunch in the city',
  'Street food worth trying',
];

type Message = {
  role: 'user' | 'assistant';
  text: string;
  results?: any[];
  suggestions?: string[];
};

export default function AIChatPanel({ location, onClose }: { location: string; onClose: () => void }) {
  const { colors, isDark } = useTheme();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', text: text.trim() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await apiFetch('/api/smart/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text.trim(), session_id: sessionId, location }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session_id) setSessionId(data.session_id);
        const aiMsg: Message = {
          role: 'assistant',
          text: data.message || 'Here are my recommendations:',
          results: data.results || [],
          suggestions: data.suggestions || [],
        };
        setMessages(prev => [...prev, aiMsg]);
      }
    } catch {} finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 200);
    }
  };

  const resetChat = () => {
    setMessages([]);
    setSessionId(null);
    setInput('');
  };

  const isEmpty = messages.length === 0;

  return (
    <KeyboardAvoidingView
      style={[s.container, { backgroundColor: isDark ? 'rgba(0,0,0,0.95)' : '#FFFFFF' }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[s.header, { borderBottomColor: colors.border }]}>
        <MessageCircle size={20} color={PRIMARY} />
        <Text style={[s.headerTitle, { color: colors.text }]}>Chat with AI</Text>
        <Text style={[s.headerLocation, { color: colors.textMuted }]}>📍 {location}</Text>
        <View style={{ flex: 1 }} />
        <TouchableOpacity onPress={resetChat} style={s.headerBtn}>
          <RefreshCw size={18} color={colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onClose} style={s.headerBtn}>
          <X size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView ref={scrollRef} style={s.messagesArea} contentContainerStyle={s.messagesContent} showsVerticalScrollIndicator={false}>
        {isEmpty ? (
          <View style={s.starterSection}>
            <Text style={[s.starterTitle, { color: colors.text }]}>What are you craving?</Text>
            <Text style={[s.starterSub, { color: colors.textMuted }]}>Ask me anything about food — I remember our conversation!</Text>
            <View style={s.starterGrid}>
              {STARTER_PROMPTS.map(prompt => (
                <TouchableOpacity key={prompt} style={[s.starterChip, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5', borderColor: colors.border }]} onPress={() => sendMessage(prompt)}>
                  <Text style={[s.starterChipText, { color: colors.text }]}>{prompt}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          messages.map((msg, i) => (
            <View key={i} style={msg.role === 'user' ? s.userMsgWrap : s.aiMsgWrap}>
              <View style={[msg.role === 'user' ? s.userBubble : s.aiBubble, { backgroundColor: msg.role === 'user' ? PRIMARY : (isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5') }]}>
                <Text style={[s.msgText, { color: msg.role === 'user' ? '#FFF' : colors.text }]}>{msg.text}</Text>
              </View>
              {/* Result cards */}
              {msg.results && msg.results.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.resultsScroll} contentContainerStyle={s.resultsContainer}>
                  {msg.results.map((r, j) => (
                    <View key={j} style={[s.resultCard, { backgroundColor: colors.card }]}>
                      <Image source={{ uri: r.image || FALLBACK_IMG }} style={s.resultImg} />
                      <View style={s.resultBody}>
                        <Text style={[s.resultName, { color: colors.text }]} numberOfLines={1}>{r.name}</Text>
                        <Text style={[s.resultVenue, { color: colors.textMuted }]} numberOfLines={1}>{r.venue_name}</Text>
                        {r.price && <Text style={[s.resultPrice, { color: PRIMARY }]}>{r.price} · {r.cuisine}</Text>}
                        {r.why_this && <Text style={[s.resultWhy, { color: colors.textSecondary }]} numberOfLines={2}>{r.why_this}</Text>}
                      </View>
                    </View>
                  ))}
                </ScrollView>
              )}
              {/* Suggestion chips */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <View style={s.suggestionsRow}>
                  {msg.suggestions.map((sug, k) => (
                    <TouchableOpacity key={k} style={[s.suggestionChip, { borderColor: PRIMARY }]} onPress={() => sendMessage(sug)}>
                      <Text style={[s.suggestionText, { color: PRIMARY }]}>{sug}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
        {loading && (
          <View style={s.aiMsgWrap}>
            <View style={[s.aiBubble, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5' }]}>
              <ActivityIndicator size="small" color={PRIMARY} />
              <Text style={[s.msgText, { color: colors.textMuted, marginLeft: 8 }]}>Thinking...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input */}
      <View style={[s.inputBar, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
        <TextInput
          style={[s.input, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5', color: colors.text }]}
          placeholder="Ask about food..."
          placeholderTextColor={colors.textMuted}
          value={input}
          onChangeText={setInput}
          onSubmitEditing={() => sendMessage(input)}
          returnKeyType="send"
          multiline={false}
        />
        <TouchableOpacity style={[s.sendBtn, !input.trim() && { opacity: 0.4 }]} onPress={() => sendMessage(input)} disabled={!input.trim() || loading}>
          <Send size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  headerLocation: { fontSize: 13 },
  headerBtn: { padding: 8 },
  messagesArea: { flex: 1 },
  messagesContent: { padding: 16, gap: 16 },
  starterSection: { alignItems: 'center', paddingVertical: 20 },
  starterTitle: { fontSize: 22, fontWeight: '800', marginBottom: 8 },
  starterSub: { fontSize: 14, textAlign: 'center', marginBottom: 20 },
  starterGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  starterChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1 },
  starterChipText: { fontSize: 14, fontWeight: '500' },
  userMsgWrap: { alignItems: 'flex-end' },
  aiMsgWrap: { alignItems: 'flex-start' },
  userBubble: { maxWidth: '80%', borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 16, paddingVertical: 10 },
  aiBubble: { maxWidth: '90%', borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
  msgText: { fontSize: 15, lineHeight: 22 },
  resultsScroll: { marginTop: 10 },
  resultsContainer: { gap: 10, paddingRight: 16 },
  resultCard: { width: SCREEN_W * 0.6, borderRadius: 16, overflow: 'hidden' },
  resultImg: { width: '100%', height: 100 },
  resultBody: { padding: 10, gap: 2 },
  resultName: { fontSize: 14, fontWeight: '700' },
  resultVenue: { fontSize: 12 },
  resultPrice: { fontSize: 12, fontWeight: '600' },
  resultWhy: { fontSize: 12, marginTop: 2, lineHeight: 16 },
  suggestionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  suggestionChip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  suggestionText: { fontSize: 13, fontWeight: '600' },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1 },
  input: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, fontSize: 15 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: PRIMARY, alignItems: 'center', justifyContent: 'center' },
});
