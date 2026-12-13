import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS } from '../theme/colors';
import { BZU_CONFIG, isAllowedBzuEmail } from '../config/bzu';

const FACULTIES = ['Arts','Business and Economics','Engineering and Technology','Information Technology','Law and Public Administration','Nursing and Health Professions','Science','Other / not listed'];
const YEARS = ['First year','Second year','Third year','Fourth year','Fifth year or above','Graduate'];

export default function BzuAccessScreen({ onPreview, onRegister }) {
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [faculty,setFaculty]=useState('');
  const [major,setMajor]=useState('');
  const [year,setYear]=useState('');
  const configured = BZU_CONFIG.allowedStudentEmailDomains.length > 0;
  const submit=()=>{
    if(!name.trim()||!email.trim()||!faculty||!major.trim()||!year) return Alert.alert('Complete your profile','Please complete all fields before continuing.');
    if(!configured) return Alert.alert('BZU verification is not configured','The official BZU student email domain has not yet been confirmed. The app is in development preview mode; registration is intentionally disabled until the university verification rule is configured.');
    if(!isAllowedBzuEmail(email)) return Alert.alert('BZU student email required','Use your official Birzeit University student email address.');
    Alert.alert('Verification required','Email verification and server-side BZU student verification must be enabled before production access. This local prototype does not authenticate accounts.');
  };
  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.logo}><Text style={s.logoMark}>♡</Text></View>
    <Text style={s.eyebrow}>YOUR BZU STUDENT COMPANION</Text>
    <Text style={s.title}>A space for your university life.</Text>
    <Text style={s.subtitle}>Rafiq is being built exclusively for students of Birzeit University — for academic planning, wellbeing, and the everyday pressures of student life.</Text>
    <View style={s.notice}><Text style={s.noticeTitle}>Birzeit University access</Text><Text style={s.noticeText}>{configured?'Registration is restricted to the configured BZU student email domain.':'The official BZU student email domain still needs confirmation. Account registration is disabled until it is configured.'}</Text></View>
    <Text style={s.section}>Create your student profile</Text>
    <Text style={s.label}>Full name</Text><TextInput value={name} onChangeText={setName} placeholder="Your name" style={s.input} />
    <Text style={s.label}>BZU student email</Text><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="your.name@..." style={s.input}/>
    <Text style={s.label}>Faculty</Text><View style={s.chips}>{FACULTIES.map(x=><Pressable key={x} onPress={()=>setFaculty(x)} style={[s.chip,faculty===x&&s.chipOn]}><Text style={[s.chipText,faculty===x&&s.chipTextOn]}>{x}</Text></Pressable>)}</View>
    <Text style={s.label}>Major / programme</Text><TextInput value={major} onChangeText={setMajor} placeholder="e.g. Computer Engineering" style={s.input}/>
    <Text style={s.label}>Academic year</Text><View style={s.chips}>{YEARS.map(x=><Pressable key={x} onPress={()=>setYear(x)} style={[s.chip,year===x&&s.chipOn]}><Text style={[s.chipText,year===x&&s.chipTextOn]}>{x}</Text></Pressable>)}</View>
    <Pressable style={[s.primary,!configured&&s.disabled]} onPress={submit}><Text style={s.primaryText}>Continue with BZU registration</Text></Pressable>
    <Text style={s.helper}>This build does not yet create or authenticate accounts. Production access must be enforced by a secure backend, not only by this screen.</Text>
    <Pressable style={s.preview} onPress={()=>onPreview({name:name.trim(),email:email.trim(),university:"Birzeit University",faculty,major:major.trim(),academicYear:year})}><Text style={s.previewText}>Continue in development preview</Text></Pressable>
    <Text style={s.footer}>Rafiq · Birzeit University only · Development build</Text>
  </ScrollView></KeyboardAvoidingView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:COLORS.ivory},content:{padding:22,paddingBottom:38},logo:{width:58,height:58,borderRadius:19,backgroundColor:COLORS.teal,alignItems:'center',justifyContent:'center',marginTop:24,marginBottom:18},logoMark:{fontSize:34,color:COLORS.ivory},eyebrow:{fontSize:9,letterSpacing:1.5,color:COLORS.teal,fontWeight:'800'},title:{fontSize:30,lineHeight:36,color:COLORS.ink,fontWeight:'800',marginTop:8},subtitle:{fontSize:12,lineHeight:19,color:COLORS.muted,marginTop:9},notice:{backgroundColor:'#E7F1EE',borderRadius:14,padding:14,marginTop:19},noticeTitle:{fontSize:12,fontWeight:'800',color:COLORS.teal},noticeText:{fontSize:10,lineHeight:16,color:COLORS.ink,marginTop:5},section:{fontSize:17,fontWeight:'800',color:COLORS.ink,marginTop:23,marginBottom:7},label:{fontSize:10,fontWeight:'700',color:COLORS.ink,marginTop:12,marginBottom:6},input:{backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.border,borderRadius:11,padding:12,fontSize:12,color:COLORS.ink},chips:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{paddingHorizontal:10,paddingVertical:8,borderRadius:15,backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.border},chipOn:{backgroundColor:COLORS.teal,borderColor:COLORS.teal},chipText:{fontSize:9,color:COLORS.muted},chipTextOn:{color:COLORS.white,fontWeight:'700'},primary:{backgroundColor:COLORS.teal,borderRadius:12,padding:14,alignItems:'center',marginTop:20},disabled:{opacity:.55},primaryText:{fontSize:11,fontWeight:'800',color:COLORS.white},helper:{fontSize:9,lineHeight:14,color:COLORS.muted,marginTop:9},preview:{borderWidth:1,borderColor:COLORS.teal,borderRadius:12,padding:13,alignItems:'center',marginTop:13},previewText:{fontSize:10,fontWeight:'700',color:COLORS.teal},footer:{fontSize:8,color:COLORS.muted,textAlign:'center',marginTop:23}});
