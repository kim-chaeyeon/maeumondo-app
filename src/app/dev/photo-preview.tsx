import { useState } from 'react';
import { Redirect } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { PhotoImage } from '@/components/PhotoImage';
import { ContentSkeleton } from '@/components/ContentSkeleton';
export default function PhotoPreview() {
  const [ready, setReady] = useState(false);
  if (!__DEV__) return <Redirect href="/home" />;
  return <ScrollView contentContainerStyle={{padding:24,gap:16,backgroundColor:'#FCF3E3'}}>
    <Text>사진 로딩·오류 점검 · 예시 데이터</Text>
    <Text>사진 로딩 모양</Text><View style={{height:190,borderRadius:16,overflow:'hidden'}}><ContentSkeleton variant="photo" immediate /></View>
    <Text>잘못된 이미지 · 재시도 확인</Text><PhotoImage uri="data:image/png;base64,invalid" style={{height:190,borderRadius:16}} onReady={setReady} />
    <Pressable accessibilityRole="button" disabled={!ready} style={{padding:16,opacity:ready?1:0.5}}><Text>사진 준비 후 저장</Text></Pressable>
  </ScrollView>;
}
