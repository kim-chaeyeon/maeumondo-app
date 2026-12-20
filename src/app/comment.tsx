import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { getTodayQuestion, getVisibleAnswers, getComments, addComment, type Answer, type AnswerComment, type TodayQuestion } from '@/lib/questions';
import { client } from '@/lib/auth';
import { getMyFamily } from '@/lib/family';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

export default function CommentScreen() {
  const { answerId } = useLocalSearchParams<{ answerId: string }>();
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [comments, setComments] = useState<AnswerComment[]>([]);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [partnerName, setPartnerName] = useState('가족');
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    try {
      const q = await getTodayQuestion();
      const family = await getMyFamily();
      if (!isCurrent()) return;
      if (!q.my_answered || !q.partner_answered) return router.replace('/question');
      const uid = (await client?.auth.getUser())?.data.user?.id;
      const rows = await getVisibleAnswers(q.id);
      const a = rows.find(row => row.id === answerId && row.author_id !== uid);
      if (!isCurrent()) return;
      if (!a) return router.dismissTo('/answers');
      const nextComments = await getComments(a.id);
      if (!isCurrent()) return;
      setQuestion(q); setAnswer(a); setPartnerName(family?.nickname_for_partner || '가족'); setComments(nextComments); setError('');
    } catch { if (isCurrent()) setError('댓글을 불러오지 못했어요.'); }
  }, [answerId]);
  const load = useFocusedTask(loadTask);
  async function submit() {
    if (!answer || busy) return;
    setBusy(true); setError('');
    try { await addComment(answer, content); setContent(''); setComments(await getComments(answer.id)); }
    catch(e) { setError(e instanceof Error ? e.message : '댓글 등록에 실패했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question && answer ? <QuestionScreenFrame title="한 줄 댓글" backAction={() => router.dismissTo('/answers')} footer={<PrimaryButton label={busy ? '등록 중…' : '댓글 등록하기'} onPress={() => void submit()} disabled={busy || !content.trim()} />}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
        <View style={styles.card}><Text style={styles.label}>{partnerName}의 답변</Text><Text style={styles.answerText}>{answer.content}</Text></View>
        <View style={styles.commentCard}><Text style={styles.label}>내 댓글</Text><TextInput value={content} onChangeText={setContent} multiline maxLength={100} placeholder="마음을 한 줄로 전해 보세요." placeholderTextColor={colors.secondaryText} style={styles.input} accessibilityLabel="내 댓글" /><Text style={styles.count}>{content.length} / 100</Text></View>
        <Text style={styles.note}>등록한 댓글은 가족에게 보여요.</Text>
        {comments.map(c => <View style={styles.card} key={c.id}><Text style={styles.answerText}>{c.content}</Text></View>)}
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.label}>다시 시도하기</Text></Pressable></View> : <QuestionScreenFrame title="한 줄 댓글"><ContentSkeleton variant="answers" /></QuestionScreenFrame>}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 13, paddingBottom: 24 },
  card: { backgroundColor: colors.selectionCard, borderRadius: 17, borderWidth: 1, borderColor: colors.inputBorder, padding: 16, gap: 10 },
  commentCard: { backgroundColor: colors.selectionCard, borderRadius: 17, borderWidth: 1, borderColor: colors.inputBorder, padding: 16, gap: 10 },
  label: { fontWeight: '700', color: colors.bodyText, fontSize: 15 },
  answerText: { color: colors.bodyText, fontSize: 15, lineHeight: 24 },
  input: { minHeight: 50, fontSize: 15, color: colors.bodyText, textAlignVertical: 'top' },
  count: { color: colors.secondaryText, textAlign: 'right', fontSize: 12 },
  note: { color: colors.secondaryText, fontSize: 12 },
  error: { color: colors.questionAccent },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 15 },
});
