import React, { useState } from 'react';
import { StyleSheet, View, Alert } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import HomeScreen from './src/screens/HomeScreen';
import WelcomeFlow from './src/screens/WelcomeFlow';
import ChatScreen from './src/screens/ChatScreen';
import AcademicHubScreen from './src/screens/AcademicHubScreen';
import CheckInScreen from './src/screens/CheckInScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import MySpaceScreen from './src/screens/MySpaceScreen';
import BottomNavigation from './src/components/BottomNavigation';
import BzuAccessScreen from './src/screens/BzuAccessScreen';
import SafetySupportScreen from './src/screens/SafetySupportScreen';
import usePersistedState from './src/hooks/usePersistedState';
import { COLORS } from './src/theme/colors';
import { setStudyReminders, setWellbeingReminder, syncDeadlineReminders, cancelAllRafiqReminders } from './src/services/notifications';

const INITIAL_PROFILE = { name:'', university:'Birzeit University', email:'', faculty:'', major:'', academicYear:'' };
const INITIAL_SETTINGS = { studyReminders:false, wellbeingReminders:false, deadlineReminders:false };
const MOOD_VALUES = { Great:4, Okay:3, Meh:2, Low:1, Tough:0 };

export default function App() {
  const [activeTab, setActiveTab] = useState('Home');
  const [previewMode, setPreviewMode] = useState(false);
  const [chatOptions, setChatOptions] = useState(false);
  const [assessmentHistory, setAssessmentHistory, assessmentHistoryLoaded] = usePersistedState('rafiq.wellbeing.assessments', []);
  const [moodHistory, setMoodHistory, moodHistoryLoaded] = usePersistedState('rafiq.wellbeing.moods', []);
  const [profile, setProfile, profileLoaded] = usePersistedState('rafiq.profile', INITIAL_PROFILE);
  const [settings, setSettings, settingsLoaded] = usePersistedState('rafiq.settings', INITIAL_SETTINGS);
  const [savedActivities, setSavedActivities, savedActivitiesLoaded] = usePersistedState('rafiq.discover.saved', []);
  const [reflections, setReflections, reflectionsLoaded] = usePersistedState('rafiq.discover.reflections', []);
  const [completedActivities, setCompletedActivities, completedActivitiesLoaded] = usePersistedState('rafiq.discover.completed', []);
  const [fontsLoaded] = useFonts({
    Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold,
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold
  });

  if (!fontsLoaded || ![assessmentHistoryLoaded,moodHistoryLoaded,profileLoaded,settingsLoaded,savedActivitiesLoaded,reflectionsLoaded,completedActivitiesLoaded].every(Boolean)) return <View style={styles.loading} />;
  const openTab = (tab) => {
    setActiveTab(tab);
  };
  const saveMood = (label) => {
    const record={id:String(Date.now()),label,value:MOOD_VALUES[label],date:new Date().toLocaleDateString(),timestamp:new Date().toISOString()};
    setMoodHistory(prev=>[record,...prev]);
    Alert.alert('Check-in saved', `You recorded feeling ${label.toLowerCase()}. Thanks for checking in with yourself.`);
  };
  const toggleSavedActivity = (id) => setSavedActivities(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);
  const clearLocalData = async () => {
    const keys = ['rafiq.wellbeing.assessments','rafiq.wellbeing.moods','rafiq.profile','rafiq.settings','rafiq.discover.saved','rafiq.discover.reflections','rafiq.discover.completed','rafiq.academic.courses','rafiq.academic.tasks','rafiq.academic.availability','rafiq.academic.sessions','rafiq.academic.weeklyGoal','rafiq.academic.blockMinutes','rafiq.academic.maxDaily','rafiq.notifications.scheduledIds'];
    await cancelAllRafiqReminders().catch(()=>{});
    await AsyncStorage.multiRemove(keys);
    setAssessmentHistory([]); setMoodHistory([]); setProfile(INITIAL_PROFILE); setSettings(INITIAL_SETTINGS);
    setSavedActivities([]); setReflections([]); setCompletedActivities([]);
    Alert.alert('Local data cleared','Rafiq data and scheduled reminders have been removed from this device.');
  };
  const handleReminderChange = async (key, enabled) => {
    if (key === 'studyReminders') return setStudyReminders(enabled);
    if (key === 'wellbeingReminders') return setWellbeingReminder(enabled);
    if (key === 'deadlineReminders') { const raw = await AsyncStorage.getItem('rafiq.academic.tasks'); return syncDeadlineReminders(raw ? JSON.parse(raw) : [], enabled); }
    return {enabled:false};
  };

  if (!previewMode) return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <ExpoStatusBar style="dark" backgroundColor={COLORS.ivory} />
        <WelcomeFlow onComplete={(details)=>{setProfile(prev=>({...prev,...details}));setPreviewMode(true);}} />
      </SafeAreaView>
    </SafeAreaProvider>
  );

  return (
    <SafeAreaProvider><SafeAreaView style={styles.safeArea}>
      <ExpoStatusBar style="dark" backgroundColor={COLORS.ivory} />
      <View style={styles.app}>
        {activeTab === 'Chat' ? (
          <ChatScreen onOptions={()=>Alert.alert('Conversation options','Choose how you would like to use this conversation.',[{text:'Start a new conversation',onPress:()=>Alert.alert('New conversation','Your local demo conversation is ready.')},{text:'Conversation privacy',onPress:()=>Alert.alert('Privacy','Messages in this preview stay in the current app session. No AI service is connected yet.')},{text:'Helpful boundaries',onPress:()=>Alert.alert('Rafiq is a companion','Rafiq offers general wellbeing support, not diagnosis or emergency care.')},{text:'Close',style:'cancel'}])} />
        ) : activeTab === 'Safety' ? (
          <SafetySupportScreen onBack={() => setActiveTab('My Space')} />
        ) : activeTab === 'Academic' ? (
          <AcademicHubScreen onBack={() => setActiveTab('Home')} />
        ) : activeTab === 'Check-in' ? (
          <CheckInScreen onBack={() => setActiveTab('Home')} history={assessmentHistory} moodHistory={moodHistory}
            onSaveResult={(item) => setAssessmentHistory(prev => [item, ...prev])} />
        ) : activeTab === 'Discover' ? (
          <DiscoverScreen savedIds={savedActivities} onToggleSave={toggleSavedActivity}
            reflections={reflections} onSaveReflection={(item)=>setReflections(prev=>[item,...prev])}
            completedActivities={completedActivities} onCompleteActivity={(id)=>setCompletedActivities(prev=>[{id,date:new Date().toISOString()},...prev])} />
        ) : activeTab === 'My Space' ? (
          <MySpaceScreen profile={profile} setProfile={setProfile} settings={settings} setSettings={setSettings}
            savedActivities={savedActivities} reflections={reflections} completedActivities={completedActivities} onClearLocalData={clearLocalData}
            onToggleSaved={toggleSavedActivity} onDeleteReflection={(id)=>setReflections(p=>p.filter(x=>x.id!==id))}
            onReminderChange={handleReminderChange} onOpenSafety={()=>setActiveTab('Safety')} />
        ) : (
          <HomeScreen onOpenAcademic={() => setActiveTab('Academic')}
            onOpenCheckIn={() => setActiveTab('Check-in')} onOpenDiscover={()=>setActiveTab('Discover')}
            onMoodSelect={saveMood} moodHistory={moodHistory} profile={profile} />
        )}
        <BottomNavigation active={activeTab === 'Academic' ? 'Home' : activeTab} onChange={openTab} />
      </View>
    </SafeAreaView></SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  app: { flex: 1 },
  loading: { flex: 1, backgroundColor: COLORS.ivory }
});
