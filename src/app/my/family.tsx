import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { useFocusEffect } from 'expo-router';
import { SettingFrame } from '@/components/SettingFrame';
import { getMyFamily, type Family } from '@/lib/family';
import { LoadingView } from '@/components/LoadingView';

export default function FamilyManagementScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  useFocusEffect(useCallback(() => { void getMyFamily().then(setFamily); }, []));
  return <SettingFrame title="가족 연결 관리">{family ? <><View style={styles.heading}><Text style={styles.title}>우리 가족 연결</Text><Text style={styles.helper}>지금 연결된 가족을 확인해 보세요.</Text></View><View style={styles.card}><View style={styles.row}><Text style={styles.label}>연결 상태</Text><Text style={styles.badge}>✓ 연결 중</Text></View><View style={styles.divider} /><View style={styles.row}><Image source={family.partner_role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /><View><Text style={styles.label}>{family.nickname_for_partner}</Text><Text style={styles.helper}>{family.partner_role === 'parent' ? '부모' : '자녀'}와 연결됐어요.</Text></View></View></View></> : <LoadingView />}</SettingFrame>;
}
const styles = StyleSheet.create({ heading: { gap: 6 }, title: { color: '#35241E', fontSize: 24, fontWeight: '700' }, helper: { color: '#6F5246', fontSize: 14, lineHeight: 22 }, card: { padding: 16, gap: 12, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, label: { color: '#35241E', fontSize: 16, fontWeight: '700' }, badge: { marginLeft: 'auto', color: '#375841', backgroundColor: '#E5EEE2', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, fontSize: 12, fontWeight: '700' }, divider: { height: 1, backgroundColor: '#E8D1C3' }, avatar: { width: 48, height: 48 } });
