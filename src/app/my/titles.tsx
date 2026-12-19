import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { router, useFocusEffect } from 'expo-router';
import { AppText as Text } from '@/components/FontSize';
import { SettingFrame, SettingButton } from '@/components/SettingFrame';
import { LoadingView } from '@/components/LoadingView';
import { getMyTitles } from '@/lib/exam';
import { client } from '@/lib/auth';

export default function TitlesScreen() {
  const [items, setItems] = useState<string[] | null>(null);
  const [selected, setSelected] = useState('');
  const [storageKey, setStorageKey] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    try {
      const titles = [...new Set((await getMyTitles()).map(item => item.title))];
      const session = await client?.auth.getSession();
      const id = session?.data.session?.user.id;
      if (!id) throw new Error('로그인을 확인해 주세요.');
      const key = `maeumondo-title-${id}`;
      const stored = Platform.OS === 'web' ? window.localStorage.getItem(key) : await SecureStore.getItemAsync(key);
      setStorageKey(key); setItems(titles); setSelected(stored && titles.includes(stored) ? stored : titles[0] || ''); setError('');
    } catch { setError('칭호를 불러오지 못했어요.'); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const save = async () => {
    setSaving(true);
    try { if (Platform.OS === 'web') window.localStorage.setItem(storageKey, selected); else await SecureStore.setItemAsync(storageKey, selected); router.replace('/my'); }
    catch { setError('칭호를 저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { setSaving(false); }
  };
  return <SettingFrame title="가족 칭호" footer={items?.length ? <SettingButton label="대표 칭호 저장" disabled={saving} onPress={() => void save()} /> : undefined}>
    {items ? <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.intro}><Text style={styles.eyebrow}>가족 능력 고사</Text><Text style={styles.heading}>획득한 가족 칭호</Text><Text style={styles.description}>함께 쌓은 추억만큼 칭호도 하나씩 늘어나요.</Text></View>
      {items.length ? <><View style={styles.hero}><View style={styles.row}><Text style={styles.medal}>🏅</Text><Text style={styles.badge}>대표 칭호</Text></View><Text style={styles.heroTitle}>{selected}</Text><Text style={styles.description}>가족 능력 고사에서 얻은 {items.length === 1 ? '첫 ' : ''}칭호예요.</Text></View><View style={styles.card}><Text style={styles.label}>획득한 칭호 · {items.length}개</Text>{items.map(title => <Pressable key={title} accessibilityRole="radio" accessibilityState={{ checked: title === selected }} onPress={() => setSelected(title)} style={[styles.option, title === selected && styles.selected]}><View style={styles.row}><Text style={styles.name}>{title}</Text>{title === selected && <Text style={styles.check}>✓</Text>}</View><Text style={styles.caption}>{title === selected ? '선택됨 · ' : ''}가족 능력 고사에서 획득</Text></Pressable>)}</View></> : <View style={styles.card}><Text style={styles.label}>아직 획득한 칭호가 없어요</Text><Text style={styles.description}>가족 능력 고사를 함께 풀면 칭호를 받을 수 있어요.</Text><SettingButton label="가족 능력 고사 보기" onPress={() => router.push('/exam')} /></View>}
      {!!error && <Text accessibilityRole="alert" style={styles.caption}>{error}</Text>}
    </ScrollView> : error ? <Pressable onPress={() => void load()}><Text>{error} 다시 시도하기</Text></Pressable> : <LoadingView />}
  </SettingFrame>;
}
const styles = StyleSheet.create({ content: { gap: 18, paddingBottom: 18 }, intro: { gap: 6 }, eyebrow: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: '#753E2E' }, heading: { fontSize: 27, lineHeight: 36, fontWeight: '700', color: '#35241E', letterSpacing: -0.6 }, description: { fontSize: 14, lineHeight: 22, color: '#6F5246' }, hero: { padding: 16, borderRadius: 20, backgroundColor: '#FBE6D9', gap: 7 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, medal: { fontSize: 28, lineHeight: 42 }, badge: { fontSize: 11, lineHeight: 17, color: '#753E2E', fontWeight: '700', backgroundColor: '#FFFCF6', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 4 }, heroTitle: { fontSize: 24, lineHeight: 34, fontWeight: '700', color: '#35241E' }, card: { padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', gap: 10 }, label: { fontSize: 15, lineHeight: 24, fontWeight: '700', color: '#35241E' }, option: { padding: 14, gap: 5, borderRadius: 15, borderWidth: 1, borderColor: '#E8D1C3' }, selected: { backgroundColor: '#FBE6D9', borderColor: '#FA7959' }, name: { flex: 1, fontSize: 16, lineHeight: 24, fontWeight: '700', color: '#35241E' }, check: { fontSize: 18, color: '#753E2E' }, caption: { fontSize: 13, lineHeight: 21, color: '#654B3F' } });
