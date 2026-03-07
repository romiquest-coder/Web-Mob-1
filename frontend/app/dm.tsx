import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity,
  ActivityIndicator, KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { apiFetch } from '../src/utils/api';
import { COLORS, SPACING, RADIUS, FONT } from '../src/constants/theme';

type Conversation = { user_id: string; name: string; picture?: string; last_message?: string; unread_count?: number; updated_at?: string };
type Message = { message_id: string; sender_id: string; content: string; created_at: string; read: boolean };

export default function DMScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userId?: string; userName?: string }>();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const [view, setView] = useState<'list' | 'chat'>(params.userId ? 'chat' : 'list');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatUser, setChatUser] = useState<{ id: string; name: string }>({
    id: params.userId || '', name: params.userName || '',
  });
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!user) return;
    if (view === 'list') fetchConversations();
    else if (chatUser.id) fetchMessages(chatUser.id);
  }, [user, view, chatUser.id]);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/dm/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch {} finally { setLoading(false); }
  };

  const fetchMessages = async (otherUserId: string) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/dm/messages/${otherUserId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        apiFetch(`/api/dm/read/${otherUserId}`, { method: 'PUT' });
      }
    } catch {} finally { setLoading(false); }
  };

  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await apiFetch('/api/dm/send', {
        method: 'POST',
        body: JSON.stringify({ to_user_id: chatUser.id, content: text.trim() }),
      });
      if (res.ok) {
        setText('');
        fetchMessages(chatUser.id);
      }
    } catch {} finally { setSending(false); }
  };

  const openChat = (conv: Conversation) => {
    setChatUser({ id: conv.user_id, name: conv.name });
    setView('chat');
  };

  if (!user) {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]}>
        <View style={s.centered}>
          <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
          <Text style={[s.emptyTitle, { color: colors.textMuted }]}>Sign in to use DMs</Text>
          <TouchableOpacity style={s.primaryBtn} onPress={() => router.push('/auth')}>
            <Text style={s.primaryBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Chat view
  if (view === 'chat') {
    return (
      <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
        <View style={[s.chatHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => setView('list')} style={s.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={[s.chatHeaderName, { color: colors.text }]} numberOfLines={1}>{chatUser.name}</Text>
          <View style={{ width: 32 }} />
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          {loading ? (
            <View style={s.centered}><ActivityIndicator color={COLORS.primary} /></View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item, i) => item.message_id || `msg-${i}`}
              contentContainerStyle={s.messagesList}
              onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
              renderItem={({ item }) => {
                const isMe = item.sender_id === user.user_id;
                return (
                  <View style={[s.msgRow, isMe && s.msgRowMe]}>
                    <View style={[s.msgBubble, isMe ? s.msgBubbleMe : [s.msgBubbleOther, { backgroundColor: colors.card }]]}>
                      <Text style={[s.msgText, { color: isMe ? '#FFFFFF' : colors.text }]}>{item.content}</Text>
                      <Text style={[s.msgTime, { color: isMe ? 'rgba(255,255,255,0.6)' : colors.textMuted }]}>
                        {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={s.centered}>
                  <Ionicons name="chatbubble-outline" size={40} color={colors.textMuted} />
                  <Text style={[s.emptyTitle, { color: colors.textMuted }]}>Start a conversation</Text>
                </View>
              }
            />
          )}

          <View style={[s.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            <TextInput
              testID="dm-input"
              style={[s.msgInput, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F4F4F5', color: colors.text }]}
              placeholder="Type a message..."
              placeholderTextColor={colors.textMuted}
              value={text}
              onChangeText={setText}
              multiline
            />
            <TouchableOpacity
              testID="dm-send-btn"
              style={[s.sendBtn, !text.trim() && { opacity: 0.4 }]}
              onPress={sendMessage}
              disabled={!text.trim() || sending}
            >
              {sending ? <ActivityIndicator size="small" color="#FFFFFF" /> : (
                <Ionicons name="send" size={18} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // Conversations list
  return (
    <SafeAreaView style={[s.safe, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[s.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[s.headerTitle, { color: colors.text }]}>Messages</Text>
        <View style={{ width: 32 }} />
      </View>

      {loading ? (
        <View style={s.centered}><ActivityIndicator color={COLORS.primary} /></View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.user_id}
          contentContainerStyle={s.convList}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`conv-${item.user_id}`}
              style={[s.convCard, { backgroundColor: colors.card }]}
              onPress={() => openChat(item)}
              activeOpacity={0.7}
            >
              {item.picture ? (
                <Image source={{ uri: item.picture }} style={s.convAvatar} />
              ) : (
                <View style={s.convAvatarFallback}>
                  <Text style={s.convAvatarText}>{(item.name || 'U')[0]}</Text>
                </View>
              )}
              <View style={s.convBody}>
                <Text style={[s.convName, { color: colors.text }]} numberOfLines={1}>{item.name}</Text>
                <Text style={[s.convLastMsg, { color: colors.textMuted }]} numberOfLines={1}>{item.last_message || 'No messages yet'}</Text>
              </View>
              {(item.unread_count || 0) > 0 && (
                <View style={s.unreadBadge}>
                  <Text style={s.unreadText}>{item.unread_count}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={s.centered}>
              <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
              <Text style={[s.emptyTitle, { color: colors.textMuted }]}>No conversations yet</Text>
              <Text style={[s.emptySub, { color: colors.textMuted }]}>Start a conversation by visiting a user's profile</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  chatHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  chatHeaderName: { fontSize: 18, fontWeight: '800', flex: 1, textAlign: 'center' },
  backBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl, gap: SPACING.md },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, textAlign: 'center' },
  primaryBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.xl, paddingVertical: 14,
  },
  primaryBtnText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },

  convList: { padding: SPACING.md, gap: SPACING.sm },
  convCard: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderRadius: 20, padding: SPACING.md,
  },
  convAvatar: { width: 48, height: 48, borderRadius: RADIUS.full },
  convAvatarFallback: {
    width: 48, height: 48, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  convAvatarText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  convBody: { flex: 1 },
  convName: { fontSize: 15, fontWeight: '700' },
  convLastMsg: { fontSize: 13, marginTop: 2 },
  unreadBadge: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  unreadText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },

  messagesList: { padding: SPACING.md, paddingBottom: SPACING.xxl },
  msgRow: { marginBottom: SPACING.sm },
  msgRowMe: { alignItems: 'flex-end' },
  msgBubble: { maxWidth: '80%', borderRadius: RADIUS.xl, padding: SPACING.md },
  msgBubbleMe: { backgroundColor: COLORS.primary, borderBottomRightRadius: 4 },
  msgBubbleOther: { borderBottomLeftRadius: 4 },
  msgText: { fontSize: 15, lineHeight: 20 },
  msgTime: { fontSize: 10, marginTop: 4, alignSelf: 'flex-end' },

  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: SPACING.sm,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderTopWidth: 1,
  },
  msgInput: {
    flex: 1, borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md, paddingVertical: 10, maxHeight: 100,
    fontSize: 15,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
});
