import { PhotoImage } from '@/components/PhotoImage';
import { useCallback, useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, type Family } from '@/lib/family';
import { getMemories, getMemorySummary, type Memory } from '@/lib/memories';
import { client } from '@/lib/auth';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

export default function MemoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const [photosOpen, setPhotosOpen] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState(false);
  const [summaryRetry, setSummaryRetry] = useState(0);
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    try {
      const [f, user] = await Promise.all([getMyFamily(true), client?.auth.getUser()]);
      if (!isCurrent()) return;
      if (!f) return router.replace('/home');
      const item = (await getMemories(f.family_id, id)).find(x => x.id === id);
      if (!isCurrent()) return;
      if (!item) throw new Error('이 문답을 볼 수 없어요. 두 사람의 답변이 모두 모였는지 확인해 주세요.');
      setMemory(item); setFamily(f); setUserId(user?.data.user?.id || ''); setError('');
    } catch (e) { if (isCurrent()) setError(e instanceof Error ? e.message : '지난 문답을 불러오지 못했어요.'); }
  }, [id]);
  const load = useFocusedTask(loadTask);
  useEffect(() => {
    if (!memory?.id) return;
    let active = true;
    setSummary(null); setSummaryError(false);
    getMemorySummary(memory.id).then(value => { if (active) setSummary(value); }).catch(() => { if (active) setSummaryError(true); });
    return () => { active = false; };
  }, [memory?.id, summaryRetry]);
  const date = memory?.date ? `${Number(memory.date.slice(5, 7))}월 ${Number(memory.date.slice(-2))}일` : '';
  const answers = memory?.answers.slice().sort((a, b) => Number(a.author_id !== userId) - Number(b.author_id !== userId)) || [];
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="추억 보관함으로 돌아가기" onPress={() => router.dismissTo('/memories')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>지난 문답</Text><View style={styles.back} /></View>
    {memory && family ? <><ScrollView contentContainerStyle={styles.content}>
      <View style={styles.question}><Text style={styles.date}>{date} · 가족</Text><Text style={styles.prompt}>{memory.prompt}</Text></View>
      {answers.map(answer => {
        const mine = answer.author_id === userId;
        return <View key={answer.id} style={styles.answer}><Text style={styles.name}>{mine ? `나 · ${family.partner_nickname_for_me || '나'}` : family.nickname_for_partner}</Text><Text style={styles.text}>{answer.content}</Text></View>;
      })}
      <View style={styles.summary}><Text style={styles.summaryTitle}>AI 요약 다시보기</Text>{summary ? <Text style={styles.summaryText}>{summary}</Text> : summaryError ? <><Text style={styles.summaryText}>지금은 요약을 불러오지 못했어요.</Text><Pressable accessibilityRole="button" onPress={() => setSummaryRetry(value => value + 1)}><Text style={styles.retry}>다시 시도하기</Text></Pressable></> : <ContentSkeleton variant="summary" />}<Text style={styles.summaryNote}>AI가 만든 요약이에요. 정확한 내용은 위 답변에서 확인해 주세요.</Text></View>
      {!!memory.photos.length && <Pressable accessibilityRole="button" accessibilityLabel={`첨부 사진 ${memory.photos.length}장 보기`} onPress={() => setPhotosOpen(true)} style={styles.photoRow}><PhotoImage uri={memory.photos[0].url} storagePath={memory.photos[0].storage_path} style={styles.thumbnail} resizeMode="cover" compact /><Text style={styles.photoLabel}>첨부 사진 {memory.photos.length}장 보기</Text><Text style={styles.chevron}>›</Text></Pressable>}
    </ScrollView><View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}><Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/memories/share', params: { id } })} style={styles.primary}><Text style={styles.primaryText}>공유 이미지 미리보기</Text></Pressable></View>
      <Modal transparent visible={photosOpen} animationType="fade" onRequestClose={() => setPhotosOpen(false)}><View style={styles.overlay}><View style={styles.sheet}><View style={styles.sheetHeader}><Text style={styles.sheetTitle}>첨부 사진 {memory.photos.length}장</Text><Pressable accessibilityRole="button" accessibilityLabel="사진 닫기" onPress={() => setPhotosOpen(false)}><Text style={styles.close}>×</Text></Pressable></View><ScrollView contentContainerStyle={styles.photoList}>{memory.photos.map(photo => <View key={photo.id} style={styles.photoItem}><PhotoImage uri={photo.url} storagePath={photo.storage_path} resizeMode="contain" style={styles.photo} />{!!photo.caption && <Text style={styles.caption}>{photo.caption}</Text>}</View>)}</ScrollView></View></View></Modal>
    </> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.retry}>다시 시도하기</Text></Pressable></View> : <ContentSkeleton variant="detail" inset />}
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center' }, header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }, back: { width: 44, height: 44, justifyContent: 'center' }, backText: { fontSize: 30, color: '#35241E' }, shareText: { fontSize: 15, color: '#753E2E', fontWeight: '700' }, headerTitle: { fontSize: 17, fontWeight: '700', color: '#35241E' }, content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 28, gap: 12 }, question: { backgroundColor: '#FBE6D9', borderRadius: 19, padding: 16, gap: 7 }, date: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, prompt: { color: '#35241E', fontSize: 20, lineHeight: 29, fontWeight: '700' }, answer: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 17, padding: 16, backgroundColor: '#FFFCF6', gap: 10 }, answerHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 }, avatar: { width: 24, height: 24 }, name: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, text: { color: '#35241E', fontSize: 15, lineHeight: 24 }, photoBox: { gap: 5 }, photo: { width: '100%', height: 190, borderRadius: 12, backgroundColor: '#F5EADF' }, caption: { color: '#654B3F', fontSize: 12 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 }, error: { color: '#C2452D', textAlign: 'center' }, retry: { color: '#753E2E', fontWeight: '700' } ,
  summary: { backgroundColor: '#E8F0E5', borderRadius: 17, padding: 16, gap: 7 },
  summaryTitle: { color: '#375841', fontSize: 15, fontWeight: '800' },
  summaryText: { color: '#35241E', fontSize: 14, lineHeight: 22 },
  summaryNote: { color: '#6F5246', fontSize: 12, lineHeight: 19 },
  photoRow: { minHeight: 60, borderRadius: 14, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumbnail: { width: 42, height: 42, borderRadius: 10 },
  photoLabel: { flex: 1, color: '#35241E', fontSize: 14 },
  chevron: { color: '#753E2E', fontSize: 23 },
  footer: { paddingHorizontal: 24, paddingTop: 8 },
  primary: { minHeight: 54, borderRadius: 15, backgroundColor: '#FA7959', alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#35241E', fontSize: 16, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: '#34241ECC', justifyContent: 'center', paddingHorizontal: 18 },
  sheet: { maxHeight: '85%', backgroundColor: colors.background, borderRadius: 20, padding: 16, gap: 10 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { color: '#35241E', fontSize: 17, fontWeight: '700' },
  close: { color: '#35241E', fontSize: 28, paddingHorizontal: 8 },
  photoList: { gap: 14 },
  photoItem: { gap: 7 },
});
