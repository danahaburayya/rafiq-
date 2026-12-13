import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { COLORS } from '../theme/colors';
import AnimatedMascot from '../components/AnimatedMascot';

export default function ChatScreen({ onOptions }) {
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([{ id: '1', from: 'rafiq', text: "Hey, I'm glad you're here. What's been on your mind today?" }]);
  const list = useRef(null);
  useEffect(() => { list.current?.scrollToEnd({ animated: true }); }, [messages]);
  const send = () => {
    if (!draft.trim()) return;
    setMessages(p => [...p, { id: String(Date.now()), from: 'you', text: draft.trim() }]);
    setDraft('');
  };
  return (
    <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.header}>
        <View style={s.mascot}><AnimatedMascot size={48} mode="idle" onPress={() => {}} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>Rafiq</Text>
          <View style={s.statusRow}><View style={s.statusDot} /><Text style={s.online}>A gentle space to talk</Text></View>
        </View>
        <Pressable onPress={onOptions} style={s.moreButton} accessibilityRole="button" accessibilityLabel="Conversation options">
          <Text style={s.more}>···</Text>
        </Pressable>
      </View>
      <ScrollView ref={list} contentContainerStyle={s.messages} showsVerticalScrollIndicator={false}>
        <Text style={s.date}>TODAY</Text>
        {messages.map(m => (
          <View key={m.id} style={[s.messageRow, m.from === 'you' && s.messageRowMine]}>
            {m.from === 'rafiq' && <View style={s.miniAvatar}><Text style={s.miniAvatarText}>r</Text></View>}
            <View style={[s.bubble, m.from === 'you' ? s.mine : s.theirs]}>
              <Text style={s.message}>{m.text}</Text>
              <Text style={s.time}>{m.from === 'you' ? 'You' : 'Rafiq'} · just now</Text>
            </View>
          </View>
        ))}
        {messages.length === 1 && <View style={s.promptCard}><Text style={s.promptTitle}>You can start anywhere.</Text><Text style={s.promptBody}>Share as much or as little as feels comfortable. There's no right way to begin.</Text></View>}
      </ScrollView>
      <View style={s.composerWrap}>
        <Text style={s.privacy}>Your conversation is not saved in this local preview.</Text>
        <View style={s.composer}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="Message Rafiq..." placeholderTextColor="#9BAAA4"
            style={s.input} multiline maxLength={2000} returnKeyType="send" onSubmitEditing={send} />
          <Pressable onPress={send} style={[s.send, !draft.trim() && s.sendDisabled]} accessibilityRole="button" accessibilityLabel="Send message">
            <Text style={s.sendText}>↑</Text>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.ivory },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 17, paddingVertical: 12, backgroundColor: COLORS.paleMint, borderBottomWidth: 1, borderBottomColor: '#D5EAE3', gap: 10 },
  mascot: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#C9EBE1', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  name: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: COLORS.ink },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#65A98F' },
  online: { fontFamily: 'Inter_500Medium', fontSize: 9, color: COLORS.muted },
  moreButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.55)' },
  more: { fontSize: 23, color: COLORS.teal, marginTop: -8 },
  messages: { paddingHorizontal: 16, paddingTop: 19, paddingBottom: 20, flexGrow: 1 },
  date: { textAlign: 'center', fontFamily: 'Inter_700Bold', fontSize: 8, letterSpacing: 1.2, color: '#A1ADA7', marginBottom: 18 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 7, marginBottom: 12 },
  messageRowMine: { justifyContent: 'flex-end' },
  miniAvatar: { width: 23, height: 23, borderRadius: 12, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center' },
  miniAvatarText: { fontFamily: 'Nunito_800ExtraBold', color: COLORS.teal, fontSize: 13 },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingTop: 12, paddingBottom: 9, borderRadius: 17 },
  theirs: { alignSelf: 'flex-start', backgroundColor: COLORS.white, borderTopLeftRadius: 5, borderWidth: 1, borderColor: COLORS.border },
  mine: { alignSelf: 'flex-end', backgroundColor: '#DDF1EC', borderTopRightRadius: 5 },
  message: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, lineHeight: 19, color: COLORS.ink },
  time: { fontFamily: 'Inter_500Medium', fontSize: 8, color: '#94A39D', marginTop: 7 },
  promptCard: { backgroundColor: '#E8F3EF', borderRadius: 16, padding: 14, marginTop: 10, marginLeft: 30 },
  promptTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, color: COLORS.teal },
  promptBody: { fontFamily: 'Nunito_400Regular', fontSize: 10, lineHeight: 16, color: COLORS.muted, marginTop: 4 },
  composerWrap: { paddingHorizontal: 13, paddingTop: 7, paddingBottom: 10, backgroundColor: COLORS.cream, borderTopWidth: 1, borderTopColor: COLORS.border },
  privacy: { textAlign: 'center', fontFamily: 'Inter_500Medium', color: '#9AA8A2', fontSize: 8, marginBottom: 7 },
  composer: { flexDirection: 'row', alignItems: 'center', padding: 5, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 24, gap: 7 },
  input: { flex: 1, minHeight: 38, maxHeight: 90, paddingHorizontal: 12, paddingVertical: 8, fontFamily: 'Nunito_400Regular', fontSize: 11, color: COLORS.ink },
  send: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.teal, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { backgroundColor: '#9EBDB4' },
  sendText: { fontSize: 21, color: COLORS.white, marginTop: -3 }
});
