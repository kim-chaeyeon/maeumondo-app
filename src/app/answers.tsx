import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { LoadingView } from '@/components/LoadingView';
import { getMyFamily, type Family } from '@/lib/family';
import { client } from '@/lib/auth';
import { getAnswerMedia, getReactions, getTodayQuestion, getVisibleAnswers, setReaction, type Answer, type AnswerMedia, type AnswerReaction, type Reaction, type TodayQuestion } from '@/lib/questions';
import { colors } from '@/theme/colors';

const choices: { type: Reaction; label: string }[] = [{ type: 'thanks', label: '♥ 고마워요' }, { type: 'funny', label: '☺ 웃겨요' }, { type: 'touched', label: '♡ 뭉클해요' }];
export default function AnswersScreen() {
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [myAnswer, setMyAnswer] = useState<Answer | null>(null);
  const [partnerAnswer, setPartnerAnswer] = useState<Answer | null>(null);
  const [media, setMedia] = useState<(AnswerMedia & { url: string })[]>([]);
  const [reactions, setReactions] = useState<AnswerReaction[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const [q, f, user] = await Promise.all([getTodayQuestion(), getMyFamily(), client?.auth.getUser()]);
      if (!q.my_answered || !q.partner_answered) return router.replace('/question');
      const rows = await getVisibleAnswers(q.id);
      const mine = rows.find(a => a.author_id === user?.data.user?.id) || null;
      const theirs = rows.find(a => a.author_id !== user?.data.user?.id) || null;
      if (!mine || !theirs) throw new Error('답변 공개를 기다리고 있어요.');
      const [files, marks] = await Promise.all([getAnswerMedia(rows.map(a => a.id)), getReactions(theirs.id)]);
      setQuestion(q); setFamily(f); setMyAnswer(mine); setPartnerAnswer(theirs); setMedia(files); setReactions(marks); setError('');
    } catch(e) { setError(e instanceof Error ? e.message : '답변을 불러오지 못했어요.'); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  async function react(type: Reaction) {
    if (!partnerAnswer) return;
    try { await setReaction(partnerAnswer, type); setReactions(await getReactions(partnerAnswer.id)); }
    catch { setError('반응을 저장하지 못했어요. 다시 눌러 주세요.'); }
  }
  const uid = myAnswer?.author_id;
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question && family && myAnswer && partnerAnswer ? <QuestionScreenFrame title="서로의 답변" footer={<PrimaryButton label="한 줄 댓글 달기" onPress={() => router.push({ pathname: '/comment', params: { answerId: partnerAnswer.id } })} />}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
        <AnswerCard label={`${family.role === 'parent' ? '부모' : '자녀'} · 나`} role={family.role} answer={myAnswer} media={media.filter(m => m.answer_id === myAnswer.id)} />
        <AnswerCard label={`${family.partner_role === 'parent' ? '부모' : '자녀'} · ${family.nickname_for_partner}`} role={family.partner_role} answer={partnerAnswer} media={media.filter(m => m.answer_id === partnerAnswer.id)} />
        <View style={styles.reactions}>{choices.map(c => <Pressable key={c.type} onPress={() => void react(c.type)} style={[styles.reaction, reactions.some(r => r.actor_id === uid && r.reaction === c.type) && styles.selected]}><Text style={styles.reactionText}>{c.label}</Text></Pressable>)}</View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.commentText}>다시 시도하기</Text></Pressable></View> : <LoadingView />}
  </SafeAreaView>;
}

function AnswerCard({ label, role, answer, media }: { label: string; role: 'parent' | 'child' | null; answer: Answer; media: (AnswerMedia & { url: string })[] }) {
  return <View style={styles.card}><View style={styles.cardHeading}><Image source={role === 'parent' ? require('../../assets/figma/characters/clover-parent.png') : require('../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /><Text style={styles.cardLabel}>{label}</Text></View><Text style={styles.content}>{answer.content}</Text>{media.map(file => file.kind === 'photo' ? <Image key={file.id} source={{ uri: file.url }} style={styles.photo} resizeMode="cover" /> : <AudioAttachment key={file.id} url={file.url} />)}</View>;
}
function AudioAttachment({ url }: { url: string }) {
  const player = useAudioPlayer(url);
  return <Pressable onPress={() => player.play()}><Text style={styles.commentText}>▶ 음성 답변 듣기</Text></Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 16, paddingBottom: 24 },
  card: { backgroundColor: colors.selectionCard, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 17, padding: 16, gap: 12 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 24, height: 24 },
  cardLabel: { color: colors.inviteText, fontSize: 13, fontWeight: '700' },
  content: { color: colors.bodyText, fontSize: 16, lineHeight: 25 },
  photo: { height: 180, borderRadius: 12, width: '100%' },
  reactions: { flexDirection: 'row', gap: 6 },
  reaction: { flex: 1, paddingVertical: 11, paddingHorizontal: 2, alignItems: 'center', backgroundColor: colors.selectionCard, borderRadius: 13, borderWidth: 1, borderColor: colors.inputBorder },
  selected: { backgroundColor: colors.nudgeBackground, borderColor: colors.questionAccent },
  reactionText: { color: colors.bodyText, fontSize: 11, fontWeight: '700' },
  commentText: { color: colors.inviteText, fontWeight: '700' },
  error: { color: colors.questionAccent },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
});
