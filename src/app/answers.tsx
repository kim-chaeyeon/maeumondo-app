import { PhotoImage } from '@/components/PhotoImage';
import { useCallback, useState } from 'react';
import { Image, Linking, Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { AiResultCard } from '@/components/AiResultCard';
import { getMyFamily, type Family } from '@/lib/family';
import { client } from '@/lib/auth';
import { getAnswerMedia, getReactions, getTodayQuestion, getVisibleAnswers, setReaction, type Answer, type AnswerMedia, type AnswerReaction, type Reaction, type TodayQuestion } from '@/lib/questions';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

const choices: { type: Reaction; label: string }[] = [{ type: 'thanks', label: '♥ 고마워요' }, { type: 'funny', label: '☺ 웃겨요' }, { type: 'touched', label: '♡ 뭉클해요' }];
export default function AnswersScreen() {
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [myAnswer, setMyAnswer] = useState<Answer | null>(null);
  const [partnerAnswer, setPartnerAnswer] = useState<Answer | null>(null);
  const [media, setMedia] = useState<(AnswerMedia & { url: string })[]>([]);
  const [openPhotos, setOpenPhotos] = useState<(AnswerMedia & { url: string })[] | null>(null);
  const [reactions, setReactions] = useState<AnswerReaction[]>([]);
  const [error, setError] = useState('');
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    try {
      const [q, f, user] = await Promise.all([getTodayQuestion(), getMyFamily(), client?.auth.getUser()]);
      if (!isCurrent()) return;
      if (!q.my_answered || !q.partner_answered) return router.replace('/question');
      const rows = await getVisibleAnswers(q.id);
      const mine = rows.find(a => a.author_id === user?.data.user?.id) || null;
      const theirs = rows.find(a => a.author_id !== user?.data.user?.id) || null;
      if (!mine || !theirs) throw new Error('답변 공개를 기다리고 있어요.');
      const [files, marks] = await Promise.all([getAnswerMedia(rows.map(a => a.id)), getReactions(theirs.id)]);
      if (!isCurrent()) return;
      setQuestion(q); setFamily(f); setMyAnswer(mine); setPartnerAnswer(theirs); setMedia(files); setReactions(marks); setError('');
    } catch(e) { if (isCurrent()) setError(e instanceof Error ? e.message : '답변을 불러오지 못했어요.'); }
  }, []);
  const load = useFocusedTask(loadTask);
  async function react(type: Reaction) {
    if (!partnerAnswer) return;
    try { await setReaction(partnerAnswer, type); setReactions(await getReactions(partnerAnswer.id)); }
    catch { setError('반응을 저장하지 못했어요. 다시 눌러 주세요.'); }
  }
  const uid = myAnswer?.author_id;
  const myMedia = media.filter(item => item.answer_id === myAnswer?.id);
  const partnerMedia = media.filter(item => item.answer_id === partnerAnswer?.id);
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question && family && myAnswer && partnerAnswer ? <QuestionScreenFrame title="서로의 답변" backAction={() => router.replace('/home')} footer={<PrimaryButton label="한 줄 댓글 달기" onPress={() => router.push({ pathname: '/comment', params: { answerId: partnerAnswer.id } })} />}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
        <View style={styles.answerGroup}><AnswerCard label={`${family.role === 'parent' ? '부모' : '자녀'} · 나`} role={family.role} answer={myAnswer} /><AnswerAttachments files={myMedia} onOpenPhotos={setOpenPhotos} /></View>
        <View style={styles.answerGroup}><AnswerCard label={`${family.partner_role === 'parent' ? '부모' : '자녀'} · ${family.nickname_for_partner}`} role={family.partner_role} answer={partnerAnswer} /><AnswerAttachments files={partnerMedia} onOpenPhotos={setOpenPhotos} /></View>
        <AiResultCard variant="interpret" request={{ task: 'interpret', questionId: question.id }} />
        <View style={styles.reactions}>{choices.map(c => <Pressable key={c.type} onPress={() => void react(c.type)} style={[styles.reaction, reactions.some(r => r.actor_id === uid && r.reaction === c.type) && styles.selected]}><Text style={styles.reactionText}>{c.label}</Text></Pressable>)}</View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.commentText}>다시 시도하기</Text></Pressable></View> : <QuestionScreenFrame title="서로의 답변"><ContentSkeleton variant="answers" /></QuestionScreenFrame>}
    <Modal transparent visible={openPhotos !== null} animationType="fade" onRequestClose={() => setOpenPhotos(null)}>
      <View style={styles.photoOverlay}><View style={styles.photoSheet}>
        <View style={styles.photoHeader}><Text style={styles.photoTitle}>첨부 사진 {openPhotos?.length || 0}장</Text><Pressable accessibilityRole="button" accessibilityLabel="사진 닫기" onPress={() => setOpenPhotos(null)} style={styles.closePhoto}><Text style={styles.closePhotoText}>×</Text></Pressable></View>
        <ScrollView contentContainerStyle={styles.photoList}>{openPhotos?.map(file => <View key={file.id} style={styles.photoItem}><PhotoImage uri={file.url} storagePath={file.storage_path} style={styles.fullPhoto} resizeMode="contain" />{!!file.caption && <Text style={styles.caption}>{file.caption}</Text>}</View>)}</ScrollView>
      </View></View>
    </Modal>
  </SafeAreaView>;
}

