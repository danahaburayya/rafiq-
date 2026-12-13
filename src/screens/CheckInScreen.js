import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { COLORS } from '../theme/colors';

const WHO = [
  'I have felt cheerful and in good spirits',
  'I have felt calm and relaxed',
  'I have felt active and vigorous',
  'I woke up feeling fresh and rested',
  'My daily life has been filled with things that interest me'
];
const WHO_OPTIONS = ['All of the time','Most of the time','More than half the time','Less than half the time','Some of the time','At no time'];
const PHQ = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself—or that you are a failure or have let yourself or your family down',
  'Trouble concentrating on things, such as reading or watching television',
  'Moving or speaking so slowly that other people could have noticed? Or the opposite—being so fidgety or restless that you have been moving around a lot more than usual',
  'Thoughts that you would be better off dead or of hurting yourself in some way'
];
const PHQ_OPTIONS = ['Not at all','Several days','More than half the days','Nearly every day'];
const DIFFICULTY = ['Not difficult at all','Somewhat difficult','Very difficult','Extremely difficult'];

export default function CheckInScreen({ onBack, history=[], moodHistory=[], onSaveResult }) {
  const [view,setView]=useState('hub'), [kind,setKind]=useState('WHO-5');
  const [answers,setAnswers]=useState({}), [difficulty,setDifficulty]=useState('');
  const [result,setResult]=useState(null);
  const [moodRange,setMoodRange]=useState('Week');
  const [expandedRecord,setExpandedRecord]=useState(null);
  const questions=kind==='WHO-5'?WHO:PHQ;
  const options=kind==='WHO-5'?WHO_OPTIONS:PHQ_OPTIONS;
  const values=kind==='WHO-5'?[5,4,3,2,1,0]:[0,1,2,3];
  const count=Object.keys(answers).length;
  const total=useMemo(()=>Object.values(answers).reduce((a,b)=>a+b,0),[answers]);
  const moodSummary=useMemo(()=>{const now=new Date();const count=moodRange==='Week'?7:moodRange==='Month'?4:6;const buckets=Array.from({length:count},(_,i)=>{const end=new Date(now);const span=moodRange==='Week'?1:moodRange==='Month'?7:30;end.setDate(end.getDate()-(count-1-i)*span);const start=new Date(end);start.setDate(start.getDate()-(span-1));start.setHours(0,0,0,0);end.setHours(23,59,59,999);const entries=moodHistory.filter(x=>{const d=new Date(x.timestamp||0);return d>=start&&d<=end;});return {label:moodRange==='Week'?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][end.getDay()]:moodRange==='Month'?`W${i+1}`:end.toLocaleDateString(undefined,{month:'short'}),value:entries.length?entries.reduce((n,x)=>n+x.value,0)/entries.length:null,count:entries.length};});return buckets;},[moodHistory,moodRange]);
  const filteredMoodHistory=useMemo(()=>moodHistory.filter(x=>{if(moodRange==='All')return true;const age=Date.now()-new Date(x.timestamp||0).getTime();return age<(moodRange==='Week'?7:30)*86400000;}).slice(0,30),[moodHistory,moodRange]);

  const begin=(type)=>{setKind(type);setAnswers({});setDifficulty('');setResult(null);setView('quiz');};
  const complete=()=>{
    if(count!==questions.length){Alert.alert('Questions remaining','Please answer every question.');return;}
    if(kind==='PHQ-9'&&!difficulty){Alert.alert('One more step','Please answer the difficulty question.');return;}
    let r;
    if(kind==='WHO-5'){
      const pct=total*4;
      r={score:`${pct}/100`,title:pct<50?'Your wellbeing may need some extra care':'Your wellbeing check-in',
        description:pct<=50?'This score can indicate reduced wellbeing. It is not a diagnosis. Consider speaking with a qualified health professional or someone you trust.':'Your answers indicate a more positive level of wellbeing over the last two weeks. Keep making space for things that support you.'};
    } else {
      const range=total<=4?'minimal':total<=9?'mild':total<=14?'moderate':total<=19?'moderately severe':'severe';
      r={score:`${total}/27`,title:'Your PHQ-9 result',
        description:`Your responses fall in the ${range} symptom range. This is a screening result, not a diagnosis. Please discuss it with a qualified health professional, especially if symptoms affect daily life.`};
    }
    const record={id:String(Date.now()),kind,date:new Date().toLocaleDateString(),timestamp:new Date().toISOString(),score:r.score,rawScore:total,title:r.title,positiveItem9:kind==='PHQ-9'&&(answers[8]||0)>0,difficulty:kind==='PHQ-9'?difficulty:null};
    setResult({...r,positiveItem9:record.positiveItem9});onSaveResult?.(record);setView('result');
  };

  if(view==='quiz') return <View style={st.screen}><ScrollView contentContainerStyle={st.content}>
    <Pressable onPress={()=>setView('hub')}><Text style={st.back}>‹ Assessments</Text></Pressable>
    <Text style={st.eyebrow}>{kind==='WHO-5'?'POSITIVE WELLBEING':'DEPRESSION SYMPTOMS SCREENING'}</Text>
    <Text style={st.heading}>{kind}</Text>
    <Text style={st.sub}>{kind==='WHO-5'?'Over the last two weeks, choose the answer that best describes how you have been feeling.':'Over the last two weeks, how often have you been bothered by each of the following problems?'}</Text>
    <View style={st.track}><View style={[st.fill,{width:`${count/questions.length*100}%`}]}/></View>
    <Text style={st.small}>{count} of {questions.length} answered</Text>
    {questions.map((q,i)=><View key={i} style={st.qcard}>
      <Text style={st.eyebrow}>QUESTION {i+1} OF {questions.length}</Text><Text style={st.question}>{q}</Text>
      {options.map((label,j)=>{const v=values[j],selected=answers[i]===v;return <Pressable key={label} onPress={()=>setAnswers(p=>({...p,[i]:v}))} style={[st.option,selected&&st.selected]}>
        <View style={[st.radio,selected&&st.radioOn]} /> <Text style={[st.optionText,selected&&st.selectedText]}>{label}</Text>
      </Pressable>;})}
    </View>)}
    {kind==='PHQ-9'&&<>
      <View style={st.safety}><Text style={st.safetyTitle}>A note about your safety</Text><Text style={st.safetyText}>One question asks about thoughts of being better off dead or hurting yourself. If you feel in immediate danger or may act on these thoughts, contact local emergency services or go to the nearest emergency department now. If possible, tell someone you trust and stay with them.</Text></View>
      <View style={st.qcard}><Text style={st.question}>If you checked off any problems, how difficult have these problems made it for you to do your work, take care of things at home, or get along with other people?</Text>
      {DIFFICULTY.map(x=><Pressable key={x} onPress={()=>setDifficulty(x)} style={[st.option,difficulty===x&&st.selected]}><View style={[st.radio,difficulty===x&&st.radioOn]}/><Text style={st.optionText}>{x}</Text></Pressable>)}</View>
    </>}
    <Pressable style={st.primary} onPress={complete}><Text style={st.primaryText}>View my result</Text></Pressable>
    <Text style={st.small}>Prototype only. Responses stay in app memory and are not sent to an AI model.</Text>
  </ScrollView></View>;

  if(view==='result'&&result) return <View style={st.screen}><ScrollView contentContainerStyle={st.content}>
    <Pressable onPress={()=>setView('hub')}><Text style={st.back}>‹ Assessments</Text></Pressable>
    <Text style={st.eyebrow}>YOUR CHECK-IN</Text><Text style={st.heading}>{result.title}</Text>
    <View style={st.result}><Text style={st.score}>{result.score}</Text><Text style={st.sub}>{kind}</Text><Text style={st.resultText}>{result.description}</Text></View>
    {result.positiveItem9&&<View style={st.safety}><Text style={st.safetyTitle}>Please don't handle this alone</Text><Text style={st.safetyText}>You indicated thoughts of being better off dead or hurting yourself. This answer alone does not tell us whether you are in immediate danger. Please reach out to someone you trust and a qualified health professional as soon as possible. If you might act on these thoughts or cannot keep yourself safe, contact local emergency services or go to the nearest emergency department now.</Text></View>}
    <Text style={st.disclaimer}>This is a self-report screening result, not a diagnosis or substitute for professional assessment.</Text>
    <Pressable style={st.primary} onPress={()=>setView('hub')}><Text style={st.primaryText}>Back to assessments</Text></Pressable>
  </ScrollView></View>;

  return <View style={st.screen}><ScrollView contentContainerStyle={st.content}>
    <Pressable onPress={onBack}><Text style={st.back}>‹ Back to Home</Text></Pressable>
    <Text style={st.eyebrow}>TAKE A MOMENT FOR YOU</Text><Text style={st.heading}>Check-in</Text>
    <Text style={st.sub}>Choose a separate self-report check-in. These tools do not diagnose a condition.</Text>
    <Pressable style={st.card} onPress={()=>begin('WHO-5')}><Text style={st.cardTitle}>☀  Positive wellbeing</Text><Text style={st.cardMeta}>WHO-5 · 5 questions · about 2 minutes</Text><Text style={st.cardText}>Positive mood, calmness, energy, rest and interest over the last two weeks.</Text></Pressable>
    <Pressable style={st.card} onPress={()=>begin('PHQ-9')}><Text style={st.cardTitle}>♡  Depression symptoms</Text><Text style={st.cardMeta}>PHQ-9 · 9 questions · about 5 minutes</Text><Text style={st.cardText}>A symptom screening covering the last two weeks, including a question about self-harm thoughts.</Text></Pressable>
    <View style={[st.card,{opacity:.72}]}><Text style={st.cardTitle}>〰  Perceived stress</Text><Text style={st.cardMeta}>PSS-10 · planned, not active</Text><Text style={st.cardText}>We are checking permission and licensing conditions before adding the exact questionnaire items.</Text></View>
    <Text style={st.sectionTitle}>Your mood history</Text>
    <View style={st.rangeRow}>{['Week','Month','All'].map(x=><Pressable key={x} onPress={()=>setMoodRange(x)} style={[st.rangeButton,moodRange===x&&st.rangeOn]}><Text style={[st.rangeText,moodRange===x&&st.rangeTextOn]}>{x}</Text></Pressable>)}</View>
    <View style={st.moodChart}>{moodSummary.map((x,i)=><View key={i} style={st.moodBarColumn}><View style={st.moodBarTrack}><View style={[st.moodBar,{height:x.value===null?'2%':`${Math.max(8,(x.value+1)/5*100)}%`,backgroundColor:x.value===null?'#E4EBE7':COLORS.mint}]}/></View><Text style={st.moodBarLabel}>{x.label}</Text></View>)}</View>
    <Text style={st.small}>Mood patterns are based only on the check-ins you choose to record. They are not a clinical measure.</Text>
    {moodHistory.length===0?<Text style={st.empty}>Your recorded moods will appear here after your first mood check-in.</Text>:filteredMoodHistory.map(x=><View key={x.id} style={st.history}><View style={{flex:1}}><Text style={st.cardTitle}>Feeling {x.label.toLowerCase()}</Text><Text style={st.cardMeta}>{x.date}</Text></View><Text style={st.cardMeta}>{['Tough','Low','Meh','Okay','Great'][x.value]}</Text></View>)}
    <Text style={st.sectionTitle}>Your assessment results</Text>
    {history.length===0?<Text style={st.empty}>Completed assessment results will appear here.</Text>:history.map(x=><Pressable key={x.id} onPress={()=>setExpandedRecord(expandedRecord===x.id?null:x.id)} style={st.history}><View style={{flex:1}}><Text style={st.cardTitle}>{x.kind}</Text><Text style={st.cardMeta}>{x.date}</Text>{expandedRecord===x.id&&<Text style={st.resultText}>{x.title}. Score: {x.score}. {x.positiveItem9?'You also indicated thoughts related to self-harm or being better off dead; please read the safety guidance and reach out for support.':'This is a screening result, not a diagnosis.'}</Text>}</View><Text style={st.cardMeta}>{x.score}  {expandedRecord===x.id?'−':'+'}</Text></Pressable>)}
    <View style={st.safety}><Text style={st.safetyText}>Assessments are not diagnoses. PHQ-9 must not be released to real users until qualified professionals review the safety workflow and locally appropriate support contacts are verified.</Text></View>
  </ScrollView></View>;
}

