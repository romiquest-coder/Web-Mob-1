import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { Trophy, Check, Plus, Sparkles, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { apiFetch } from '../utils/api';

const PRIMARY = '#FF6B35';

type CollectionSet = {
  set_id: string; title: string; emoji: string; description: string;
  cuisine: string; location: string; difficulty: string;
  cards_needed: number; card_names: string[];
  reward_badge: string; reward_points: number;
  collected: string[]; collected_count: number; completed: boolean;
};

function SetCard({ set, onCollect }: { set: CollectionSet; onCollect: (setId: string, cardName: string) => void }) {
  const { colors, isDark } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const progress = set.collected_count / set.cards_needed;

  return (
    <View style={[s.setCard, { backgroundColor: colors.card }]}>
      <TouchableOpacity style={s.setHeader} onPress={() => setExpanded(!expanded)} activeOpacity={0.7}>
        <Text style={s.setEmoji}>{set.emoji}</Text>
        <View style={s.setInfo}>
          <Text style={[s.setTitle, { color: colors.text }]}>{set.title}</Text>
          <Text style={[s.setMeta, { color: colors.textMuted }]}>{set.cuisine} · {set.location} · {set.difficulty}</Text>
          {/* Progress bar */}
          <View style={[s.progressBg, { backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#E4E4E7' }]}>
            <View style={[s.progressFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: set.completed ? '#22C55E' : PRIMARY }]} />
          </View>
          <Text style={[s.progressText, { color: colors.textMuted }]}>{set.collected_count}/{set.cards_needed} collected</Text>
        </View>
        {set.completed ? (
          <View style={s.completeBadge}><Trophy size={16} color="#FFF" /><Text style={s.completeText}>Done</Text></View>
        ) : (
          expanded ? <ChevronUp size={20} color={colors.textMuted} /> : <ChevronDown size={20} color={colors.textMuted} />
        )}
      </TouchableOpacity>

      {/* Reward preview */}
      <View style={[s.rewardRow, { backgroundColor: isDark ? 'rgba(255,107,53,0.1)' : '#FFF7ED' }]}>
        <Trophy size={14} color={PRIMARY} />
        <Text style={[s.rewardText, { color: PRIMARY }]}>{set.reward_badge} · +{set.reward_points} pts</Text>
      </View>

      {/* Expanded: individual cards */}
      {expanded && (
        <View style={s.cardsSection}>
          {set.card_names.map((name, i) => {
            const isCollected = set.collected.includes(name);
            return (
              <View key={i} style={[s.cardItem, { borderColor: colors.border }]}>
                <View style={[s.cardDot, { backgroundColor: isCollected ? '#22C55E' : colors.border }]}>
                  {isCollected && <Check size={12} color="#FFF" />}
                </View>
                <Text style={[s.cardName, { color: isCollected ? colors.textMuted : colors.text }, isCollected && s.cardNameCollected]}>{name}</Text>
                {!isCollected && !set.completed && (
                  <TouchableOpacity style={s.collectBtn} onPress={() => onCollect(set.set_id, name)}>
                    <Text style={s.collectBtnText}>Collect</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default function CollectionSets() {
  const { colors, isDark } = useTheme();
  const [sets, setSets] = useState<CollectionSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [customTheme, setCustomTheme] = useState('');

  useEffect(() => { fetchSets(); }, []);

  const fetchSets = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/collection-sets/featured');
      if (res.ok) {
        const data = await res.json();
        setSets(data.sets || []);
      }
    } catch {} finally { setLoading(false); }
  };

  const handleCollect = async (setId: string, cardName: string) => {
    try {
      const res = await apiFetch(`/api/collection-sets/${setId}/collect`, {
        method: 'POST',
        body: JSON.stringify({ card_name: cardName }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.just_completed) {
          Alert.alert('Set Complete!', `You earned "${data.reward_badge}" and +${data.reward_points} points!`);
        }
        fetchSets(); // refresh
      }
    } catch {}
  };

  const generateSet = async () => {
    if (!customTheme.trim()) return;
    setGenerating(true);
    try {
      const res = await apiFetch('/api/collection-sets/generate', {
        method: 'POST',
        body: JSON.stringify({ theme: customTheme.trim() }),
      });
      if (res.ok) {
        setCustomTheme('');
        fetchSets();
      }
    } catch {} finally { setGenerating(false); }
  };

  if (loading) return <View style={s.loadWrap}><ActivityIndicator size="large" color={PRIMARY} /></View>;

  return (
    <View style={s.container}>
      {/* Generate custom set */}
      <View style={[s.generateSection, { backgroundColor: isDark ? 'rgba(255,107,53,0.08)' : '#FFF7ED', borderColor: isDark ? 'rgba(255,107,53,0.2)' : '#FFEDD5' }]}>
        <Text style={[s.generateTitle, { color: colors.text }]}>Create Your Own Set</Text>
        <View style={s.generateRow}>
          <TextInput
            style={[s.generateInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
            placeholder="e.g., Korean BBQ, NYC Pizza Tour..."
            placeholderTextColor={colors.textMuted}
            value={customTheme}
            onChangeText={setCustomTheme}
          />
          <TouchableOpacity style={[s.generateBtn, generating && { opacity: 0.6 }]} onPress={generateSet} disabled={generating}>
            {generating ? <ActivityIndicator size="small" color="#FFF" /> : <><Sparkles size={16} color="#FFF" /><Text style={s.generateBtnText}>Generate</Text></>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Sets list */}
      {sets.length === 0 ? (
        <View style={s.emptyWrap}>
          <Trophy size={40} color={colors.textMuted} />
          <Text style={[s.emptyText, { color: colors.textMuted }]}>No collection sets yet</Text>
          <Text style={[s.emptySubText, { color: colors.textMuted }]}>Generate one above to start collecting!</Text>
        </View>
      ) : (
        sets.map(set => <SetCard key={set.set_id} set={set} onCollect={handleCollect} />)
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  loadWrap: { paddingVertical: 60, alignItems: 'center' },
  generateSection: { borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 4 },
  generateTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10 },
  generateRow: { flexDirection: 'row', gap: 8 },
  generateInput: { flex: 1, height: 44, borderRadius: 12, paddingHorizontal: 14, fontSize: 14, borderWidth: 1 },
  generateBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: PRIMARY, borderRadius: 12, paddingHorizontal: 16, height: 44 },
  generateBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  setCard: { borderRadius: 16, overflow: 'hidden', marginBottom: 4 },
  setHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  setEmoji: { fontSize: 36 },
  setInfo: { flex: 1 },
  setTitle: { fontSize: 16, fontWeight: '700' },
  setMeta: { fontSize: 12, marginTop: 2 },
  progressBg: { height: 6, borderRadius: 3, marginTop: 8 },
  progressFill: { height: 6, borderRadius: 3 },
  progressText: { fontSize: 12, marginTop: 4 },
  completeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#22C55E', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  completeText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 8, marginHorizontal: 16, borderRadius: 8, marginBottom: 8 },
  rewardText: { fontSize: 13, fontWeight: '600' },
  cardsSection: { paddingHorizontal: 16, paddingBottom: 16, gap: 8 },
  cardItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  cardDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardName: { flex: 1, fontSize: 14, fontWeight: '500' },
  cardNameCollected: { textDecorationLine: 'line-through', opacity: 0.6 },
  collectBtn: { backgroundColor: PRIMARY, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 },
  collectBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: '600' },
  emptySubText: { fontSize: 14 },
});
