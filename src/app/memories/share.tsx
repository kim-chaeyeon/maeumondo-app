import { PhotoImage } from '@/components/PhotoImage';
import { useCallback, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import { AppText as Text } from '@/components/FontSize';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, type Family } from '@/lib/family';
import { getMemories, type Memory } from '@/lib/memories';
import { client } from '@/lib/auth';
import { colors } from '@/theme/colors';

export default function MemoryShareScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = useRef<React.ComponentRef<typeof View>>(null);
  const [memory, setMemory] = useState<Memory | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [userId, setUserId] = useState('');
  const [readyPhotos, setReadyPhotos] = useState<Record<string, boolean>>({});
  const allPhotosReady = !!memory && memory.photos.every(photo => readyPhotos[photo.storage_path || photo.id]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    (async () => {
      try {
        const [f, user] = await Promise.all([getMyFamily(true), client?.auth.getUser()]);
        if (!active) return;
        if (!f) return router.replace('/home');
        const item = (await getMemories(f.family_id, id)).find(x => x.id === id);
        if (!item) throw new Error('두 사람의 답변이 모인 문답만 저장할 수 있어요.');
        if (active) { setFamily(f); setMemory(item); setUserId(user?.data.user?.id || ''); setMessage(''); }
      } catch (error) { if (active) setMessage(error instanceof Error ? error.message : '문답을 불러오지 못했어요.'); }
    })();
    return () => { active = false; };
  }, [id]));

  const save = async () => {
    if (!card.current || !memory || saving || !allPhotosReady) return;
    setSaving(true); setMessage('');
    try {
      if (Platform.OS !== 'web') {
        const permission = await MediaLibrary.requestPermissionsAsync(true);
        if (!permission.granted) throw new Error('사진 저장 권한을 허용해 주세요.');
      }
      const uri = await captureRef(card.current, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.download = `마음온도-${memory.date}.png`;
        link.href = uri;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else await MediaLibrary.saveToLibraryAsync(uri);
      setMessage(Platform.OS === 'web' ? '이미지를 다운로드했어요.' : '사진첩에 저장했어요.');
    } catch (error) { setMessage(error instanceof Error ? error.message : '이미지를 저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { setSaving(false); }
  };

  const date = memory ? `${Number(memory.date.slice(5, 7))}월 ${Number(memory.date.slice(-2))}일` : '';
  const answers = memory?.answers.slice().sort((a, b) => Number(a.author_id !== userId) - Number(b.author_id !== userId)) || [];
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" onPress={() => router.dismissTo({ pathname: '/memories/detail', params: { id } })} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>공유 이미지 저장</Text><View style={styles.back} /></View>
    {memory && family ? <><ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.intro}>사진첩에 저장하기 전에 내용을 확인해 주세요.</Text>
      <View ref={card} collapsable={false} style={styles.card}>
        <View style={styles.cardTop}><Text style={styles.brand}>마음온도</Text><Text style={styles.date}>{date}</Text></View>
        {memory.photos.map(photo => <View key={photo.id} style={styles.photoWrap}><PhotoImage uri={photo.url} storagePath={photo.storage_path} style={styles.photo} resizeMode="contain" onReady={ready => setReadyPhotos(values => values[photo.storage_path || photo.id] === ready ? values : { ...values, [photo.storage_path || photo.id]: ready })} />{!!photo.caption && <Text style={styles.caption}>{photo.caption}</Text>}</View>)}
        <Text style={styles.prompt}>{memory.prompt}</Text>
        {answers.map(answer => {
          const mine = answer.author_id === userId;
          return <View key={answer.id} style={styles.answer}>
            <Text style={styles.name}>{mine ? family.partner_nickname_for_me || '나' : family.nickname_for_partner}</Text>
            <Text style={styles.answerText}>{answer.content}</Text>
          </View>;
        })}
      </View>
      <View style={styles.notice}><Text style={styles.noticeTitle}>저장 전 확인</Text><Text style={styles.noticeText}>두 사람의 애칭·답변·사진이 그대로 담겨요. 다른 사람에게 보내기 전에 가족과 상의해 주세요.</Text></View>
      {!!message && <Text accessibilityRole="alert" style={styles.message}>{message}</Text>}
    </ScrollView><Pressable accessibilityRole="button" disabled={saving || !allPhotosReady} onPress={() => void save()} style={[styles.saveButton, !allPhotosReady && { opacity: 0.55 }]}><Text style={styles.saveText}>{saving ? '저장 중...' : !allPhotosReady ? '사진을 불러오는 중…' : '내 사진첩에 저장'}</Text></Pressable></> : message ? <View style={styles.center}><Text style={styles.message}>{message}</Text></View> : <ContentSkeleton variant="share" inset />}
  </View></SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center' },
  header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }, back: { width: 44, height: 44, justifyContent: 'center' }, backText: { fontSize: 30, color: '#35241E' }, headerTitle: { fontSize: 17, fontWeight: '700', color: '#35241E' },
  content: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 28, gap: 16 }, intro: { fontSize: 14, color: '#6C5145', textAlign: 'center', lineHeight: 22 },
  card: { backgroundColor: '#FFFDF8', borderRadius: 20, borderWidth: 1, borderColor: '#E8D1C3', padding: 16, gap: 11 }, cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { color: '#753E2E', fontSize: 15, fontWeight: '800' }, date: { color: '#754537', fontSize: 12, fontWeight: '700' }, prompt: { color: '#35241E', fontSize: 19, lineHeight: 28, fontWeight: '800' }, answer: { gap: 5 }, name: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, answerText: { color: '#35241E', fontSize: 14, lineHeight: 22 }, photoWrap: { gap: 5 }, photo: { width: '100%', height: 160, maxHeight: 160, borderRadius: 12, backgroundColor: '#FFFCF6' }, caption: { color: '#654B3F', fontSize: 11 },
  notice: { backgroundColor: '#FBE6D9', borderRadius: 16, padding: 17, gap: 8 }, noticeTitle: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, noticeText: { color: '#6C5145', fontSize: 13, lineHeight: 20 }, message: { color: '#C2452D', fontSize: 13, lineHeight: 20, textAlign: 'center' }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  saveButton: { marginHorizontal: 24, marginBottom: 24, minHeight: 54, backgroundColor: '#FA7959', borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, saveText: { fontSize: 16, fontWeight: '800', color: '#35241E' },
});
