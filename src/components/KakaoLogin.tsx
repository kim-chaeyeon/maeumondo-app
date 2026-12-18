import { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { client, expoGo, login } from '@/lib/auth';
import { colors } from '@/theme/colors';
import { LoadingView } from '@/components/LoadingView';

export function KakaoLogin({ afterLogin = '/setup', label = '카카오로 시작하기', compact = false }: {
  afterLogin?: '/setup' | '/invite/preview' | '/invite/nickname'; label?: string; compact?: boolean;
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
    <View style={[styles.area, compact && styles.compactArea]}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={handlePress} style={[styles.login, compact && styles.compactLogin]}>
        {busy ? <LoadingView size={42} /> : <><Image source={require('../../assets/figma/kakao.png')} style={{ width: compact ? 26 : 34, height: compact ? 26 : 34 }} /><Text style={styles.label}>{label}</Text></>}
      </Pressable>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: '96%', maxWidth: 400, marginTop: 14, gap: 10 },
  compactArea: { width: '100%', maxWidth: 420, marginTop: 0 },
  login: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.kakao, borderRadius: 22, minHeight: 60, justifyContent: 'center', padding: 12 },
  compactLogin: { minHeight: 54, borderRadius: 16 },
  label: { color: colors.introText, textAlign: 'center', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  message: { color: colors.introText, textAlign: 'center', fontSize: 16 },
});
