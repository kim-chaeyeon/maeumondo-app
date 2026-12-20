import { useCallback, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SettingButton, SettingFrame } from '@/components/SettingFrame';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, updatePartnerNickname, type Family } from '@/lib/family';

export default function NicknameScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const dirty = useRef(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    void getMyFamily().then(f => { if (!active) return; if (!f) return router.dismissTo('/my'); setFamily(f); !dirty.current && setValue(f.nickname_for_partner || ''); setError(''); }).catch(() => { if (active) setError('가족 정보를 불러오지 못했어요.'); });
    return () => { active = false; };
  }, [retry]));
  async function save() {
    if (!value.trim() || value.trim().length > 20) return setError('애칭을 1~20자로 입력해 주세요.');
    setBusy(true); setError('');
    try { await updatePartnerNickname(value); router.dismissTo('/my'); }
    catch { setError('애칭을 저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <SettingFrame title="상대 애칭 재설정" footer={<SettingButton label={busy ? '저장 중…' : '애칭 저장하기'} disabled={busy || !family} onPress={() => void save()} />}>
    <View style={styles.heading}><Text style={styles.eyebrow}>애칭 설정</Text><Text style={styles.title}>가족을 부르는 이름</Text><Text style={styles.helper}>가족 화면에서 상대를 부를 때 쓰는 이름이에요.</Text></View>
    {family ? <View style={styles.card}><View style={styles.row}><Image source={family?.partner_role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={styles.avatar} /><View><Text style={styles.helper}>지금 쓰는 애칭</Text><Text style={styles.current}>{family.nickname_for_partner}</Text></View></View></View> : !error ? <ContentSkeleton variant="summary" message="가족 정보를 불러오고 있어요." /> : <Pressable accessibilityRole="button" style={{ minHeight: 44 }} onPress={() => setRetry(x => x + 1)}><Text style={styles.label}>다시 불러오기</Text></Pressable>}
    <View style={styles.card}><Text style={styles.label}>새 애칭</Text><TextInput editable={!!family && !busy} accessibilityLabel="새 애칭" value={value} onChangeText={text => { dirty.current = true; setValue(text); }} maxLength={20} style={styles.input} /><Text style={styles.helper}>저장하면 새 애칭이 가족 화면에 표시돼요.</Text></View>
    {!!error && <Text style={styles.error}>{error}</Text>}
  </SettingFrame>;
}
const styles = StyleSheet.create({ heading: { gap: 6 }, eyebrow: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, title: { color: '#35241E', fontSize: 24, fontWeight: '700' }, helper: { color: '#6F5246', fontSize: 14, lineHeight: 22 }, card: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20, padding: 16, gap: 8 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, avatar: { width: 48, height: 48 }, current: { color: '#35241E', fontSize: 17, fontWeight: '700' }, label: { color: '#35241E', fontSize: 15, fontWeight: '700' }, input: { height: 48, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#FA7959', borderRadius: 12, paddingHorizontal: 12, color: '#35241E', fontSize: 16 }, error: { color: '#C2452D', fontSize: 14 } });
