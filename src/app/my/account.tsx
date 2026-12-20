import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText as Text } from '@/components/FontSize';
import { SettingFrame, SettingButton } from '@/components/SettingFrame';
import { client } from '@/lib/auth';
import { saveOwnCode, savePendingCode } from '@/lib/family';
import { confirmAction } from '@/lib/confirm-action';

export default function AccountScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function logout() {
    if (!await confirmAction('로그아웃할까요?', '계정과 가족 기록은 그대로 남습니다.')) return;
    if (!client) return;
    setBusy(true); setError('');
    try {
      const { error: signoutError } = await client.auth.signOut({ scope: 'local' });
      if (signoutError) throw signoutError;
      await Promise.all([saveOwnCode(null), savePendingCode(null)]);
      router.replace('/?preview=start');
    } catch { setError('로그아웃하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  async function deleteAccount() {
    if (!await confirmAction('계정을 탈퇴할까요?', '내 답변·사진·댓글과 계정 정보가 영구 삭제됩니다. 남은 가족의 기록은 보관됩니다.', true)) return;
    if (!await confirmAction('정말 탈퇴할까요?', '삭제한 계정과 내 기록은 복구할 수 없습니다.', true)) return;
    if (!client) return;
    setBusy(true); setError('');
    try {
      const { data: session, error: sessionError } = await client.auth.getSession();
      if (sessionError || !session.session?.access_token) throw sessionError || new Error('NO_SESSION');
      const { error: deleteError } = await client.functions.invoke('delete-account', {
        headers: { Authorization: `Bearer ${session.session.access_token}` }, body: {},
      });
      if (deleteError) { const detail = await deleteError.context?.json?.().catch(() => null); throw new Error(detail?.error || deleteError.message); }
      await client.auth.signOut({ scope: 'local' });
      await Promise.all([saveOwnCode(null), savePendingCode(null)]);
      router.replace('/?preview=start');
    } catch (e) { setError(`탈퇴를 완료하지 못했어요. 오류 코드: ${e instanceof Error ? e.message : 'unknown'}. 잠시 후 다시 시도해 주세요.`); }
    finally { setBusy(false); }
  }
  return <SettingFrame title="계정 관리" backTo={from === 'setup' ? '/setup' : '/my'}>
    <View style={styles.heading}><Text style={styles.title}>계정 관리</Text><Text style={styles.note}>로그아웃해도 가족과 나눈 기록은 그대로 남아요.</Text></View>
    <SettingButton label={busy ? '처리 중…' : '로그아웃'} onPress={() => void logout()} disabled={busy} />
    <View style={styles.card}><Text style={styles.cardTitle}>계정 탈퇴</Text><Text style={styles.note}>내 계정과 내가 작성한 답변·사진을 삭제합니다. 남은 가족이 작성한 기록은 보관됩니다.</Text><Pressable accessibilityRole="button" disabled={busy} onPress={() => void deleteAccount()} style={styles.delete}><Text style={styles.deleteText}>계정 탈퇴하기</Text></Pressable></View>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </SettingFrame>;
}
const styles = StyleSheet.create({ heading: { gap: 8 }, title: { fontSize: 26, fontWeight: '700', color: '#35241E' }, note: { fontSize: 14, lineHeight: 22, color: '#6F5246' }, card: { padding: 18, gap: 12, borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 18, backgroundColor: '#FFFCF6' }, cardTitle: { fontSize: 17, fontWeight: '700', color: '#35241E' }, delete: { minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 14, borderWidth: 1, borderColor: '#C24830' }, deleteText: { color: '#C24830', fontWeight: '700' }, error: { color: '#C24830', lineHeight: 22 } });
