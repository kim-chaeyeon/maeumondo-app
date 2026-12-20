import { useEffect, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { requestAi, type HintTone } from '@/lib/ai';
import { type TodayQuestion } from '@/lib/questions';
import { colors } from '@/theme/colors';

const tones: { value: HintTone; label: string }[] = [{ value: 'emotional', label: '감성적' }, { value: 'playful', label: '유쾌한' }, { value: 'plain', label: '담백한' }];
export function AnswerHint({ question, draft, onApply }: { question: TodayQuestion; draft: string; onApply: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [tone, setTone] = useState<HintTone>('emotional');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const cache = useRef(new Map<string, string>());
  useEffect(() => {
    if (!open) return;
    let active = true;
    const key = JSON.stringify([question.id, draft, tone]);
    setError(''); setResult(cache.current.get(key) || '');
    if (!cache.current.has(key)) void requestAi({ task: 'hint', questionId: question.id, draft, tone })
      .then(value => { cache.current.set(key, value); if (active) setResult(value); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [open, question.id, draft, tone, attempt]);
  return <>
    <Pressable accessibilityRole="button" onPress={() => setOpen(true)} style={styles.link}><Text style={styles.linkText}>✦  AI 답변 힌트</Text></Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><QuestionScreenFrame title="AI 답변 힌트" backAction={() => setOpen(false)} footer={<PrimaryButton label="이 힌트로 답변 쓰기" disabled={!result || !!error} onPress={() => { onApply(result); setOpen(false); }} />}>
        <ScrollView contentContainerStyle={styles.content}>
          <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
          <View style={styles.intro}><Text style={styles.heading}>어떤 말투로 시작해 볼까요?</Text><Text style={styles.description}>힌트는 예시예요. 내 말로 바꿔서 남겨 보세요.</Text></View>
          <View style={styles.tones}>{tones.map(item => <Pressable accessibilityRole="button" accessibilityState={{ selected: tone === item.value }} key={item.value} onPress={() => setTone(item.value)} style={[styles.tone, tone === item.value && styles.selected]}><Text style={styles.toneText}>{item.label}</Text></Pressable>)}</View>
          <View style={styles.example}><Text style={styles.label}>✦  {tones.find(item => item.value === tone)?.label} 톤 예시</Text>
            {result ? <Text style={styles.result}>{result}</Text> : error ? <><Text style={styles.description}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setAttempt(v => v + 1)} style={styles.link}><Text style={styles.linkText}>다시 시도하기</Text></Pressable></> : <ContentSkeleton variant="summary" />}
            <Text style={styles.note}>내가 겪은 일과 마음에 맞게 고쳐 써 주세요.</Text>
          </View>
        </ScrollView>
      </QuestionScreenFrame></SafeAreaView>
    </Modal>
  </>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background }, content: { gap: 16, paddingBottom: 24 },
  link: { alignSelf: 'flex-start', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#F4EBDD' }, linkText: { fontSize: 12, color: colors.inviteText, fontWeight: '700' },
  intro: { gap: 4 }, heading: { fontSize: 23, lineHeight: 32, color: colors.titleText, fontWeight: '700', letterSpacing: -0.6 },
  description: { fontSize: 14, lineHeight: 22, color: colors.secondaryText }, tones: { flexDirection: 'row', gap: 7 },
  tone: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.selectionCard },
  selected: { backgroundColor: colors.waitingBackground, borderColor: colors.primary }, toneText: { fontSize: 13, lineHeight: 20, fontWeight: '700', color: colors.inviteText },
  example: { borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 20, backgroundColor: colors.selectionCard, padding: 17, gap: 9 },
  label: { fontSize: 13, lineHeight: 21, color: colors.inviteText, fontWeight: '700' }, result: { fontSize: 17, lineHeight: 27, fontWeight: '700', color: colors.bodyText }, note: { fontSize: 13, lineHeight: 21, color: colors.secondaryText },
});
