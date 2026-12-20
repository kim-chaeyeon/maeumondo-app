import { useCallback, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnswerStatus, PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getMyFamily, type Family } from '@/lib/family';
import { getTodayQuestion, type TodayQuestion } from '@/lib/questions';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

export default function QuestionScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [error, setError] = useState('');
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    setError('');
    try {
      const f = await getMyFamily();
      if (!isCurrent()) return;
      if (f?.status !== 'connected') return router.replace('/home');
      const q = await getTodayQuestion();
      if (isCurrent()) { setFamily(f); setQuestion(q); }
    } catch { if (isCurrent()) setError('오늘의 질문을 불러오지 못했어요.'); }
  }, []);
  const load = useFocusedTask(loadTask);

  const my = question?.my_answered || false;
  const partner = question?.partner_answered || false;
  let headline = '아직 답변이 없어요';
  let description = '기억나는 순간을 한 줄로 적어 보세요.';
  if (!my && partner) { headline = '상대의 답변은 잠겨 있어요'; description = `내 답변을 남기면 ${family?.nickname_for_partner || '가족'}의 이야기를 함께 볼 수 있어요.`; }
  if (my && !partner) { headline = '내 답변을 남겼어요'; description = `${family?.nickname_for_partner || '가족'}이 답변하기 전에는\n두 사람의 이야기가 열리지 않아요.`; }
  if (my && partner) { headline = '서로의 답변이 열렸어요'; description = '두 사람의 이야기를 함께 확인할 수 있어요.'; }
  const label = my && partner ? '서로의 답변 보기' : my ? '내 답변 보기' : '내 답변 작성하기';
  const next = () => router.push(my && partner ? '/answers' : '/answer');

  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question && family ? <QuestionScreenFrame title="오늘의 질문" backAction={() => router.replace('/home')} footer={<PrimaryButton label={label} onPress={next} />}>
      <QuestionHeading date={question.question_date} prompt={question.prompt} />
      <Text style={styles.sectionTitle}>가족의 답변</Text>
      <View style={styles.statusRow}><AnswerStatus name="나" answered={my} /><AnswerStatus name={family.nickname_for_partner} answered={partner} /></View>
      <View style={styles.message}><Text style={styles.headline}>{headline}</Text>{!my && partner && <View style={styles.locked}><View style={styles.lockedLine} /><View style={[styles.lockedLine, { width: '70%' }]} /></View>}<Text style={styles.description}>{description}</Text>{!my && !partner && <Text style={styles.description}>두 사람 모두 답하면 서로의 답변이 열려요.</Text>}{my && !partner && <Image source={require('../../assets/figma/characters/clover-parent.png')} style={styles.character} resizeMode="contain" />}</View>
    </QuestionScreenFrame> : error ? <View style={styles.error}><Text style={styles.description}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.retry}>다시 시도하기</Text></Pressable></View> : <QuestionScreenFrame title="오늘의 질문"><ContentSkeleton variant="question" /></QuestionScreenFrame>}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  sectionTitle: { color: colors.bodyText, fontSize: 18, fontWeight: '700' },
  statusRow: { flexDirection: 'row', gap: 9 },
  message: { backgroundColor: colors.selectionCard, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 16, padding: 17, gap: 8, minHeight: 112 },
  locked: { backgroundColor: colors.background, borderRadius: 9, padding: 11, gap: 7 },
  lockedLine: { width: '85%', height: 7, borderRadius: 5, backgroundColor: colors.unansweredBackground },
  character: { width: 58, height: 58, position: 'absolute', right: 8, bottom: 8 },
  headline: { color: colors.bodyText, fontSize: 16, fontWeight: '700' },
  description: { color: colors.secondaryText, fontSize: 13, lineHeight: 21 },
  error: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 20 },
  retry: { color: colors.questionAccent, fontWeight: '700' },
});
