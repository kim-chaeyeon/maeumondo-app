import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { KakaoLogin } from '@/components/KakaoLogin';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { client, watchRefresh } from '@/lib/auth';

// Figma 360px 기준. 이미지와 문구의 기준 크기를 여기서 조절합니다.
const design = {
  width: 360,
  logoWidth: 242,
  familyWidth: 324,
  fontSize: 31,
  lineHeight: 38,
  gap: 10,
};

export default function StartScreen() {
  const [ready, setReady] = useState(!client);
  useEffect(() => {
    if (!client) return;
    const stop = watchRefresh();
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (session?.user) router.replace('/setup');
      else setReady(true);
    });
    return () => { data.subscription.unsubscribe(); stop?.(); };
  }, []);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeWidth = width - insets.left - insets.right;
  const safeHeight = height - insets.top - insets.bottom;
  // 짧은 화면에서는 그림부터 줄이고 글자 확대 시에는 스크롤을 허용합니다.
  const scale = Math.min(safeWidth / design.width, Math.max(0.72, safeHeight / 600), 1.2);
  const fontSize = Math.round(Math.max(24, Math.min(36, design.fontSize * scale)));
  const lineHeight = Math.ceil(fontSize * design.lineHeight / design.fontSize);

  if (!ready) return <SafeAreaView style={styles.screen} />;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { gap: Math.round(design.gap * scale) }]}
        contentInsetAdjustmentBehavior="never"
        alwaysBounceVertical={false}>
        <Image
          source={require('../../assets/figma/logo-start.png')}
          accessibilityLabel="마음온도"
          accessible
          resizeMode="contain"
          style={{ width: design.logoWidth * scale, height: 112 * scale }}
        />
        <Text accessibilityRole="header" style={[styles.title, { fontSize, lineHeight }]}>
          {'우리가 서로를\n알아가는 시간'}
        </Text>
        <Image
          source={require('../../assets/figma/characters/holding-hands.png')}
          resizeMode="contain"
          style={{ width: design.familyWidth * scale, height: 230 * scale }}
        />
        <KakaoLogin />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: '5%',
  },
  title: { color: colors.introText, textAlign: 'center', fontWeight: '700', width: '100%' },
});
