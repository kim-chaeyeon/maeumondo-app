import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { KakaoLogin } from '@/components/KakaoLogin';
import { LoadingView } from '@/components/LoadingView';
import { Image, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';
import { client, completeWebLogin, watchRefresh } from '@/lib/auth';
import { getMyFamily, normalizeCode, readPendingCode, saveOwnCode, savePendingCode } from '@/lib/family';

// Figma 360px 기준. 이미지와 문구의 기준 크기를 여기서 조절합니다.
const design = {
  width: 360,
  logoWidth: 242,
  familyWidth: 324,
  fontSize: 31,
  lineHeight: 40,
};

export default function StartScreen() {
  const { preview, signout, code, auth } = useLocalSearchParams<{ preview?: string; signout?: string; code?: string; auth?: string }>();
  const showStart = preview === 'start';
  const [ready, setReady] = useState(!client);
  useEffect(() => {
    if (auth === 'callback') {
      void completeWebLogin().then(async () => {
        const family = await getMyFamily(true);
        if ((family?.status === 'connected' || family?.status === 'closed')) {
          await savePendingCode(null);
          return router.replace('/home');
        }
        router.replace(await readPendingCode() ? '/invite/nickname' : '/setup');
      })
        .catch(() => router.replace('/'));
      return;
    }
    const inviteCode = normalizeCode(typeof code === 'string' ? code : '');
    if (inviteCode.length === 12) void (async () => {
      try {
        const { data } = await client?.auth.getUser() ?? { data: null };
        if (data?.user) {
          const family = await getMyFamily(true);
          if ((family?.status === 'connected' || family?.status === 'closed')) {
            await savePendingCode(null);
            return router.replace('/home');
          }
        }
      } catch { /* Guest invite links still open the preview. */ }
      await savePendingCode(inviteCode);
      router.replace('/invite/preview');
    })();
  }, [code, auth]);
  useEffect(() => {
    if (signout !== '1') return;
    void Promise.all([client?.auth.signOut({ scope: 'local' }), saveOwnCode(null), savePendingCode(null)])
      .then(() => router.replace('/?preview=start'));
  }, [signout]);
  useEffect(() => {
    if (showStart) { setReady(true); return; }
    if (signout === '1' || auth === 'callback' || (typeof code === 'string' && normalizeCode(code).length === 12)) return;
    if (!client) return;
    const authClient = client;
    const stop = watchRefresh();
    let active = true;
    void (async () => {
      try {
        const { data: session } = await authClient.auth.getSession();
        if (!active) return;
        if (!session.session?.user) { setReady(true); return; }
        const { data: userResult, error: userError } = await authClient.auth.getUser();
        if (!active) return;
        if (userError || !userResult.user) {
          await authClient.auth.signOut({ scope: 'local' });
          if (active) setReady(true);
          return;
        }
        const family = await getMyFamily(true);
        if (!active) return;
        if ((family?.status === 'connected' || family?.status === 'closed')) {
          await savePendingCode(null);
          return router.replace('/home');
        }
        if (await readPendingCode()) return router.replace('/invite/preview');
        router.replace(family?.status === 'pending' ? '/invite/waiting' : '/setup');
      } catch { if (active) setReady(true); }
    })();
    return () => { active = false; stop?.(); };
  }, [showStart, signout, code, auth]);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeWidth = width - insets.left - insets.right;
  const safeHeight = height - insets.top - insets.bottom;
  // 짧은 화면에서는 그림부터 줄이고 글자 확대 시에는 스크롤을 허용합니다.
  const scale = Math.min(safeWidth / design.width, Math.max(0.72, safeHeight / 782), 1.2);
  const fontSize = Math.round(Math.max(24, Math.min(36, design.fontSize * scale)));
  const lineHeight = Math.ceil(fontSize * design.lineHeight / design.fontSize);

  if (!ready) return <LoadingView fullScreen />;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: (Platform.OS === 'web' ? 128 : 84) * scale }]}
        contentInsetAdjustmentBehavior="never"
        alwaysBounceVertical={false}>
        <Image
          source={require('../../assets/figma/logo-start.png')}
          accessibilityLabel="마음온도"
          accessible
          resizeMode="contain"
          style={{ width: design.logoWidth * scale, height: 112 * scale }}
        />
        <Text accessibilityRole="header" style={[styles.title, { fontSize, lineHeight, marginTop: 10 * scale }]}>
          {'우리가 서로를\n알아가는 시간'}
        </Text>
        <Image
          source={require('../../assets/figma/characters/holding-hands.png')}
          resizeMode="contain"
          style={{ width: design.familyWidth * scale, height: 230 * scale, marginTop: 7 * scale }}
        />
        <View style={{ width: 312 * scale, marginTop: 39 * scale }}><KakaoLogin /></View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/invite/code')} style={[styles.codeLink, { width: 312 * scale, marginTop: 12 * scale }]}>
          <Text style={styles.codeText}>가족에게 초대 코드를 받았나요?</Text>
          <Text style={[styles.codeText, styles.underline]} numberOfLines={1}>코드 입력하기</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primary },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingBottom: 16,
    paddingHorizontal: '5%',
  },
  title: { color: colors.introText, textAlign: 'center', fontWeight: '700', width: '100%' },
  codeLink: { minHeight: 48, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 7, rowGap: 4 },
  codeText: { color: colors.introText, fontSize: 13, textAlign: 'center' },
  underline: { textDecorationLine: 'underline', fontWeight: '700' },
});