function AnswerCard({ label, role, answer }: { label: string; role: 'parent' | 'child' | null; answer: Answer }) {
  return <View style={styles.card}><View style={styles.cardHeading}><Image source={role === 'parent' ? require('../../assets/figma/characters/clover-parent.png') : require('../../assets/figma/characters/sprout-child.png')} style={styles.avatar} resizeMode="contain" /><Text style={styles.cardLabel}>{label}</Text></View><Text style={styles.content}>{answer.content}</Text></View>;
}
function AnswerAttachments({ files, onOpenPhotos }: { files: (AnswerMedia & { url: string })[]; onOpenPhotos: (photos: (AnswerMedia & { url: string })[]) => void }) {
  const photos = files.filter(file => file.kind === 'photo');
  const audio = files.filter(file => file.kind === 'audio');
  if (!photos.length && !audio.length) return null;
  return <View style={styles.attachments}>
    {!!photos.length && <Pressable accessibilityRole="button" accessibilityLabel={`첨부 사진 ${photos.length}장 보기`} onPress={() => onOpenPhotos(photos)} style={styles.photoRow}>
      <PhotoImage uri={photos[0].url} storagePath={photos[0].storage_path} style={styles.thumbnail} resizeMode="cover" compact />
      <Text style={styles.photoRowText}>첨부 사진 {photos.length}장 보기</Text><Text style={styles.chevron}>›</Text>
    </Pressable>}
    {audio.map(file => <AudioAttachment key={file.id} url={file.url} />)}
  </View>;
}
function AudioAttachment({ url }: { url: string }) {
  return <Pressable onPress={() => void Linking.openURL(url)}><Text style={styles.commentText}>▶ 음성 답변 듣기</Text></Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 16, paddingBottom: 24 },
  answerGroup: { gap: 8 },
  card: { backgroundColor: colors.selectionCard, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 17, padding: 16, gap: 12 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 24, height: 24 },
  cardLabel: { color: colors.inviteText, fontSize: 13, fontWeight: '700' },
  content: { color: colors.bodyText, fontSize: 16, lineHeight: 25 },
  attachments: { gap: 8 },
  photoRow: { minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.selectionCard, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 9 },
  thumbnail: { width: 40, height: 40, borderRadius: 9 },
  photoRowText: { flex: 1, color: colors.bodyText, fontSize: 13 },
  chevron: { color: colors.bodyText, fontSize: 22 },
  photoOverlay: { flex: 1, backgroundColor: '#34241ECC', justifyContent: 'center', paddingHorizontal: 20 },
  photoSheet: { maxHeight: '85%', borderRadius: 20, backgroundColor: colors.background, padding: 16, gap: 10 },
  photoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  photoTitle: { color: colors.bodyText, fontSize: 17, fontWeight: '700' },
  closePhoto: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  closePhotoText: { color: colors.bodyText, fontSize: 28 },
  photoList: { gap: 14 },
  photoItem: { gap: 8 },
  fullPhoto: { width: '100%', height: 320, borderRadius: 12, backgroundColor: colors.selectionCard },
  caption: { color: colors.bodyText, fontSize: 14 },
  reactions: { flexDirection: 'row', gap: 6 },
  reaction: { flex: 1, paddingVertical: 11, paddingHorizontal: 2, alignItems: 'center', backgroundColor: colors.selectionCard, borderRadius: 13, borderWidth: 1, borderColor: colors.inputBorder },
  selected: { backgroundColor: colors.nudgeBackground, borderColor: colors.questionAccent },
  reactionText: { color: colors.bodyText, fontSize: 11, fontWeight: '700' },
  commentText: { color: colors.inviteText, fontWeight: '700' },
  error: { color: colors.questionAccent },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
});
