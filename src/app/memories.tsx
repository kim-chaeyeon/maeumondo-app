import { useCallback, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LoadingView } from '@/components/LoadingView';
import { getMyFamily } from '@/lib/family';
import { getMemories, type Memory } from '@/lib/memories';
import { colors } from '@/theme/colors';

const icons = { home: require('../../assets/figma/home/home.png'), photo: require('../../assets/figma/home/photo.png'), sheet: require('../../assets/figma/home/sheet.png'), user: require('../../assets/figma/home/user.png') };
type Mode = 'records' | 'photos';
export default function MemoriesScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<Memory[] | null>(null);
  const [mode, setMode] = useState<Mode>('records');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState('all');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const family = await getMyFamily();
      if (!family || family.status !== 'connected') return router.replace('/home');
      setItems(await getMemories(family.family_id)); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : '추억을 불러오지 못했어요.'); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const months = useMemo(() => Array.from(new Set((items || []).map(x => x.date.slice(0, 7)))), [items]);
  const visible = useMemo(() => (items || []).filter(item => (month === 'all' || item.date.startsWith(month)) && (!search || [item.prompt, ...item.answers.map(a => a.content)].some(x => x.toLocaleLowerCase().includes(search.toLocaleLowerCase())))), [items, month, search]);
  const photos = visible.flatMap(item => item.photos.map(file => ({ ...file, memory: item })));
  const hasFilter = !!search || month !== 'all';
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.heading}><Text style={styles.title}>추억 보관함</Text><Text style={styles.subtitle}>함께 나눈 이야기를 다시 꺼내 보세요.</Text></View>
      <View style={styles.switch}>{(['records', 'photos'] as const).map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: mode === value }} onPress={() => setMode(value)} style={[styles.switchItem, mode === value && styles.switchActive]}><Text style={[styles.switchText, mode === value && styles.activeText]}>{value === 'records' ? '문답 기록' : '사진첩'}</Text></Pressable>)}</View>
      {items === null && !error ? <LoadingView /> : error ? <View style={styles.empty}><Text style={styles.emptyTitle}>추억을 불러오지 못했어요</Text><Text style={styles.emptyText}>{error}</Text><Pressable style={styles.primary} onPress={() => void load()}><Text style={styles.primaryText}>다시 시도하기</Text></Pressable></View> : <>
        {mode === 'records' ? <>
          <View style={styles.search}><TextInput accessibilityLabel="질문·답변 검색" placeholder="질문·답변 검색" placeholderTextColor="#654B3F" value={query} onChangeText={setQuery} onSubmitEditing={() => setSearch(query.trim())} style={styles.input} /><Pressable accessibilityRole="button" onPress={() => setSearch(query.trim())} style={styles.searchButton}><Text style={styles.searchButtonText}>검색</Text></Pressable></View>
          <View style={styles.listHeading}><Text style={styles.monthTitle}>{month === 'all' ? `${new Date().getMonth() + 1}월 문답` : `${Number(month.slice(5))}월 문답`}</Text><Pressable accessibilityRole="button" onPress={() => setMonth(current => current === 'all' ? (months[0] || 'all') : months[(months.indexOf(current) + 1) % (months.length + 1)] || 'all')} style={styles.filter}><Text style={styles.filterText}>필터 설정</Text></Pressable></View>
          {hasFilter && <View style={styles.chips}><Text style={styles.chip}>{search ? `검색 · ${search}` : `${Number(month.slice(5))}월`}</Text><Text style={styles.chip}>{`결과 ${visible.length}개`}</Text><Pressable onPress={() => { setQuery(''); setSearch(''); setMonth('all'); }}><Text style={styles.clear}>초기화</Text></Pressable></View>}
          {visible.length ? visible.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/memories/detail', params: { id: item.id } })} style={styles.record}><View style={styles.day}><Text style={styles.dayText}>{Number(item.date.slice(-2))}일</Text></View><View style={styles.recordBody}><Text style={styles.prompt} numberOfLines={2}>{item.prompt}</Text><Text style={styles.recordMeta}>{item.photos.length ? `사진 ${item.photos.length}장` : '함께 답한 문답'}</Text></View><Text style={styles.chevron}>›</Text></Pressable>) : <Empty filtered={hasFilter} onPress={() => { if (hasFilter) { setQuery(''); setSearch(''); setMonth('all'); } else router.push('/question'); }} />}
        </> : photos.length ? <View style={styles.photoGrid}>{photos.map(file => <Pressable key={file.id} accessibilityRole="button" accessibilityLabel={`${file.memory.date} 추억 사진 보기`} onPress={() => router.push({ pathname: '/memories/detail', params: { id: file.memory.id } })} style={styles.photoTile}><Image source={{ uri: file.url }} style={styles.photo} resizeMode="cover" /><Text style={styles.photoDate}>{Number(file.memory.date.slice(5, 7))}월 {Number(file.memory.date.slice(-2))}일</Text></Pressable>)}</View> : <Empty filtered={false} photos onPress={() => router.push('/question')} />}
      </>}
    </ScrollView>
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 12) }]}><Tab icon={icons.home} label="홈" onPress={() => router.replace('/home')} /><Tab icon={icons.photo} label="추억" active onPress={() => {}} /><Tab icon={icons.sheet} label="시험" onPress={() => {}} /><Tab icon={icons.user} label="마이" onPress={() => router.push('/my')} /></View>
  </View></SafeAreaView>;
}
function Empty({ filtered, photos = false, onPress }: { filtered: boolean; photos?: boolean; onPress: () => void }) {
  return <View style={styles.empty}><Image source={require('../../assets/figma/characters/holding-hands.png')} resizeMode="contain" style={styles.emptyImage} /><Text style={styles.emptyTitle}>{filtered ? '조건에 맞는 문답이 없어요' : photos ? '아직 모인 사진이 없어요' : '아직 저장된 문답이 없어요'}</Text><Text style={styles.emptyText}>{filtered ? '다른 검색어를 입력하거나 필터를 해제해 다시 찾아보세요.' : '두 사람의 답변이 모두 모이면 여기에서 다시 볼 수 있어요.'}</Text><Pressable accessibilityRole="button" onPress={onPress} style={styles.primary}><Text style={styles.primaryText}>{filtered ? '검색어·필터 초기화' : '오늘의 질문으로 가기'}</Text></Pressable></View>;
}
function Tab({ icon, label, active = false, onPress }: { icon: number; label: string; active?: boolean; onPress: () => void }) { return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={styles.tab}><View style={[styles.tabIcon, active && styles.tabActive]}><Image source={icon} style={styles.icon} /></View><Text style={[styles.tabText, active && styles.activeText]}>{label}</Text></Pressable>; }
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, maxWidth: 420, width: '100%', alignSelf: 'center' }, content: { paddingHorizontal: 24, paddingTop: 15, paddingBottom: 24, gap: 14 }, heading: { gap: 4 }, title: { color: '#35241E', fontSize: 29, fontWeight: '700', lineHeight: 39 }, subtitle: { color: '#6F5246', fontSize: 14, lineHeight: 22 },
  switch: { flexDirection: 'row', padding: 4, gap: 4, backgroundColor: '#F3E5D6', borderRadius: 15 }, switchItem: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, switchActive: { backgroundColor: '#FFFCF6' }, switchText: { color: '#6F5246', fontSize: 14, fontWeight: '700' }, activeText: { color: '#753E2E' },
  search: { minHeight: 52, borderRadius: 13, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4 }, input: { flex: 1, minWidth: 0, color: '#35241E', fontSize: 15, outlineStyle: 'none' } as any, searchButton: { minHeight: 44, paddingHorizontal: 13, borderRadius: 10, backgroundColor: '#FBE6D9', justifyContent: 'center' }, searchButtonText: { color: '#753E2E', fontSize: 14, fontWeight: '700' },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, monthTitle: { color: '#35241E', fontSize: 17, fontWeight: '700' }, filter: { width: 90, height: 44, borderRadius: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', alignItems: 'center', justifyContent: 'center' }, filterText: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, chips: { flexDirection: 'row', alignItems: 'center', gap: 7 }, chip: { color: '#71422D', backgroundColor: '#FBE6D9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, fontSize: 12, fontWeight: '700' }, clear: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  record: { minHeight: 62, borderRadius: 14, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 10, paddingVertical: 8 }, day: { width: 48, borderRadius: 9, backgroundColor: '#F5EADF', paddingVertical: 4 }, dayText: { color: '#6F5246', fontSize: 12, fontWeight: '700', textAlign: 'center' }, recordBody: { flex: 1, gap: 3 }, prompt: { color: '#35241E', fontSize: 14, fontWeight: '700', lineHeight: 21 }, recordMeta: { color: '#6F5246', fontSize: 11 }, chevron: { color: '#753E2E', fontSize: 23 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, photoTile: { width: '31%', gap: 4 }, photo: { width: '100%', aspectRatio: 1, borderRadius: 12 }, photoDate: { color: '#6F5246', fontSize: 11 },
  empty: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 21, padding: 17, alignItems: 'center', gap: 9 }, emptyImage: { width: 153, height: 114 }, emptyTitle: { color: '#35241E', fontSize: 20, fontWeight: '700', textAlign: 'center' }, emptyText: { color: '#654B3F', fontSize: 14, lineHeight: 23, textAlign: 'center' }, primary: { backgroundColor: '#FA7959', borderRadius: 15, minHeight: 52, width: '100%', justifyContent: 'center', alignItems: 'center' }, primaryText: { color: '#35241E', fontSize: 15, fontWeight: '700' },
  tabBar: { minHeight: 72, borderTopWidth: 1, borderTopColor: '#DDD0BE', backgroundColor: '#FFFAF1', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabIcon: { width: 50, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, tabActive: { backgroundColor: '#FBE6D9' }, icon: { width: 21, height: 21 }, tabText: { color: '#6F5246', fontSize: 11 },
});