const st=StyleSheet.create({
 screen:{flex:1,backgroundColor:COLORS.ivory},content:{paddingHorizontal:20,paddingTop:12,paddingBottom:34},
 back:{color:COLORS.teal,fontFamily:'Inter_600SemiBold',fontSize:12,paddingVertical:8},
 eyebrow:{color:COLORS.teal,fontFamily:'Inter_700Bold',fontSize:9,letterSpacing:1,marginTop:8},
 heading:{color:COLORS.ink,fontFamily:'Nunito_800ExtraBold',fontSize:30,marginTop:2},
 sub:{color:COLORS.muted,fontFamily:'Inter_400Regular',fontSize:11,lineHeight:17,marginTop:5,marginBottom:15},
 card:{backgroundColor:COLORS.white,borderColor:COLORS.border,borderWidth:1,borderRadius:18,padding:14,marginBottom:10},
 cardTitle:{fontFamily:'Nunito_800ExtraBold',fontSize:14,color:COLORS.ink},cardMeta:{fontFamily:'Inter_600SemiBold',fontSize:9,color:COLORS.teal,marginTop:4},
 cardText:{fontFamily:'Inter_400Regular',fontSize:10,lineHeight:15,color:COLORS.muted,marginTop:5},
 rangeRow:{flexDirection:'row',gap:6,marginBottom:10},rangeButton:{paddingHorizontal:12,paddingVertical:7,borderRadius:10,backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.border},rangeOn:{backgroundColor:COLORS.paleMint,borderColor:COLORS.teal},rangeText:{fontFamily:'Inter_600SemiBold',fontSize:9,color:COLORS.muted},rangeTextOn:{color:COLORS.teal},
 moodChart:{height:90,flexDirection:'row',alignItems:'flex-end',justifyContent:'space-around',backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.border,borderRadius:14,padding:10,marginBottom:8},moodBarColumn:{flex:1,alignItems:'center',height:'100%',justifyContent:'flex-end'},moodBarTrack:{height:60,width:12,borderRadius:7,backgroundColor:'#F0F4F1',justifyContent:'flex-end',overflow:'hidden'},moodBar:{width:'100%',borderRadius:7},moodBarLabel:{fontFamily:'Inter_500Medium',fontSize:7,color:COLORS.muted,marginTop:4},
 sectionTitle:{fontFamily:'Nunito_800ExtraBold',fontSize:18,color:COLORS.ink,marginTop:18,marginBottom:9},
 history:{backgroundColor:COLORS.white,borderWidth:1,borderColor:COLORS.border,borderRadius:13,padding:12,marginBottom:7,flexDirection:'row',alignItems:'center'},
 empty:{backgroundColor:COLORS.white,padding:15,borderRadius:13,color:COLORS.muted,fontSize:10},
 track:{height:6,backgroundColor:'#E5ECE7',borderRadius:3,overflow:'hidden',marginTop:8},fill:{height:6,backgroundColor:COLORS.teal},
 small:{fontFamily:'Inter_400Regular',fontSize:9,color:COLORS.muted,marginTop:7,marginBottom:12},
 qcard:{backgroundColor:COLORS.white,borderRadius:16,borderWidth:1,borderColor:COLORS.border,padding:14,marginBottom:10},
 question:{fontFamily:'Nunito_800ExtraBold',fontSize:15,lineHeight:21,color:COLORS.ink,marginVertical:9},
 option:{flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:COLORS.border,borderRadius:11,padding:10,marginTop:6},
 selected:{borderColor:COLORS.teal,backgroundColor:'#EAF4F0'},radio:{width:16,height:16,borderRadius:8,borderWidth:1.5,borderColor:'#A7B7B0',marginRight:9},
 radioOn:{borderColor:COLORS.teal,backgroundColor:COLORS.teal},optionText:{fontFamily:'Inter_500Medium',fontSize:10,color:COLORS.muted,flex:1},
 selectedText:{color:COLORS.teal,fontFamily:'Inter_700Bold'},
 primary:{backgroundColor:COLORS.teal,borderRadius:15,padding:14,alignItems:'center',marginTop:8},primaryText:{fontFamily:'Inter_700Bold',fontSize:12,color:COLORS.white},
 safety:{backgroundColor:'#FFF0EC',borderColor:'#F5C8BE',borderWidth:1,borderRadius:15,padding:13,marginVertical:10},
 safetyTitle:{fontFamily:'Nunito_800ExtraBold',fontSize:14,color:'#8B3F36',marginBottom:5},safetyText:{fontFamily:'Inter_400Regular',fontSize:10,lineHeight:16,color:'#713C36'},
 result:{backgroundColor:COLORS.white,borderRadius:18,padding:18,borderWidth:1,borderColor:COLORS.border,marginTop:14},
 score:{fontFamily:'Nunito_800ExtraBold',fontSize:38,color:COLORS.teal},resultText:{fontFamily:'Inter_400Regular',fontSize:11,lineHeight:18,color:COLORS.ink,marginTop:12},
 disclaimer:{fontFamily:'Inter_400Regular',fontSize:9,lineHeight:14,color:COLORS.muted,marginVertical:15}
});
