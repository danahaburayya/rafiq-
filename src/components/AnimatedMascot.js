
import React,{useEffect,useRef} from 'react';
import {Animated,Easing,Pressable,StyleSheet} from 'react-native';

/**
 * Keeps the supplied Rafiq artwork intact and animates the whole character.
 * Pressing the mascot triggers a short greeting bounce/wave-like sway.
 */
export default function AnimatedMascot({size=150,onPress,style,interactive=true,mode='idle',accessibilityLabel='Rafiq mascot'}) {
  const floatY=useRef(new Animated.Value(0)).current;
  const breathe=useRef(new Animated.Value(1)).current;
  const sway=useRef(new Animated.Value(0)).current;
  const greeting=useRef(new Animated.Value(0)).current;

  useEffect(()=>{
    const idle=Animated.loop(Animated.parallel([
      Animated.sequence([
        Animated.timing(floatY,{toValue:-5,duration:1500,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
        Animated.timing(floatY,{toValue:0,duration:1500,easing:Easing.inOut(Easing.sin),useNativeDriver:true})
      ]),
      Animated.sequence([
        Animated.timing(breathe,{toValue:1.025,duration:1500,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
        Animated.timing(breathe,{toValue:1,duration:1500,easing:Easing.inOut(Easing.sin),useNativeDriver:true})
      ]),
      Animated.sequence([
        Animated.timing(sway,{toValue:1,duration:1800,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
        Animated.timing(sway,{toValue:-1,duration:1800,easing:Easing.inOut(Easing.sin),useNativeDriver:true}),
        Animated.timing(sway,{toValue:0,duration:1800,easing:Easing.inOut(Easing.sin),useNativeDriver:true})
      ])
    ]));
    idle.start();
    if(mode==='greeting') {
      const intro=Animated.sequence([
        Animated.delay(350),
        Animated.timing(greeting,{toValue:1,duration:260,easing:Easing.out(Easing.back(2)),useNativeDriver:true}),
        Animated.timing(greeting,{toValue:0,duration:520,easing:Easing.inOut(Easing.quad),useNativeDriver:true})
      ]);
      intro.start();
    }
    return ()=>idle.stop();
  },[mode,floatY,breathe,sway,greeting]);

  const greet=()=>{
    greeting.stopAnimation();
    Animated.sequence([
      Animated.spring(greeting,{toValue:1,useNativeDriver:true,friction:3,tension:120}),
      Animated.sequence([
        Animated.timing(sway,{toValue:1,duration:110,useNativeDriver:true}),
        Animated.timing(sway,{toValue:-1,duration:110,useNativeDriver:true}),
        Animated.timing(sway,{toValue:0,duration:160,useNativeDriver:true})
      ]),
      Animated.spring(greeting,{toValue:0,useNativeDriver:true,friction:5})
    ]).start();
    onPress?.();
  };

  const image=<Animated.Image
    source={require('../../assets/mascot-happy.png')}
    resizeMode="contain"
    accessibilityLabel={accessibilityLabel}
    style={[
      styles.image,{width:size,height:size*1.2},
      style,
      {transform:[
        {translateY:Animated.add(floatY,Animated.multiply(greeting,-7))},
        {scale:Animated.multiply(breathe,Animated.add(1,Animated.multiply(greeting,0.055)))},
        {rotate:sway.interpolate({inputRange:[-1,1],outputRange:['-3deg','3deg']})}
      ]}
    ]}
  />;
  return interactive && onPress ? <Pressable onPress={greet} accessibilityRole="button" accessibilityLabel="Say hello to Rafiq">{image}</Pressable> : image;
}
const styles=StyleSheet.create({image:{alignSelf:'center'}});
