import { useState } from 'react';
import { Redirect } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { ContentSkeleton, type SkeletonVariant } from '@/components/ContentSkeleton';
const variants: SkeletonVariant[] = ['home','list','profile','question','editor','answers','detail','share','exam','titles','family','notifications','summary','album','invite'];
export default function LoadingPreview() {
  const [variant, setVariant] = useState<SkeletonVariant>('home');
  if (!__DEV__) return <Redirect href="/home" />;
  return <View style={{flex:1,backgroundColor:'#FCF3E3'}}><ScrollView horizontal style={{flexGrow:0,maxHeight:48}}>{variants.map(value => <Pressable key={value} accessibilityRole="button" onPress={() => setVariant(value)} style={{padding:12,backgroundColor:value===variant?'#FBE6D9':'#FFFCF6'}}><Text>{value}</Text></Pressable>)}</ScrollView><ContentSkeleton key={variant} variant={variant} immediate inset={variant !== 'home'} /></View>;
}
