import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, FlatList, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Send } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { useAuth } from '../src/contexts/AuthContext';
import { apiFetch } from '../src/utils/api';
import { C, themeColors } from '../src/constants/theme';

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const tc = themeColors(isDark);
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const flatRef = useRef<FlatList>(null);

  useEffect(() => { fetchConvos(); }, []);

  const fetchConvos = async () => {
    setLoading(true);
    try { const r = await apiFetch('/api/dm/conversations'); if (r.ok) setConversations((await r.json()).conversations || []); } catch {} finally { setLoading(false); }
  };

  const openChat = async (convo: any) => {
    setSelectedUser(convo);
    try { const r = await apiFetch(`/api/dm/messages/${convo.other_user_id || convo.user_id}`); if (r.ok) setMessages((await r.json()).messages || []); } catch {}
  };

  const sendMsg = async () => {
    if (!input.trim() || !selectedUser) return;
    try {
      await apiFetch('/api/dm/send', { method: 'POST', body: JSON.stringify({ to_user_id: selectedUser.other_user_id || selectedUser.user_id, message: input.trim() }) });
      setInput('');
      openChat(selectedUser);
    } catch {}
  };

  if (selectedUser) return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[s.header, { borderBottomColor: tc.border }]}>
          <TouchableOpacity onPress={() => setSelectedUser(null)}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
          <View style={s.chatAvatar}><Text style={s.chatAvatarText}>{(selectedUser.name || 'U')[0]}</Text></View>
          <Text style={[s.headerTitle, { color: tc.text }]}>{selectedUser.name || 'User'}</Text>
        </View>
        <FlatList ref={flatRef} data={messages} keyExtractor={(m, i) => m.message_id || `m-${i}`} inverted={false}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          renderItem={({ item: m }) => (
            <View style={[m.sender_id === user?.user_id ? s.myMsg : s.theirMsg]}>
              <View style={[s.msgBubble, { backgroundColor: m.sender_id === user?.user_id ? 'rgba(255,107,53,0.1)' : tc.surface }]}>
                <Text style={[{ fontSize: 15, lineHeight: 22 }, { color: tc.text }]}>{m.message || m.text}</Text>
              </View>
            </View>
          )}
        />
        <View style={[s.inputBar, { backgroundColor: tc.navBg, borderTopColor: tc.border }]}>
          <TextInput style={[s.input, { backgroundColor: tc.inputBg, color: tc.text, borderColor: tc.inputBorder }]} placeholder="Type a message..." placeholderTextColor={tc.textMuted} value={input} onChangeText={setInput} onSubmitEditing={sendMsg} />
          <TouchableOpacity onPress={sendMsg}><LinearGradient colors={C.gradient} style={s.sendBtn}><Send size={18} color="#FFF" /></LinearGradient></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: tc.bg }]} edges={['top']}>
      <View style={[s.header, { borderBottomColor: tc.border }]}>
        <TouchableOpacity onPress={() => router.back()}><ArrowLeft size={22} color={tc.text} /></TouchableOpacity>
        <Text style={[s.headerTitle, { color: tc.text }]}>Messages</Text>
      </View>
      {loading ? <ActivityIndicator size="large" color={C.primary} style={{ paddingVertical: 60 }} /> : (
        <FlatList data={conversations} keyExtractor={(c, i) => c.conversation_id || `cv-${i}`}
          contentContainerStyle={{ paddingBottom: 100 }}
          renderItem={({ item: c }) => (
            <TouchableOpacity style={[s.convoRow, { borderBottomColor: tc.borderSubtle }]} onPress={() => openChat(c)}>
              <View style={s.convoAvatar}><Text style={s.convoAvatarText}>{(c.name || 'U')[0]}</Text></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.convoName, { color: tc.text }]}>{c.name || 'User'}</Text>
                <Text style={{ color: tc.textMuted, fontSize: 13 }} numberOfLines={1}>{c.last_message || ''}</Text>
              </View>
              <Text style={{ color: tc.textMuted, fontSize: 11 }}>{c.timestamp || ''}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<View style={{ alignItems: 'center', paddingVertical: 60 }}><Text style={{ color: tc.textMuted, fontSize: 15 }}>No conversations yet</Text></View>}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  convoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  convoAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  convoAvatarText: { fontSize: 20, fontWeight: '700', color: '#FFF' },
  convoName: { fontSize: 16, fontWeight: '600' },
  chatAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  chatAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
  myMsg: { alignItems: 'flex-end' },
  theirMsg: { alignItems: 'flex-start' },
  msgBubble: { maxWidth: '80%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1 },
  input: { flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, fontSize: 15, borderWidth: 1 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
