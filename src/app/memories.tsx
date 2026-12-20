import { PhotoImage } from '@/components/PhotoImage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, FlatList, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily } from '@/lib/family';
import { getMemories, type Memory } from '@/lib/memories';
import type { Reaction } from '@/lib/questions';
import { colors } from '@/theme/colors';
import { BottomNav } from '@/components/BottomNav';

type MemoryRow = { key: string; item: Memory; file: (Memory['photos'][number] & { memory: Memory }) | null };
type Mode = 'records' | 'photos';
type EmotionFilter = Reaction | 'excited' | 'all';
const reactionOptions: { value: Exclude<EmotionFilter, 'all'>; label: string }[] = [{ value: 'touched', label: '뭉클해요' }, { value: 'thanks', label: '고마워요' }, { value: 'funny', label: '웃겨요' }, { value: 'excited', label: '설레요' }];
const matchesEmotion = (item: Memory, emotion: EmotionFilter) => emotion === 'all' || (emotion === 'excited' ? item.answers.some(answer => /설레|두근|기대/.test(answer.content)) : item.reactions.includes(emotion));
export default function MemoriesScreen() {
  const [items, setItems] = useState<Memory[] | null>(null);
  const [mode, setMode] = useState<Mode>('records');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const requestId = useRef(0);
  const [refreshing, setRefreshing] = useState(false);
  const [month, setMonth] = useState('all');
  const [reaction, setReaction] = useState<EmotionFilter>('all');
  const [keyword, setKeyword] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [draftMonth, setDraftMonth] = useState('all');
  const [draftCategory, setDraftCategory] = useState('');
  const [category, setCategory] = useState('');
  const [draftReaction, setDraftReaction] = useState<EmotionFilter>('all');
  const [draftKeyword, setDraftKeyword] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const id = ++requestId.current;
    setRefreshing(true);
    try {
      const family = await getMyFamily(true);
      if (id !== requestId.current) return;
      if (!family) return router.replace('/home');
      const next = await getMemories(family.family_id);
      if (id === requestId.current) { setItems(next); setError(''); }
    } catch (e) { if (id === requestId.current) setError(e instanceof Error ? e.message : '추억을 불러오지 못했어요.'); }
    finally { if (id === requestId.current) setRefreshing(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); return () => { requestId.current += 1; }; }, [load]));
  const months = useMemo(() => Array.from(new Set((items || []).map(x => x.date.slice(0, 7)))), [items]);
  const listMonthTitle = month !== 'all' ? `${Number(month.slice(5))}월 문답` : months.length === 1 ? `${Number(months[0].slice(5))}월 문답` : '모든 문답';
  const visible = useMemo(() => (items || []).filter(item => (month === 'all' || item.date.startsWith(month)) && matchesEmotion(item, reaction) && (!category || [item.prompt, ...item.answers.map(a => a.content)].some(x => x.includes(category))) && (!keyword || [item.prompt, ...item.answers.map(a => a.content), ...item.photos.map(p => p.caption || '')].some(x => x.toLocaleLowerCase().includes(keyword.toLocaleLowerCase()))) && (!search || [item.prompt, ...item.answers.map(a => a.content)].some(x => x.toLocaleLowerCase().includes(search.toLocaleLowerCase())))), [items, month, reaction, category, keyword, search]);
  const photos = useMemo(() => visible.flatMap(item => item.photos.map(file => ({ ...file, memory: item }))), [visible]);
  const hasFilter = !!search || !!keyword || !!category || month !== 'all' || reaction !== 'all';
  const resetFilter = () => { setQuery(''); setSearch(''); setMonth('all'); setReaction('all'); setCategory(''); setKeyword(''); setDraftKeyword(''); setDraftCategory(''); };
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.fixedHeader}>
      <View style={styles.heading}><Text style={styles.title}>추억 보관함</Text><Text style={styles.subtitle}>함께 나눈 이야기를 다시 꺼내 보세요.</Text></View>
      <View style={styles.switch}>{(['records', 'photos'] as const).map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: mode === value }} onPress={() => setMode(value)} style={[styles.switchItem, mode === value && styles.switchActive]}><Text style={[styles.switchText, mode === value && styles.activeText]}>{value === 'records' ? '문답 기록' : '사진첩'}</Text></Pressable>)}</View>
      {mode === 'records' && <View style={styles.search}><TextInput accessibilityLabel="질문·답변 검색" placeholder="질문·답변 검색" placeholderTextColor="#654B3F" value={query} onChangeText={setQuery} onSubmitEditing={() => setSearch(query.trim())} style={styles.input} /><Pressable accessibilityRole="button" onPress={() => setSearch(query.trim())} style={styles.searchButton}><Text style={styles.searchButtonText}>검색</Text></Pressable></View>}
    </View>
    <FlatList<MemoryRow>
      key={mode}
      style={{ flex: 1 }} contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      data={mode === 'records' ? visible.map(item => ({ key: item.id, item, file: null })) : photos.map(file => ({ key: file.id, item: file.memory, file }))}
      keyExtractor={row => row.key}
      initialNumToRender={8} maxToRenderPerBatch={8} windowSize={5}
      refreshing={refreshing && items !== null} onRefresh={() => void load()}
      ItemSeparatorComponent={() => <View style={{ height: 3 }} />}
      ListHeaderComponent={<View style={{ gap: 14, marginBottom: 14 }}>
        {!!items && !!error && <View accessibilityRole="alert" style={styles.empty}><Text style={styles.emptyText}>새 목록을 가져오지 못했어요. 기존 추억은 계속 볼 수 있어요.</Text><Pressable disabled={refreshing} onPress={() => void load()} style={styles.searchButton}><Text style={styles.searchButtonText}>{refreshing ? '확인 중…' : '다시 시도하기'}</Text></Pressable></View>}
        {items !== null && (mode === 'records' ? <><View style={styles.listHeading}><Text style={styles.monthTitle}>{listMonthTitle}</Text><Pressable accessibilityRole="button" onPress={() => { setDraftMonth(month); setDraftReaction(reaction); setDraftKeyword(keyword); setDraftCategory(category); setFilterOpen(true); }} style={styles.filter}><Text style={styles.filterText}>필터 설정</Text></Pressable></View>
          {hasFilter && <View style={styles.chips}>{!!search && <Text style={styles.chip}>검색 · {search}</Text>}{month !== 'all' && <Text style={styles.chip}>{Number(month.slice(5))}월</Text>}{!!category && <Text style={styles.chip}>키워드 · {category}</Text>}{reaction !== 'all' && <Text style={styles.chip}>{reactionOptions.find(x => x.value === reaction)?.label}</Text>}{!!keyword && <Text style={styles.chip}>키워드 · {keyword}</Text>}<Text style={styles.chip}>결과 {visible.length}개</Text><Pressable onPress={resetFilter}><Text style={styles.clear}>초기화</Text></Pressable></View>}
</> : <><View style={styles.listHeading}><Text style={styles.monthTitle}>{photos.length ? `${Number(photos[0].memory.date.slice(5, 7))}월 사진` : '추억 사진'}</Text><Text style={styles.photoCount}>사진 {photos.length}장</Text></View></>)}
      </View>}
      renderItem={({ item: { item, file } }) => file ? (<View style={styles.photoCard}><PhotoImage uri={file.url} storagePath={file.storage_path} style={styles.photoCardImage} resizeMode="cover" /><Text style={styles.photoCardDate}>{Number(file.memory.date.slice(5, 7))}월 {Number(file.memory.date.slice(-2))}일 · 가족</Text><Text style={styles.photoCardPrompt}>{file.memory.prompt}</Text><Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/memories/detail', params: { id: file.memory.id } })} style={styles.photoCardButton}><Text style={styles.photoCardButtonText}>사진이 담긴 문답 열기 ›</Text></Pressable></View>) : (<Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/memories/detail', params: { id: item.id } })} style={styles.record}><View style={styles.day}><Text style={styles.dayText}>{Number(item.date.slice(-2))}일</Text></View><View style={styles.recordBody}><Text style={styles.prompt} numberOfLines={2}>{item.prompt}</Text><Text style={styles.recordMeta}>{item.photos.length ? `사진 ${item.photos.length}장` : '함께 답한 문답'}</Text></View><Text style={styles.chevron}>›</Text></Pressable>)}
      ListEmptyComponent={items === null && !error ? <ContentSkeleton variant={mode === 'photos' ? 'album' : 'list'} /> : items === null && error ? <View style={styles.empty}><Text style={styles.emptyTitle}>추억을 불러오지 못했어요</Text><Text style={styles.emptyText}>{error}</Text><Pressable style={styles.primary} onPress={() => void load()}><Text style={styles.primaryText}>다시 시도하기</Text></Pressable></View> : <Empty filtered={hasFilter} photos={mode === 'photos'} onPress={() => { if (hasFilter) resetFilter(); else router.push('/question'); }} />}
      ListFooterComponent={mode === 'photos' && photos.length ? <Text style={styles.photoFootnote}>문답에 첨부한 사진을 날짜별로 볼 수 있어요.</Text> : undefined}
    />
    <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}><View style={styles.modalShade}><Pressable style={styles.modalBackdrop} onPress={() => setFilterOpen(false)} /><View style={styles.modalPanel}><View style={styles.modalHeading}><Text style={styles.modalTitle}>문답 필터</Text><Pressable onPress={() => setFilterOpen(false)} style={styles.closeButton}><Text style={styles.closeText}>닫기</Text></Pressable></View><View style={styles.selectionBar}><Text style={styles.selectionText}>선택한 조건</Text><Text style={styles.selectionText}>{Number(!!draftCategory) + Number(draftReaction !== 'all')}개</Text></View><Text style={styles.modalLabel}>키워드</Text><View style={styles.modalChoices}>{['가족', '일상', '음식', '여행'].map(value => <Pressable key={value} accessibilityRole="checkbox" accessibilityState={{ checked: draftCategory === value }} onPress={() => setDraftCategory(draftCategory === value ? '' : value)} style={[styles.choice, draftCategory === value && styles.choiceActive]}><Text style={styles.choiceText}>{draftCategory === value ? '✓ ' : ''}{value}</Text></Pressable>)}</View><Text style={styles.modalLabel}>감정</Text><View style={styles.modalChoices}>{reactionOptions.map(option => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected: draftReaction === option.value }} onPress={() => setDraftReaction(draftReaction === option.value ? 'all' : option.value as EmotionFilter)} style={[styles.choice, draftReaction === option.value && styles.choiceActive]}><Text style={styles.choiceText}>{draftReaction === option.value ? '✓ ' : ''}{option.label}</Text></Pressable>)}</View><View style={styles.modalActions}><Pressable style={styles.resetButton} onPress={() => { setDraftCategory(''); setDraftReaction('all'); }}><Text style={styles.resetText}>선택 해제</Text></Pressable><Pressable style={[styles.primary, styles.applyButton]} onPress={() => { setCategory(draftCategory); setReaction(draftReaction); setMonth('all'); setFilterOpen(false); }}><Text style={styles.primaryText}>문답 {((items || []).filter(item => (!draftCategory || [item.prompt, ...item.answers.map(a => a.content)].some(x => x.includes(draftCategory))) && matchesEmotion(item, draftReaction) && (!search || [item.prompt, ...item.answers.map(a => a.content)].some(x => x.toLocaleLowerCase().includes(search.toLocaleLowerCase()))) && (!keyword || [item.prompt, ...item.answers.map(a => a.content), ...item.photos.map(p => p.caption || '')].some(x => x.toLocaleLowerCase().includes(keyword.toLocaleLowerCase()))))).length}개 보기</Text></Pressable></View></View></View></Modal>
    <BottomNav active="photo" />
  </View></SafeAreaView>;
}
function Empty({ filtered, photos = false, onPress }: { filtered: boolean; photos?: boolean; onPress: () => void }) {
  return <View style={styles.empty}><Image source={require('../../assets/figma/characters/holding-hands.png')} resizeMode="contain" style={styles.emptyImage} /><Text style={styles.emptyTitle}>{filtered ? '조건에 맞는 문답이 없어요' : photos ? '아직 모인 사진이 없어요' : '아직 저장된 문답이 없어요'}</Text><Text style={styles.emptyText}>{filtered ? '다른 검색어를 입력하거나 필터를 해제해 다시 찾아보세요.' : '두 사람의 답변이 모두 모이면 여기에서 다시 볼 수 있어요.'}</Text><Pressable accessibilityRole="button" onPress={onPress} style={styles.primary}><Text style={styles.primaryText}>{filtered ? '검색어·필터 초기화' : '오늘의 질문으로 가기'}</Text></Pressable></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, maxWidth: 420, width: '100%', alignSelf: 'center' }, fixedHeader: { paddingHorizontal: 24, paddingTop: 15, paddingBottom: 14, gap: 14, backgroundColor: colors.background }, content: { paddingHorizontal: 24, paddingTop: 0, paddingBottom: 24, gap: 14 }, heading: { gap: 4 }, title: { color: '#35241E', fontSize: 29, fontWeight: '700', lineHeight: 39 }, subtitle: { color: '#6F5246', fontSize: 14, lineHeight: 22 },
  switch: { flexDirection: 'row', padding: 4, gap: 4, backgroundColor: '#F3E5D6', borderRadius: 15 }, switchItem: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, switchActive: { backgroundColor: '#FFFCF6' }, switchText: { color: '#6F5246', fontSize: 14, fontWeight: '700' }, activeText: { color: '#753E2E' },
  search: { minHeight: 52, borderRadius: 13, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4 }, input: { flex: 1, minWidth: 0, color: '#35241E', fontSize: 15, outlineStyle: 'none' } as any, searchButton: { minHeight: 44, paddingHorizontal: 13, borderRadius: 10, backgroundColor: '#FBE6D9', justifyContent: 'center' }, searchButtonText: { color: '#753E2E', fontSize: 14, fontWeight: '700' },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, monthTitle: { color: '#35241E', fontSize: 17, fontWeight: '700' }, filter: { width: 90, height: 44, borderRadius: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', alignItems: 'center', justifyContent: 'center' }, filterText: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, chips: { flexWrap: 'wrap', flexDirection: 'row', alignItems: 'center', gap: 7 }, chip: { color: '#71422D', backgroundColor: '#FBE6D9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, fontSize: 12, fontWeight: '700' }, clear: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  record: { minHeight: 62, borderRadius: 14, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 10, paddingVertical: 8 }, day: { width: 48, borderRadius: 9, backgroundColor: '#F5EADF', paddingVertical: 4 }, dayText: { color: '#6F5246', fontSize: 12, fontWeight: '700', textAlign: 'center' }, recordBody: { flex: 1, gap: 3 }, prompt: { color: '#35241E', fontSize: 14, fontWeight: '700', lineHeight: 21 }, recordMeta: { color: '#6F5246', fontSize: 11 }, chevron: { color: '#753E2E', fontSize: 23 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, photoTile: { width: '31%', gap: 4 }, photo: { width: '100%', aspectRatio: 1, borderRadius: 12 }, photoDate: { color: '#6F5246', fontSize: 11 },
  empty: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 21, padding: 17, alignItems: 'center', gap: 9 }, emptyImage: { width: 153, height: 114 }, emptyTitle: { color: '#35241E', fontSize: 20, fontWeight: '700', textAlign: 'center' }, emptyText: { color: '#654B3F', fontSize: 14, lineHeight: 23, textAlign: 'center' }, primary: { backgroundColor: '#FA7959', borderRadius: 15, minHeight: 52, width: '100%', justifyContent: 'center', alignItems: 'center' }, primaryText: { color: '#35241E', fontSize: 15, fontWeight: '700' },
  tabBar: { minHeight: 72, borderTopWidth: 1, borderTopColor: '#DDD0BE', backgroundColor: '#FFFAF1', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabIcon: { width: 50, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, tabActive: { backgroundColor: '#FBE6D9' }, icon: { width: 21, height: 21 }, tabText: { color: '#6F5246', fontSize: 11 },
  modalShade: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#35241E66' }, modalBackdrop: { flex: 1 }, modalPanel: { backgroundColor: '#FFF5E5', borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 24, paddingBottom: 38, gap: 17 }, modalTitle: { color: '#35241E', fontSize: 23, fontWeight: '700' }, modalLabel: { color: '#35241E', fontSize: 16, fontWeight: '700' }, modalChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 12, paddingHorizontal: 15, minHeight: 40, justifyContent: 'center', backgroundColor: '#FFFCF6' }, choiceActive: { borderColor: '#FA7959', backgroundColor: '#FBE6D9' }, choiceText: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, filterHint: { color: '#6F5246', fontSize: 13 }, keywordInput: { minHeight: 48, borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 12, backgroundColor: '#FFFCF6', color: '#35241E', paddingHorizontal: 14, fontSize: 14, outlineStyle: 'none' } as any,
  photoCount: { color: '#6F5246', backgroundColor: '#F4E8DA', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 7, fontSize: 12, fontWeight: '700' },
  photoCards: { gap: 13 }, photoCard: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 20, backgroundColor: '#FFFCF6', padding: 13, gap: 11 }, photoCardImage: { width: '100%', aspectRatio: 1.35, borderRadius: 14 }, photoCardDate: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, photoCardPrompt: { color: '#35241E', fontSize: 16, fontWeight: '700', lineHeight: 24 }, photoCardButton: { backgroundColor: '#FBE6D9', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 12, minHeight: 46, alignItems: 'center', justifyContent: 'center' }, photoCardButtonText: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, photoFootnote: { color: '#6F5246', textAlign: 'center', fontSize: 13, marginTop: 6 },
  modalHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, closeButton: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 10, backgroundColor: '#FFFCF6', paddingHorizontal: 13, paddingVertical: 10 }, closeText: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, selectionBar: { backgroundColor: '#FBE6D9', borderRadius: 12, padding: 12, flexDirection: 'row', justifyContent: 'space-between' }, selectionText: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, modalActions: { flexDirection: 'row', gap: 8 }, resetButton: { minHeight: 52, borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 12, backgroundColor: '#FFFCF6', paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, resetText: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, applyButton: { flex: 1, width: undefined },
});
