import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { client, expoGo, login } from '@/lib/auth';
import { colors } from '@/theme/colors';

export function KakaoLogin({ afterLogin = '/setup', label = '카카오로 시작하기' }: {
  afterLogin?: '/setup' | '/invite/preview'; label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function handlePress() {
    if (busy) return;
    if (!client) return setMessage('카카오 로그인 연결을 준비하고 있어요.');
    if (expoGo) return setMessage('로그인은 개발용 앱이나 웹에서 확인해 주세요.');
    setBusy(true);
    setMessage('');
    try {
      if (!(await login())) setMessage('로그인을 취소했어요.');
      else if (Platform.OS !== 'web') router.replace(afterLogin);
    } catch {
      setMessage('로그인에 실패했어요. 다시 시도해 주세요.');
    } finally { setBusy(false); }
  }

  return (
    <View style={styles.area}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={handlePress} style={styles.login}>
        {!busy && <Image source={require('../../assets/figma/kakao.png')} style={{ width: 34, height: 34 }} />}
        <Text style={styles.label}>{busy ? '확인 중…' : label}</Text>
      </Pressable>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: '96%', maxWidth: 400, marginTop: 14, gap: 10 },
  login: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.kakao, borderRadius: 22, minHeight: 60, justifyContent: 'center', padding: 12 },
  label: { color: colors.introText, textAlign: 'center', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  message: { color: colors.introText, textAlign: 'center', fontSize: 16 },
});
