import { useEffect, useState } from 'react';
import { getMyFamily } from '@/lib/family';
import { getExamState } from '@/lib/exam';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText as Text } from '@/components/FontSize';
import { closeOverlay } from '@/lib/navigation';

export default function TicketPreview() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  const preview = __DEV__ && (state === 'earned' || state === 'locked');
  const [count, setCount] = useState<number | null>(preview ? state === 'earned' ? 5 : 2 : null);
  const [error, setError] = useState('');
  const [attempt,setAttempt]=useState(0);
  const [disconnected,setDisconnected] = useState(false);
  useEffect(() => {
    if (preview) return;
    let active = true;
    setError('');
    void (async () => {
      try {
        const family = await getMyFamily(true);
        if (!active) return;
        if (family?.status === 'closed') {
          setDisconnected(true);
          setError('가족과 다시 연결하면 함께 남긴 문답으로 시험에 도전할 수 있어요.');
          return;
        }
        const value = await getExamState();
        if (!active) return;
        if (['pending', 'playing', 'waiting_result', 'completed'].includes(value.status)) {
          router.replace('/exam'); return;
        }
        setCount(value.completed_questions ?? ((value.tickets || 0) > 0 ? 5 : 0));
      } catch { if (active) setError('문답 진행 상황을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'); }
    })();
    return () => { active = false; };
  }, [preview, attempt]);
  const earned = (count || 0) >= 5;
  if (count === null && !error) return <View style={{ flex: 1 }} accessibilityLabel="문답 진행 확인 중" />;
  return <View style={{ flex: 1 }}><View style={s.overlay}><ScrollView contentContainerStyle={s.center}><View style={s.card}>
    {count === null ? <><Text style={s.badge}>가족 능력 고사</Text><Image source={require('../../assets/figma/characters/clover-parent-note.png')} resizeMode="contain" style={{width:100,height:100}}/><Text style={s.title}>{disconnected?'가족과 다시 연결해요':'잠시 연결이 어려워요'}</Text><Text style={s.description}>{error}</Text><Pressable accessibilityRole="button" style={s.primary} onPress={()=>disconnected?router.replace('/reconnect'):setAttempt(n=>n+1)}><Text style={s.primaryText}>{disconnected?'가족에게 재연결 요청하기':'다시 시도하기'}</Text></Pressable><Pressable accessibilityRole="button" style={s.secondary} onPress={closeOverlay}><Text style={s.secondaryText}>홈으로 돌아가기</Text></Pressable></> : <><Text style={[s.badge, earned && s.green]}>{earned ? '✓ 도전 가능' : '가족 능력 고사'}</Text>
    {earned && <View style={s.artBox}><Image source={require('../../assets/figma/exam/ticket.png')} resizeMode="contain" style={s.art} /></View>}
    <Text style={s.title}>{earned ? '가족 능력 고사' : `문답 ${5 - (count || 0)}개를 더 완성하면\n도전할 수 있어요`}</Text>
    <Text style={s.description}>{earned ? '문답을 모두 채웠어요.\n이제 우리 가족을 더 알아볼 시간이에요!' : '문답 5개를 완성하면\n가족 능력 고사에 도전할 수 있어요.'}</Text>
    <View style={s.progress}><View style={s.row}><Text style={s.label}>문답 진행 상황</Text><Text style={[s.count, earned && { color: '#35563E' }]}>{Math.min(count || 0, 5)} / 5 완료</Text></View><View style={s.segments}>{[0,1,2,3,4].map(n => <View key={n} style={[s.segment, (earned || n < (count || 0)) && { backgroundColor: earned ? '#35563E' : '#FA7959' }]} />)}</View></View>
    <Pressable accessibilityRole="button" style={s.primary} onPress={() => router.replace(earned ? (preview ? '/exam?preview=ready' : '/exam?start=1') : '/question')}><Text style={s.primaryText}>{earned ? '가족 능력 고사 도전하기' : '오늘의 문답 보기'}</Text></Pressable>
    <Pressable accessibilityRole="button" style={s.secondary} onPress={closeOverlay}><Text style={s.secondaryText}>{earned ? '나중에 할래요' : '닫기'}</Text></Pressable>
  </>}</View></ScrollView></View></View>;
}
const s = StyleSheet.create({ overlay: { position: 'absolute', inset: 0, backgroundColor: '#35241E99' }, center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }, card: { width: '100%', maxWidth: 312, borderRadius: 28, backgroundColor: '#FFF8EB', padding: 20, gap: 16, alignItems: 'center' }, badge: { backgroundColor: '#FBE6D9', color: '#753E2E', borderRadius: 20, paddingHorizontal: 24, paddingVertical: 6, fontSize: 12, fontWeight: '700', overflow: 'hidden' }, green: { backgroundColor: '#E5EDDF', color: '#35563E' }, title: { color: '#35241E', fontSize: 24, lineHeight: 32, fontWeight: '700', textAlign: 'center', letterSpacing: -0.6 }, description: { color: '#6F5246', fontSize: 14, lineHeight: 23, textAlign: 'center' }, artBox: { width: '100%', height: 138, borderRadius: 18, backgroundColor: '#FBE6D9', alignItems: 'center', justifyContent: 'center' }, art: { width: 203, height: 134 }, progress: { width: '100%', padding: 14, gap: 16, borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 15, backgroundColor: '#FFFCF6' }, row: { flexDirection: 'row', justifyContent: 'space-between' }, label: { color: '#35241E', fontSize: 12, fontWeight: '700' }, count: { color: '#753E2E', fontSize: 12, fontWeight: '700' }, segments: { flexDirection: 'row', gap: 6 }, segment: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E8D1C3' }, primary: { width: '100%', minHeight: 48, borderRadius: 14, backgroundColor: '#FA7959', justifyContent: 'center', alignItems: 'center' }, secondary: { width: '100%', minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: '#E8D1C3', justifyContent: 'center', alignItems: 'center', marginTop: -10 }, primaryText: { color: '#35241E', fontSize: 15, fontWeight: '700' }, secondaryText: { color: '#753E2E', fontSize: 15, fontWeight: '700' } });
