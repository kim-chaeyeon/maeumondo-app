import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SettingButton, SettingFrame } from '@/components/SettingFrame';
import { disconnectFamily, getMyFamily, type Family } from '@/lib/family';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { confirmAction } from '@/lib/confirm-action';

export default function FamilyManagementScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  async function disconnect() {
    if (!await confirmAction('가족 연결을 해제할까요?', '서로의 문답·사진·시험 기록은 보관됩니다. 같은 두 사람이 다시 연결하면 이전 기록을 이어서 볼 수 있어요.', true)) return;
    setBusy(true); setError('');
    try { await disconnectFamily(); router.replace('/setup'); }
    catch { setError('연결을 해제하지 못했어요. 다시 시도해 주세요.'); setBusy(false); }
  }
  useFocusEffect(useCallback(() => {
    let active = true;
    setError('');
    void getMyFamily().then(value => { if (active) { setFamily(value); setLoaded(true); } })
      .catch(() => { if (active) setError('가족 연결 정보를 불러오지 못했어요.'); });
    return () => { active = false; };
  }, [retry]));
  return <SettingFrame title="가족 연결 관리" footer={family?.status === 'connected' ? <SettingButton label={busy ? '처리 중…' : '가족 연결 해제'} onPress={() => void disconnect()} disabled={busy} /> : undefined}>{family ? <><View style={styles.heading}><Text style={styles.eyebrow}>연결 관리</Text><Text style={styles.title}>우리 가족 연결</Text><Text style={styles.helper}>누구와 문답을 나누고 있는지 확인할 수 있어요.</Text></View><View style={styles.card}><View style={styles.row}><Text style={styles.label}>연결된 가족</Text><Text style={styles.badge}>✓ 연결 중</Text></View><View style={styles.divider} /><View style={styles.row}><View style={styles.avatarBackground}><Image source={family.partner_role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /></View><View><Text style={styles.label}>{family.nickname_for_partner}</Text><Text style={styles.helper}>서로 연결된 가족</Text></View></View></View>{!!error && <Text accessibilityRole="alert" style={styles.helper}>{error}</Text>}</> : error ? <View style={styles.heading}><Text accessibilityRole="alert" style={styles.helper}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry(value => value + 1)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={styles.label}>다시 시도하기</Text></Pressable></View> : loaded ? <Text style={styles.helper}>아직 연결된 가족이 없어요.</Text> : <ContentSkeleton variant="family" />}</SettingFrame>;
}
const styles = StyleSheet.create({ eyebrow: { color: '#753E2E', fontSize: 12, lineHeight: 18, fontWeight: '700' }, avatarBackground: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FBE6D9', alignItems: 'center', justifyContent: 'center' }, heading: { gap: 6 }, title: { color: '#35241E', fontSize: 27, lineHeight: 36, fontWeight: '700' }, helper: { color: '#6F5246', fontSize: 14, lineHeight: 22 }, card: { padding: 16, gap: 12, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, label: { color: '#35241E', fontSize: 16, fontWeight: '700' }, badge: { marginLeft: 'auto', color: '#375841', backgroundColor: '#E5EEE2', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, fontSize: 12, fontWeight: '700' }, divider: { height: 1, backgroundColor: '#E8D1C3' }, avatar: { width: 40, height: 46 } });
