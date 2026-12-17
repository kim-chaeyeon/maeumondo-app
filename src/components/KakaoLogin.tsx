import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { client, expoGo, login, watchRefresh } from '@/lib/auth';
import { colors } from '@/theme/colors';

export function KakaoLogin() {
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(Boolean(client));
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!client) return;
    const stop = watchRefresh();
    const { data } = client.auth.onAuthStateChange((event, session) => {
      setId(session?.user.id ?? '');
      if (event === 'INITIAL_SESSION') setBusy(false);
    });
    return () => { data.subscription.unsubscribe(); stop?.(); };
  }, []);

  useEffect(() => {
    if (!client || !id) return;
    let active = true;
    setMessage('프로필을 확인하고 있어요.');
    client.from('profiles').upsert({ id }, { onConflict: 'id', ignoreDuplicates: true })
      .then(({ error }) => {
        if (active) setMessage(error ? '프로필을 저장하지 못했어요. 다시 로그인해 주세요.' : '로그인했어요.');
      });
    return () => { active = false; };
  }, [id]);

  async function handlePress() {
    if (busy) return;
    if (!client) return setMessage('카카오 로그인 연결을 준비하고 있어요.');
    if (expoGo && !id) return setMessage('로그인은 개발용 앱이나 웹에서 확인해 주세요.');
    setBusy(true);
    setMessage('');
    try {
      if (id) {
        const { error } = await client.auth.signOut({ scope: 'local' });
        if (error) throw error;
        setMessage('로그아웃했어요.');
      } else if (!(await login())) setMessage('로그인을 취소했어요.');
    } catch {
      setMessage(id ? '로그아웃에 실패했어요. 다시 시도해 주세요.' : '로그인에 실패했어요. 다시 시도해 주세요.');
    } finally { setBusy(false); }
  }

  return (
    <View style={styles.area}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={handlePress}
        style={id ? styles.logout : styles.login}>
        {!id && !busy && <Image source={require('../../assets/figma/kakao.png')} style={{ width: 34, height: 34 }} />}
        <Text style={styles.label}>{busy ? '확인 중…' : id ? '로그아웃' : '카카오로 시작하기'}</Text>
      </Pressable>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: '96%', maxWidth: 400, marginTop: 14, gap: 10 },
  login: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.kakao, borderRadius: 22, minHeight: 60, justifyContent: 'center', padding: 12 },
  logout: { backgroundColor: colors.card, borderRadius: 16, padding: 16 },
  label: { color: colors.introText, textAlign: 'center', fontWeight: '700', fontSize: 16, flexShrink: 1 },
  message: { color: colors.introText, textAlign: 'center', fontSize: 16 },
});
