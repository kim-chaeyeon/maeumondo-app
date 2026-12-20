import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router } from 'expo-router';
import { AppText as Text } from '@/components/FontSize';
import { SettingFrame } from '@/components/SettingFrame';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { client } from '@/lib/auth';
import { saveOwnCode, savePendingCode } from '@/lib/family';

export default function LogoutScreen() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function logout() {
    if (!client || busy) return;
    setConfirmOpen(false); setBusy(true); setError('');
    try {
      const { error: signoutError } = await client.auth.signOut({ scope: 'local' });
      if (signoutError) throw signoutError;
      await Promise.all([saveOwnCode(null), savePendingCode(null)]);
      router.replace('/?preview=start');
    } catch { setError('로그아웃하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <SettingFrame title="계정 설정"><View style={styles.heading}><Text style={styles.eyebrow}>계정 설정</Text><Text style={styles.title}>마음온도 계정</Text><Text style={styles.note}>계정에서 로그아웃할 수 있어요.</Text></View><View style={styles.card}><View style={styles.avatar}><Image source={require('../../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={styles.character} /></View><View><Text style={styles.note}>연결된 계정</Text><Text style={styles.cardTitle}>마음온도</Text></View></View><Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmOpen(true)} style={styles.open}><Text style={styles.openText}>이 기기에서 로그아웃</Text></Pressable>{!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}<ConfirmSheet visible={confirmOpen} badge="계정 · 이 기기" title="로그아웃할까요?" message="이 기기에서 계정 이용을 종료해요. 가족 연결을 해제하는 동작은 아니에요." cancelLabel="취소" confirmLabel="이 기기에서 로그아웃" onCancel={() => setConfirmOpen(false)} onConfirm={() => void logout()} /></SettingFrame>;
}
const styles = StyleSheet.create({ heading: { gap: 6 }, eyebrow: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, title: { color: '#35241E', fontSize: 27, lineHeight: 36, fontWeight: '700' }, note: { color: '#6F5246', fontSize: 14, lineHeight: 22 }, card: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FBE6D9', alignItems: 'center', justifyContent: 'center' }, character: { width: 39, height: 46 }, cardTitle: { color: '#35241E', fontSize: 18, fontWeight: '700' }, open: { minHeight: 50, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FA7959', borderRadius: 14 }, openText: { color: '#35241E', fontWeight: '700' }, error: { color: '#C24830', lineHeight: 22 } });
