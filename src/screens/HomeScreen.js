import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet, Dimensions } from 'react-native';
import { COLORS } from '../theme/colors';
import SectionHeader from '../components/SectionHeader';
import usePersistedState from '../hooks/usePersistedState';
import AnimatedMascot from '../components/AnimatedMascot';

const screenWidth = Dimensions.get('window').width;
const moods = [
  { face: '☀', label: 'Great', color: '#FFF2D9' },
  { face: '☺', label: 'Okay', color: '#E5F4EF' },
  { face: '〜', label: 'Meh', color: '#F1ECFA' },
  { face: '☁', label: 'Low', color: '#EAF0F6' },
  { face: '♡', label: 'Tough', color: '#FCE9E5' }
];

function MoodChart({ moodHistory = [] }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date();
  const values = days.map((_, i) => {
    const d = new Date(today); d.setDate(today.getDate() - ((today.getDay() + 6) % 7) + i);
    const key = d.toDateString();
    const entries = moodHistory.filter(x => new Date(x.timestamp).toDateString() === key);
    return entries.length ? Math.round(entries.reduce((a,x)=>a+x.value,0)/entries.length/4*100) : 0;
  });
  return (
    <View style={styles.chartCard}>
      <View style={styles.chartTop}>
        <View>
          <Text style={styles.chartTitle}>Your week, at a glance</Text>
          <Text style={styles.chartSubtitle}>A little check-in can help you notice patterns.</Text>
        </View>
        <Text style={styles.chartBadge}>This week</Text>
      </View>
      <View style={styles.chart}>
        {values.map((value, index) => (
          <View key={index} style={styles.barColumn}>
            <View style={styles.barTrack}>
              <View style={[styles.bar, { height: `${value || 2}%`, backgroundColor: value ? COLORS.mint : '#E4EBE7' }]} />
            </View>
            <Text style={styles.day}>{days[index]}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.chartFootnote}>{moodHistory.length ? 'Based on the moods you have recorded this week.' : 'Your mood history will appear here after your first check-in.'}</Text>
    </View>
  );
}

export default function HomeScreen({ onOpenAcademic, onOpenCheckIn, onOpenDiscover, onMoodSelect, moodHistory = [], profile = {} }) {
  const [tasks] = usePersistedState('rafiq.academic.tasks', []);
  const [sessions] = usePersistedState('rafiq.academic.sessions', []);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const todaySessions = sessions.filter(x=>x.date===todayKey && x.status!=='cancelled').sort((a,b)=>a.startTime.localeCompare(b.startTime));
  const nextTasks = tasks.filter(x=>!x.done).sort((a,b)=>(a.dueDate||'9999').localeCompare(b.dueDate||'9999')).slice(0,2);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>YOUR LITTLE WELLBEING SPACE</Text>
          <Text style={styles.greeting}>Hey{profile.name ? `, ${profile.name.split(' ')[0]}` : ' there'}! <Text style={styles.wave}>✦</Text></Text>
          <Text style={styles.subGreeting}>How are you feeling today?</Text>
        </View>
        <View style={styles.avatar}><Text style={styles.avatarText}>R</Text></View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.heroKicker}>A MOMENT FOR YOU</Text>
          <Text style={styles.heroTitle}>You don't have to figure it all out today.</Text>
          <Text style={styles.heroBody}>Take things one small step at a time. I'm here with you.</Text>
          <Pressable style={styles.primaryButton} onPress={onOpenDiscover}>
            <Text style={styles.primaryButtonText}>Explore activities  →</Text>
          </Pressable>
        </View>
        <AnimatedMascot size={126} onPress={() => {}} style={styles.mascot} accessibilityLabel="Rafiq, your wellbeing companion" />
        <View style={styles.heroSparkle}><Text style={{color: COLORS.coral}}>✦</Text></View>
      </View>

      <View style={styles.section}>
        <Pressable onPress={onOpenCheckIn}><SectionHeader title="How are you feeling?" action="Check in →" /></Pressable>
        <View style={styles.moodRow}>
          {moods.map(mood => (
            <Pressable key={mood.label} style={styles.moodItem} onPress={() => onMoodSelect?.(mood.label)}>
              <View style={[styles.moodFace, { backgroundColor: mood.color }]}><Text style={styles.moodGlyph}>{mood.face}</Text></View>
              <Text style={styles.moodLabel}>{mood.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Pressable onPress={onOpenCheckIn}><SectionHeader title="Your wellbeing" action="See history →" /></Pressable>
        <MoodChart moodHistory={moodHistory} />
      </View>

      <View style={styles.section}>
        <Pressable onPress={onOpenAcademic}><SectionHeader title="Your day" action="View planner →" /></Pressable>
        <View style={styles.dayCard}>
          <Text style={styles.dayCardTitle}>{today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</Text>
          {todaySessions.length ? todaySessions.slice(0,3).map(x=><View key={x.id} style={styles.dayLine}><Text style={styles.dayTime}>{x.startTime}</Text><Text style={styles.dayTask}>{x.taskTitle}</Text><Text style={styles.dayStatus}>{x.status==='completed'?'Done':'Study'}</Text></View>) : <Text style={styles.dayEmpty}>No study sessions planned for today. You can leave space for rest or plan a little time.</Text>}
          {nextTasks.length>0&&<Text style={styles.dayUpcoming}>Next up: {nextTasks.map(x=>x.title).join(' · ')}</Text>}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Your academic space" action="Open hub →" />
        <Pressable style={styles.academicCard} onPress={onOpenAcademic}>
          <View style={styles.academicIcon}><Text style={styles.academicIconText}>✎</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.academicTitle}>Make university feel more manageable</Text>
            <Text style={styles.academicBody}>Add your courses, deadlines and build a realistic study plan.</Text>
          </View>
          <Text style={styles.activityArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <Pressable onPress={onOpenDiscover}><SectionHeader title="A little something for you" action="Explore →" /></Pressable>
        <Pressable style={styles.activityCard} onPress={onOpenDiscover}>
          <View style={styles.activityIcon}><Text style={styles.activityGlyph}>☼</Text></View>
          <View style={styles.activityCopy}>
            <Text style={styles.activityTitle}>Take a mindful pause</Text>
            <Text style={styles.activityBody}>A gentle 2-minute breathing break.</Text>
          </View>
          <Text style={styles.activityArrow}>›</Text>
        </Pressable>
      </View>
      <Text style={styles.footer}>Small steps count. Be kind to yourself. ♡</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.ivory },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  eyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 9, letterSpacing: 1.1, color: COLORS.teal, marginBottom: 4 },
  greeting: { fontFamily: 'Nunito_800ExtraBold', fontSize: 29, color: COLORS.ink, lineHeight: 34 },
  wave: { color: COLORS.coral },
  subGreeting: { fontFamily: 'Inter_400Regular', fontSize: 12, color: COLORS.muted, marginTop: 2 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: COLORS.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.white },
  avatarText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: COLORS.teal },
  hero: { backgroundColor: COLORS.teal, borderRadius: 24, padding: 18, minHeight: 205, overflow: 'hidden', flexDirection: 'row', marginBottom: 25 },
  heroText: { flex: 1, zIndex: 2, paddingRight: 3 },
  heroKicker: { color: COLORS.mint, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 1, marginBottom: 8 },
  heroTitle: { color: COLORS.white, fontFamily: 'Nunito_800ExtraBold', fontSize: 22, lineHeight: 26, maxWidth: screenWidth * .51 },
  heroBody: { color: '#E2F1ED', fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 15, marginTop: 7, maxWidth: screenWidth * .48 },
  primaryButton: { backgroundColor: COLORS.ivory, borderRadius: 18, paddingVertical: 9, paddingHorizontal: 13, alignSelf: 'flex-start', marginTop: 12 },
  primaryButtonText: { color: COLORS.teal, fontFamily: 'Inter_700Bold', fontSize: 10 },
  mascot: { position: 'absolute', width: 154, height: 184, right: 2, bottom: 5 },
  heroSparkle: { position: 'absolute', right: 22, top: 15, fontSize: 16 },
  section: { marginBottom: 24 },
  moodRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moodItem: { alignItems: 'center', flex: 1 },
  moodFace: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  moodGlyph: { fontSize: 23, color: COLORS.ink },
  moodLabel: { fontFamily: 'Inter_500Medium', color: COLORS.muted, fontSize: 9 },
  chartCard: { backgroundColor: COLORS.white, borderRadius: 20, padding: 15, borderWidth: 1, borderColor: COLORS.border },
  chartTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  chartTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.ink },
  chartSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 9, color: COLORS.muted, marginTop: 2, maxWidth: 215 },
  chartBadge: { backgroundColor: COLORS.paleMint, color: COLORS.teal, fontFamily: 'Inter_600SemiBold', fontSize: 9, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10 },
  chart: { height: 105, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', marginTop: 12 },
  barColumn: { height: '100%', alignItems: 'center', justifyContent: 'flex-end', width: 24 },
  barTrack: { height: 78, width: 13, borderRadius: 8, backgroundColor: '#F0F4F1', justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8 },
  day: { fontFamily: 'Inter_500Medium', color: COLORS.muted, fontSize: 9, marginTop: 5 },
  chartFootnote: { fontFamily: 'Inter_400Regular', color: '#9AA8A3', fontSize: 8, marginTop: 8 },
  academicCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F3F1', padding: 13, borderRadius: 18, borderWidth: 1, borderColor: '#D5E7E2' },
  academicIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  academicIconText: { fontSize: 23, color: COLORS.teal },
  academicTitle: { fontFamily: 'Nunito_800ExtraBold', color: COLORS.ink, fontSize: 14 },
  academicBody: { fontFamily: 'Inter_400Regular', color: COLORS.muted, fontSize: 10, marginTop: 2, lineHeight: 15 },
  activityCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 13, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border },
  activityIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFF2D9', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  activityGlyph: { fontSize: 24, color: COLORS.sand },
  activityCopy: { flex: 1 },
  activityTitle: { fontFamily: 'Nunito_800ExtraBold', color: COLORS.ink, fontSize: 14 },
  activityBody: { fontFamily: 'Inter_400Regular', color: COLORS.muted, fontSize: 10, marginTop: 2 },
  activityArrow: { fontSize: 25, color: COLORS.teal, paddingHorizontal: 5 },
  dayCard: { backgroundColor: COLORS.white, borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, padding: 14 },
  dayCardTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: COLORS.ink, marginBottom: 7 },
  dayLine: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7, borderTopWidth: 1, borderTopColor: COLORS.border },
  dayTime: { fontFamily: 'Inter_700Bold', fontSize: 9, color: COLORS.teal, width: 48 },
  dayTask: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 9, color: COLORS.ink },
  dayStatus: { fontFamily: 'Inter_600SemiBold', fontSize: 8, color: COLORS.muted },
  dayEmpty: { fontFamily: 'Inter_400Regular', fontSize: 9, lineHeight: 14, color: COLORS.muted },
  dayUpcoming: { fontFamily: 'Inter_500Medium', fontSize: 8, lineHeight: 13, color: COLORS.muted, marginTop: 8 },
  footer: { textAlign: 'center', color: COLORS.muted, fontFamily: 'Nunito_600SemiBold', fontSize: 11, marginTop: 1 }
});
