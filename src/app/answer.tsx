import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { LoadingView } from '@/components/LoadingView';
import { getTodayQuestion, getVisibleAnswers, saveAnswer, uploadAnswerMedia, type TodayQuestion } from '@/lib/questions';
import { client } from '@/lib/auth';
import { colors } from '@/theme/colors';

export default function AnswerScreen() {
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [content, setContent] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; mime: string } | null>(null);
  const [audio, setAudio] = useState<{ uri: string; mime: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const recordingRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const load = useCallback(async () => {
    try {
      const q = await getTodayQuestion();
      const uid = (await client?.auth.getUser())?.data.user?.id;
      const answers = await getVisibleAnswers(q.id);
      setQuestion(q); setContent(answers.find(a => a.author_id === uid)?.content || '');
    } catch { setError('답변을 불러오지 못했어요. 다시 시도해 주세요.'); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => () => { if (recordingRef.current) void recorder.stop(); }, [recorder]);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    if (!result.canceled) {
      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) { setError('JPG, PNG, WebP 사진을 선택해 주세요.'); return; }
      setPhoto({ uri: asset.uri, mime }); setError('');
    }
  }
  async function toggleRecording() {
    try {
      if (recording) {
        await recorder.stop(); recordingRef.current = false; setRecording(false);
        if (recorder.uri) setAudio({ uri: recorder.uri, mime: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4' });
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) { setError('마이크 권한을 허용하면 음성 답변을 녹음할 수 있어요. 설정에서 권한을 켜 주세요.'); return; }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync(); recorder.record(); recordingRef.current = true; setRecording(true); setError('');
      }
    } catch { recordingRef.current = false; setRecording(false); setError('녹음을 시작하지 못했어요. 다시 시도해 주세요.'); }
  }
  async function submit() {
    if (!question || busy) return;
    setBusy(true); setError('');
    try {
      const answer = await saveAnswer(question, content);
      if (photo) { await uploadAnswerMedia(answer, 'photo', photo.uri, photo.mime); setPhoto(null); }
      if (audio) { await uploadAnswerMedia(answer, 'audio', audio.uri, audio.mime); setAudio(null); }
      router.replace('/question');
    } catch (e) { setError(e instanceof Error ? e.message : '등록에 실패했어요. 입력 내용은 그대로 두었어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  }
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question ? <QuestionScreenFrame title="답변 작성" footer={<><PrimaryButton label={busy ? '저장 중…' : question.my_answered ? '답변 수정하기' : '답변 등록하기'} onPress={() => void submit()} disabled={busy || !content.trim() || recording} /><Text style={styles.footnote}>두 사람 모두 답하면 서로의 답변이 열려요.</Text></>}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
        <View style={styles.answerHead}><Text style={styles.label}>나의 답변</Text><Text style={styles.count}>{content.length} / 500</Text></View>
        <TextInput value={content} onChangeText={setContent} multiline maxLength={500} placeholder="기억나는 순간을 적어 보세요." placeholderTextColor={colors.secondaryText} textAlignVertical="top" style={styles.input} accessibilityLabel="나의 답변" />
        <View style={styles.tools}><Pressable onPress={() => void pickPhoto()} style={styles.tool}><Text style={styles.toolText}>▧  사진 첨부</Text></Pressable><Pressable onPress={() => void toggleRecording()} style={styles.tool}><Text style={styles.toolText}>{recording ? '■  녹음 끝내기' : '◉  음성으로 말하기'}</Text></Pressable></View>
        {photo && <View style={styles.preview}><Image source={{ uri: photo.uri }} style={styles.photo} /><Pressable onPress={() => setPhoto(null)}><Text style={styles.remove}>사진 제거</Text></Pressable></View>}
        {audio && <View style={styles.preview}><Text style={styles.toolText}>음성 녹음이 준비됐어요.</Text><Pressable onPress={() => setAudio(null)}><Text style={styles.remove}>녹음 제거</Text></Pressable></View>}
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.remove}>다시 시도하기</Text></Pressable></View> : <LoadingView />}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 14, paddingBottom: 24 },
  answerHead: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  label: { fontSize: 16, fontWeight: '700', color: colors.bodyText },
  count: { color: colors.secondaryText, fontSize: 12 },
  input: { minHeight: 178, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.selectionCard, borderRadius: 18, padding: 16, color: colors.bodyText, fontSize: 16, lineHeight: 25 },
  tools: { flexDirection: 'row', gap: 9 },
  tool: { flex: 1, minHeight: 54, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 13, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.card },
  toolText: { color: colors.bodyText, fontWeight: '700', fontSize: 13 },
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: 12, padding: 12 },
  photo: { width: 82, height: 82, borderRadius: 8 },
  remove: { color: colors.questionAccent, fontWeight: '700' },
  error: { color: colors.questionAccent, fontSize: 14, lineHeight: 22 },
  footnote: { textAlign: 'center', color: colors.secondaryText, fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
});
