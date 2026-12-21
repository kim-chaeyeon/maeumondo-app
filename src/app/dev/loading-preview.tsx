import { useState } from 'react';
import { OnboardingSkeleton, type OnboardingVariant } from '@/components/OnboardingSkeleton';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { ContentSkeleton, type SkeletonVariant } from '@/components/ContentSkeleton';
const variants: SkeletonVariant[] = ['start','setup','invite-code','invite-preview','invite-nickname','invite-send','invite-waiting','invite-connected','home','list','profile','question','editor','answers','detail','share','exam','titles','family','notifications','summary','album','invite'];
export default function LoadingPreview() {
  const { variant: requested } = useLocalSearchParams<{ variant?: string }>();
  const [variant, setVariant] = useState<SkeletonVariant>(variants.includes(requested as SkeletonVariant) ? requested as SkeletonVariant : 'home');
  if (!__DEV__) return <Redirect href="/home" />;
  return <View style={{flex:1,backgroundColor:'#FCF3E3'}}><ScrollView horizontal style={{flexGrow:0,maxHeight:48}}>{variants.map(value => <Pressable key={value} accessibilityRole="button" onPress={() => setVariant(value)} style={{padding:12,backgroundColor:value===variant?'#FBE6D9':'#FFFCF6'}}><Text>{value}</Text></Pressable>)}</ScrollView>{variant === 'start' || variant === 'setup' || variant.startsWith('invite-') ? <OnboardingSkeleton key={variant} variant={variant as OnboardingVariant} /> : <ContentSkeleton key={variant} variant={variant} immediate inset={variant !== 'home'} />}</View>;
}
