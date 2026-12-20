import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SettingFrame } from '@/components/SettingFrame';
import { disconnectFamily, getMyFamily, type Family } from '@/lib/family';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { ConfirmSheet } from '@/components/ConfirmSheet';

export default function FamilyManagementScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  async function disconnect() {
    setConfirmOpen(false);
    setBusy(true); setError('');
    try { await disconnectFamily(); setBusy(false); router.replace('/home'); }
    catch { setError('연결을 해제하지 못했어요. 다시 시도해 주세요.'); setBusy(false); }
  }
  useFocusEffect(useCallback(() => {
    let active = true;
    setError('');
    void getMyFamily().then(value => { if (active) { setFamily(value); setLoaded(true); } })
      .catch(() => { if (active) setError('가족 연결 정보를 불러오지 못했어요.'); });
    return () => { active = false; };
  }, [retry]));
  return <SettingFrame title="가족 연결 관리" backTo="/my">{family ? <><View style={styles.heading}><Text style={styles.eyebrow}>연결 관리</Text><Text style={styles.title}>우리 가족 연결</Text><Text style={styles.helper}>누구와 문답을 나누고 있는지 확인할 수 있어요.</Text></View><View style={styles.card}><View style={styles.row}><Text style={styles.label}>연결된 가족</Text><Text style={styles.badge}>✓ 연결 중</Text></View><View style={styles.divider} /><View style={styles.row}><View style={styles.avatarBackground}><Image source={family.partner_role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /></View><View><Text style={styles.label}>{family.nickname_for_partner}</Text><Text style={styles.helper}>서로 연결된 가족</Text></View></View></View>{family.status === 'connected' && <View style={styles.card}><Text style={styles.tag}>연결 변경</Text><Text style={styles.label}>가족 연결 해제</Text><Text style={styles.helper}>이 가족과의 연결을 끝낼 수 있어요. 이 기기에서 로그아웃하는 것과는 달라요.</Text><Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmOpen(true)} style={styles.unlink}><Text style={styles.unlinkText}>가족 연결 해제하기</Text></Pressable></View>}{!!error && <Text accessibilityRole="alert" style={styles.helper}>{error}</Text>}<ConfirmSheet visible={confirmOpen} badge="가족 연결 · 연결 해제" title="가족 연결을 해제할까요?" message={`${family.nickname_for_partner}님과의 연결을 끊으면 이 가족과 새 문답을 나눌 수 없어요. 기존 기록은 보관되며 같은 두 사람이 다시 연결하면 볼 수 있어요.`} cancelLabel="가족 연결 유지" confirmLabel="가족 연결 해제" darkCancel onCancel={() => setConfirmOpen(false)} onConfirm={() => void disconnect()} /></> : error ? <View style={styles.heading}><Text accessibilityRole="alert" style={styles.helper}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setRetry(value => value + 1)} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={styles.label}>다시 시도하기</Text></Pressable></View> : loaded ? <View style={styles.heading}><Text style={styles.eyebrow}>연결 관리</Text><Text style={styles.title}>연결된 가족이 없어요</Text><Text style={styles.helper}>계정은 그대로 유지돼요. 기존 문답과 사진은 추억 보관함에서 계속 볼 수 있어요.</Text><View style={styles.card}><Text style={styles.label}>가족과 다시 연결하기</Text><Text style={styles.helper}>카카오톡으로 재연결 요청을 보내 주세요. 상대방이 수락하면 이전 역할 그대로 다시 연결돼요.</Text><Pressable accessibilityRole="button" onPress={() => router.push("/reconnect")} style={[styles.unlink, { backgroundColor: "#FA7959", borderColor: "#FA7959" }]}><Text style={styles.unlinkText}>가족 초대하기</Text></Pressable></View></View> : <ContentSkeleton variant="family" />}</SettingFrame>;
}
const styles = StyleSheet.create({ eyebrow: { color: '#753E2E', fontSize: 12, lineHeight: 18, fontWeight: '700' }, avatarBackground: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FBE6D9', alignItems: 'center', justifyContent: 'center' }, heading: { gap: 6 }, title: { color: '#35241E', fontSize: 27, lineHeight: 36, fontWeight: '700' }, helper: { color: '#6F5246', fontSize: 14, lineHeight: 22 }, card: { padding: 16, gap: 12, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, label: { color: '#35241E', fontSize: 16, fontWeight: '700' }, badge: { marginLeft: 'auto', color: '#375841', backgroundColor: '#E5EEE2', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, fontSize: 12, fontWeight: '700' }, divider: { height: 1, backgroundColor: '#E8D1C3' }, avatar: { width: 40, height: 46 }, tag: { alignSelf: 'flex-start', backgroundColor: '#FBE6D9', paddingHorizontal: 9, paddingVertical: 5, color: '#753E2E', fontSize: 12, fontWeight: '700', borderRadius: 9, overflow: 'hidden' }, unlink: { minHeight: 48, borderColor: '#C76348', borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, unlinkText: { color: '#873E29', fontWeight: '700', fontSize: 15 } });
