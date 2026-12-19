import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LoadingView } from '@/components/LoadingView';
import { getMyFamily, type Family } from '@/lib/family';
import { getMemories, type Memory } from '@/lib/memories';
import { client } from '@/lib/auth';
import { colors } from '@/theme/colors';

export default function MemoryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [userId, setUserId] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const [f, user] = await Promise.all([getMyFamily(), client?.auth.getUser()]);
      if (!f || f.status !== 'connected') return router.replace('/home');
      const item = (await getMemories(f.family_id)).find(x => x.id === id);
      if (!item) throw new Error('이 문답을 볼 수 없어요. 두 사람의 답변이 모두 모였는지 확인해 주세요.');
      setMemory(item); setFamily(f); setUserId(user?.data.user?.id || ''); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : '지난 문답을 불러오지 못했어요.'); }
  }, [id]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const date = memory?.date ? `${Number(memory.date.slice(5, 7))}월 ${Number(memory.date.slice(-2))}일` : '';
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" onPress={() => router.replace('/memories')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>지난 문답</Text><Pressable accessibilityRole="button" accessibilityLabel="공유 이미지 저장" onPress={() => router.push({ pathname: '/memories/share', params: { id } })} style={styles.back}><Text style={styles.shareText}>저장</Text></Pressable></View>
    {memory && family ? <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.question}><Text style={styles.date}>{date} · 오늘의 질문</Text><Text style={styles.prompt}>{memory.prompt}</Text></View>
      {memory.answers.sort((a, b) => Number(a.author_id !== userId) - Number(b.author_id !== userId)).map(answer => {
        const mine = answer.author_id === userId;
        const files = memory.photos.filter(file => file.answer_id === answer.id);
        return <View key={answer.id} style={styles.answer}><View style={styles.answerHeading}><Image source={mine ? family.role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png') : family.partner_role === 'parent' ? require('../../../assets/figma/characters/clover-parent.png') : require('../../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /><Text style={styles.name}>{mine ? '나' : family.nickname_for_partner}</Text></View><Text style={styles.text}>{answer.content}</Text>{files.map(file => <View key={file.id} style={styles.photoBox}><Image source={{ uri: file.url }} resizeMode="contain" style={styles.photo} />{!!file.caption && <Text style={styles.caption}>{file.caption}</Text>}</View>)}</View>;
      })}
    </ScrollView> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.retry}>다시 시도하기</Text></Pressable></View> : <LoadingView />}
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center' }, header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }, back: { width: 44, height: 44, justifyContent: 'center' }, backText: { fontSize: 30, color: '#35241E' }, shareText: { fontSize: 15, color: '#753E2E', fontWeight: '700' }, headerTitle: { fontSize: 17, fontWeight: '700', color: '#35241E' }, content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 28, gap: 12 }, question: { backgroundColor: '#FBE6D9', borderRadius: 19, padding: 16, gap: 7 }, date: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, prompt: { color: '#35241E', fontSize: 20, lineHeight: 29, fontWeight: '700' }, answer: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 17, padding: 16, backgroundColor: '#FFFCF6', gap: 10 }, answerHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 }, avatar: { width: 24, height: 24 }, name: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, text: { color: '#35241E', fontSize: 15, lineHeight: 24 }, photoBox: { gap: 5 }, photo: { width: '100%', height: 190, borderRadius: 12, backgroundColor: '#F5EADF' }, caption: { color: '#654B3F', fontSize: 12 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 }, error: { color: '#C2452D', textAlign: 'center' }, retry: { color: '#753E2E', fontWeight: '700' } });
