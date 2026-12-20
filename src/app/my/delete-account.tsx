import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router } from 'expo-router';
import { AppText as Text } from '@/components/FontSize';
import { SettingFrame, SettingButton } from '@/components/SettingFrame';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { client } from '@/lib/auth';
import { saveOwnCode, savePendingCode } from '@/lib/family';

const reasons = ['서비스 이용이 적어요', '원하는 기능이 없어요', '개인정보가 걱정돼요', '기타'];
export default function DeleteAccountScreen() {
  const [reason, setReason] = useState<string | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    if (!client || busy || !acknowledged) return;
    setConfirmOpen(false); setBusy(true); setError('');
    try {
      const { data: session, error: sessionError } = await client.auth.getSession();
      if (sessionError || !session.session?.access_token) throw sessionError || new Error('NO_SESSION');
      const { data, error: deleteError } = await client.functions.invoke('delete-account', { headers: { Authorization: `Bearer ${session.session.access_token}` }, body: {} });
      if (deleteError || data?.deleted !== true) throw deleteError || new Error('DELETE_NOT_CONFIRMED');
      await client.auth.signOut({ scope: 'local' });
      await Promise.all([saveOwnCode(null), savePendingCode(null)]);
      router.replace('/?preview=start');
    } catch (e) { setError(`탈퇴를 완료하지 못했어요. 오류 코드: ${e instanceof Error ? e.message : 'unknown'}. 잠시 후 다시 시도해 주세요.`); }
    finally { setBusy(false); }
  }
  return <SettingFrame title="회원 탈퇴" footer={<SettingButton label={busy ? '처리 중…' : '탈퇴 계속하기'} disabled={!acknowledged || busy} onPress={() => setConfirmOpen(true)} />}>
    <Text style={styles.heading}>회원 탈퇴 전 확인해 주세요</Text>
    <Text style={styles.note}>탈퇴하면 내 계정과 연결 정보가 삭제되며, 서비스 이용이 종료됩니다.</Text>
    <View style={styles.list}><Text style={styles.note}>• 가족 연결 및 서비스 이용 권한이 해제됩니다.</Text><Text style={styles.note}>• 내가 작성한 문답과 사진은 복구할 수 없습니다.</Text><Text style={styles.note}>• 남은 가족의 문답과 사진은 보관됩니다.</Text></View>
    <Text style={styles.heading}>탈퇴 사유 (선택)</Text>
    <View style={styles.reasons}>{reasons.map(item => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ selected: reason === item }} onPress={() => setReason(item)} style={[styles.reason, reason === item && styles.reasonSelected]}><Text style={styles.reasonText}>{item}</Text></Pressable>)}</View>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acknowledged }} onPress={() => setAcknowledged(value => !value)} style={styles.checkRow}><View style={[styles.checkbox, acknowledged && styles.checkboxChecked]}>{acknowledged && <Text style={styles.checkmark}>✓</Text>}</View><Text style={styles.checkText}>위 내용을 확인했으며 탈퇴를 진행합니다.</Text></Pressable>
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <ConfirmSheet visible={confirmOpen} badge="계정 · 회원 탈퇴" title="정말 탈퇴할까요?" message="내 계정과 내가 작성한 문답·사진은 영구 삭제됩니다. 남은 가족의 기록은 보관됩니다." cancelLabel="계정 유지" confirmLabel="회원 탈퇴하기" darkCancel onCancel={() => setConfirmOpen(false)} onConfirm={() => void remove()} />
  </SettingFrame>;
}
const styles = StyleSheet.create({ heading: { color: '#45362E', fontSize: 14, fontWeight: '700' }, note: { color: '#6B5C52', fontSize: 13, lineHeight: 22 }, list: { gap: 7 }, reasons: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }, reason: { paddingVertical: 3 }, reasonSelected: { borderBottomColor: '#C76348', borderBottomWidth: 1 }, reasonText: { color: '#6B5C52', fontSize: 13 }, checkRow: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44 }, checkbox: { width: 18, height: 18, borderWidth: 1, borderColor: '#8B6F61', borderRadius: 3, alignItems: 'center', justifyContent: 'center' }, checkboxChecked: { backgroundColor: '#FA7959', borderColor: '#FA7959' }, checkmark: { color: '#35241E', fontSize: 13, fontWeight: '700' }, checkText: { color: '#35241E', fontSize: 14, fontWeight: '700', flexShrink: 1 }, error: { color: '#C24830', fontSize: 13, lineHeight: 21 } });
