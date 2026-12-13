
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, Pressable, Image } from 'react-native';
import { COLORS } from '../theme/colors';
import AnimatedMascot from '../components/AnimatedMascot';

const slides = [
  {title:'A little companion', body:'For the big and small days.', button:'Get started', mark:'☻'},
  {title:'Make space for', body:'how you’re feeling.', button:'Continue', mark:'☻'},
  {title:'Small steps count', body:'and they look different for everyone.', button:'Let’s begin', mark:'☻'}
];
const Field = ({label, ...props}) => <View style={s.field}><Text style={s.label}>{label}</Text><TextInput placeholderTextColor="#A4ADA7" style={s.input} {...props}/></View>;
const Button = ({children,onPress,light=false}) => <Pressable onPress={onPress} style={[s.button,light&&s.light]}><Text style={[s.buttonText,light&&s.lightText]}>{children}</Text></Pressable>;

export default function WelcomeFlow({onComplete}) {
 const [page,setPage]=useState('splash'), [slide,setSlide]=useState(0);
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirm,setConfirm]=useState('');
 const [resetSent,setResetSent]=useState(false);
 const logoScale=useRef(new Animated.Value(0.72)).current;
 const logoOpacity=useRef(new Animated.Value(0)).current;
 const glow=useRef(new Animated.Value(0.65)).current;
 const openOnboarding=()=>setPage('onboarding');
 useEffect(()=>{
   if(page!=='splash') return;
   const entrance=Animated.parallel([
     Animated.spring(logoScale,{toValue:1,useNativeDriver:true,friction:5,tension:65}),
     Animated.timing(logoOpacity,{toValue:1,duration:850,useNativeDriver:true})
   ]);
   const pulse=Animated.loop(Animated.sequence([
     Animated.timing(glow,{toValue:1,duration:1000,useNativeDriver:true}),
     Animated.timing(glow,{toValue:0.72,duration:1000,useNativeDriver:true})
   ]));
   entrance.start(); pulse.start();
   const timer=setTimeout(openOnboarding,2800);
   return ()=>{clearTimeout(timer);pulse.stop();};
 },[page]);
 const finish=()=>onComplete({name:name.trim()||'Friend',email:email.trim(),university:'Birzeit University'});
 const submitSignup=()=>{if(!name.trim()||!email.trim()||!password||!confirm)return Alert.alert('Complete your details','Please fill in every field.');if(!/^\S+@\S+\.\S+$/.test(email))return Alert.alert('Check your email','Enter a valid email address.');if(password.length<8)return Alert.alert('Choose a stronger password','Use at least 8 characters.');if(password!==confirm)return Alert.alert('Passwords do not match','Please enter the same password twice.');Alert.alert('Demo account','This build has no authentication backend yet. You can continue in local preview.',[{text:'Continue',onPress:finish}]);};
 const submitLogin=()=>{if(!email.trim()||!password)return Alert.alert('Missing details','Enter your email and password.');Alert.alert('Sign-in unavailable','Account authentication is not connected in this local build. Continue in preview to explore Rafiq.',[{text:'Continue in preview',onPress:finish}]);};
 const top=(title,sub)=> <View style={s.top}><Pressable onPress={()=>setPage('login')}><Text style={s.back}>‹</Text></Pressable><Text style={s.heading}>{title}</Text><Text style={s.sub}>{sub}</Text></View>;
 if(page==='splash') return <Pressable accessibilityRole="button" accessibilityLabel="Skip intro animation" onPress={openOnboarding} style={s.screen}>
   <View style={s.status}><Text style={s.statusText}>9:41</Text><Text style={s.statusText}>●  ◔</Text></View>
   <View style={s.center}>
     <Animated.View style={[s.splashGlow,{opacity:glow,transform:[{scale:glow}]}]}/>
     <Animated.View style={{opacity:logoOpacity,transform:[{scale:logoScale}]}}><AnimatedMascot size={158} mode="greeting" onPress={() => {}} /></Animated.View>
     <Animated.View style={{opacity:logoOpacity,alignItems:'center'}}>
       <Text style={s.brand}>Rafiq</Text><Text style={s.arabic}>رفيق</Text>
       <Text style={s.tag}>Your mindful wellbeing companion</Text>
     </Animated.View>
     <Text style={s.tapHint}>A little space to feel heard</Text>
   </View>
   <View style={s.bottom}><Text style={s.skip}>Tap anywhere to continue</Text><View style={s.homeLine}/></View>
 </Pressable>;
 if(page==='onboarding') return <View style={s.screen}><View style={s.status}><Text>9:41</Text><Pressable onPress={()=>setPage('login')}><Text style={s.skipLink}>Skip</Text></Pressable></View><View style={s.center}><View style={s.orb}><Text style={s.face}>{slides[slide].mark}</Text></View><Text style={s.slideTitle}>{slides[slide].title}</Text><Text style={s.slideBody}>{slides[slide].body}</Text><Text style={s.small}>A gentle space to check in, reflect and take things one step at a time.</Text><View style={s.dots}>{slides.map((_,i)=><View key={i} style={[s.dot,i===slide&&s.dotOn]}/>)}</View></View><View style={s.bottom}><Button onPress={()=>slide<2?setSlide(slide+1):setPage('login')}>{slides[slide].button}</Button><View style={s.homeLine}/></View></View>;
 if(page==='login') return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled"><Text style={s.welcome}>Welcome to Rafiq</Text><Text style={s.subcenter}>Your little space to feel heard.</Text><Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address"/><Field label="Password" value={password} onChangeText={setPassword} placeholder="Enter your password" secureTextEntry/><Pressable onPress={()=>setPage('forgot')} style={s.forgot}><Text style={s.link}>Forgot password?</Text></Pressable><Button onPress={submitLogin}>Log in</Button><Text style={s.or}>or</Text><Button light onPress={finish}>Continue with Google</Button><Pressable onPress={()=>setPage('signup')}><Text style={s.switch}>New to Rafiq? <Text style={s.link}>Create an account</Text></Text></Pressable><Text style={s.legal}>By continuing, you agree to the Terms and Privacy Policy.</Text><Pressable onPress={finish}><Text style={s.preview}>Continue in local preview</Text></Pressable></ScrollView><View style={s.homeLine}/></KeyboardAvoidingView>;
 if(page==='signup') return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">{top('Create account','A few details to get started.')}<Field label="Your name" value={name} onChangeText={setName} placeholder="What should we call you?"/><Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address"/><Field label="Password" value={password} onChangeText={setPassword} placeholder="Create a password" secureTextEntry/><Field label="Confirm password" value={confirm} onChangeText={setConfirm} placeholder="Enter it again" secureTextEntry/><Text style={s.hint}>Password must be at least 8 characters.</Text><Button onPress={submitSignup}>Create account</Button><Pressable onPress={()=>setPage('login')}><Text style={s.switch}>Already have an account? <Text style={s.link}>Log in</Text></Text></Pressable></ScrollView><View style={s.homeLine}/></KeyboardAvoidingView>;
 if(page==='forgot') return <View style={s.screen}>{top('Reset password','We’ll send you a link to reset it.')}<View style={s.form}><Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address"/><Button onPress={()=>{if(!email.trim())return Alert.alert('Email needed','Enter your email address.');setResetSent(true);setPage('sent');}}>Send reset link</Button><Pressable onPress={()=>setPage('login')}><Text style={s.switch}>Remembered your password? <Text style={s.link}>Log in</Text></Text></Pressable></View><View style={s.homeLine}/></View>;
 return <View style={s.screen}>{top('Check your inbox','We’ve sent a reset link if an account exists for this email.')}<View style={s.success}><Text style={s.check}>✓</Text><Text style={s.slideTitle}>Reset link sent</Text><Text style={s.slideBody}>Check your email for the next steps.</Text></View><View style={s.form}><Button light onPress={()=>setPage('login')}>Back to log in</Button></View><View style={s.homeLine}/></View>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F6F3EC',paddingHorizontal:24},status:{marginTop:12,flexDirection:'row',justifyContent:'space-between'},statusText:{fontFamily:'Nunito_600SemiBold',fontSize:10,color:'#244B47'},skipLink:{fontFamily:'Nunito_800ExtraBold',fontSize:11,color:'#2F746B'},center:{flex:1,alignItems:'center',justifyContent:'center',paddingHorizontal:15},orb:{width:116,height:116,borderRadius:58,backgroundColor:'#DDF3EE',alignItems:'center',justifyContent:'center',marginBottom:28},splashGlow:{position:'absolute',width:190,height:190,borderRadius:95,backgroundColor:'#DDF3EE',top:'31%'},splashMascot:{width:150,height:180,marginBottom:8},tapHint:{fontFamily:'Nunito_600SemiBold',fontSize:10,color:'#71827D',marginTop:30},skip:{fontFamily:'Nunito_600SemiBold',fontSize:10,color:'#71827D',textAlign:'center'},face:{fontSize:48,color:'#2F746B'},brand:{fontFamily:'Nunito_800ExtraBold',fontSize:29,color:'#2F746B',marginTop:0},arabic:{fontSize:17,color:'#2F746B'},tag:{fontFamily:'Nunito_400Regular',fontSize:11,color:'#71827D',marginTop:9},bottom:{paddingBottom:12},homeLine:{width:54,height:4,borderRadius:4,backgroundColor:'#2F746B',alignSelf:'center',marginTop:20,marginBottom:5},fullHit:{height:10},slideTitle:{fontFamily:'Nunito_800ExtraBold',fontSize:20,color:'#244B47',textAlign:'center'},slideBody:{fontFamily:'Nunito_700Bold',fontSize:15,color:'#244B47',textAlign:'center',marginTop:4},small:{fontFamily:'Nunito_400Regular',fontSize:11,color:'#71827D',textAlign:'center',lineHeight:18,marginTop:14},dots:{flexDirection:'row',gap:8,marginTop:30},dot:{width:5,height:5,borderRadius:5,backgroundColor:'#D9A978'},dotOn:{width:18,backgroundColor:'#2F746B'},button:{backgroundColor:'#2F746B',borderRadius:12,paddingVertical:15,alignItems:'center',marginTop:14},buttonText:{fontFamily:'Nunito_800ExtraBold',fontSize:13,color:'#fff'},light:{backgroundColor:'#E5F3EF'},lightText:{color:'#2F746B'},form:{paddingTop:40,paddingBottom:35,flexGrow:1},welcome:{fontFamily:'Nunito_800ExtraBold',fontSize:25,color:'#244B47',textAlign:'center',marginTop:42},subcenter:{fontFamily:'Nunito_400Regular',fontSize:11,color:'#71827D',textAlign:'center',marginBottom:34},field:{marginBottom:14},label:{fontFamily:'Nunito_700Bold',fontSize:11,color:'#244B47',marginBottom:6},input:{height:48,backgroundColor:'#fff',borderRadius:11,paddingHorizontal:14,fontFamily:'Nunito_400Regular',fontSize:12,color:'#244B47',borderWidth:1,borderColor:'#E8E8E0'},forgot:{alignSelf:'flex-end',marginTop:-3,marginBottom:10},link:{color:'#2F746B',fontFamily:'Nunito_800ExtraBold'},or:{textAlign:'center',color:'#9AA7A1',fontSize:10,marginVertical:8},switch:{textAlign:'center',fontFamily:'Nunito_600SemiBold',fontSize:11,color:'#71827D',marginTop:22},legal:{fontSize:9,color:'#9AA7A1',textAlign:'center',marginTop:20,lineHeight:14},preview:{fontSize:11,color:'#2F746B',textAlign:'center',marginTop:18},top:{paddingTop:25},back:{fontSize:28,color:'#2F746B'},heading:{fontFamily:'Nunito_800ExtraBold',fontSize:21,color:'#244B47',marginTop:14},sub:{fontFamily:'Nunito_400Regular',fontSize:11,color:'#71827D',marginTop:4},hint:{fontSize:9,color:'#71827D'},success:{flex:1,alignItems:'center',justifyContent:'center'},check:{width:72,height:72,borderRadius:36,backgroundColor:'#E5F3EF',color:'#2F746B',fontSize:36,textAlign:'center',textAlignVertical:'center',overflow:'hidden',marginBottom:22}
});
