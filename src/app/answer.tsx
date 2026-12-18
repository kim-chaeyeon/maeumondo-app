import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { LoadingView } from '@/components/LoadingView';
import { getAnswerDraft, getTodayQuestion, getVisibleAnswers, saveAnswer, setAnswerDraft, uploadAnswerMedia, type TodayQuestion } from '@/lib/questions';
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
  const [submitError, setSubmitError] = useState(false);
  const [permissionError, setPermissionError] = useState<'photo' | 'audio' | null>(null);
  const [mode, setMode] = useState<'text' | 'audio' | 'photo'>('text');
  const [authorId, setAuthorId] = useState<string | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const load = useCallback(async () => {
    try {
      const q = await getTodayQuestion();
      const uid = (await client?.auth.getUser())?.data.user?.id;
      const answers = await getVisibleAnswers(q.id);
      setQuestion(q); setAuthorId(uid || null);
      setContent(answers.find(a => a.author_id === uid)?.content || (uid ? await getAnswerDraft(q.id, uid) : '') || '');
    } catch { setError('답변을 불러오지 못했어요. 다시 시도해 주세요.'); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  useEffect(() => () => { if (recordingRef.current) void recorder.stop(); }, [recorder]);

  async function pickPhoto() {
    setMode('photo');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) { setPermissionError('photo'); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    if (!result.canceled) {
      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) { setError('JPG, PNG, WebP 사진을 선택해 주세요.'); return; }
      setPhoto({ uri: asset.uri, mime }); setError('');
    }
  }
  async function toggleRecording() {
    setMode('audio');
    try {
      if (recording) {
        await recorder.stop(); recordingRef.current = false; setRecording(false);
        if (recorder.uri) setAudio({ uri: recorder.uri, mime: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4' });
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) { setPermissionError('audio'); return; }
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
      if (authorId) await setAnswerDraft(question.id, authorId, null);
      router.replace('/question');
    } catch (e) { setError(e instanceof Error ? e.message : '등록에 실패했어요.'); setSubmitError(true); }
    finally { setBusy(false); }
  }
  async function saveDraft() {
    if (!question || !authorId) return;
    try { await setAnswerDraft(question.id, authorId, content); setError('임시 저장했어요.'); }
    catch { setError('임시 저장에 실패했어요.'); }
  }
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question ? <QuestionScreenFrame title="답변 작성" headerAction={<Pressable onPress={() => void saveDraft()}><Text style={styles.draft}>▤ 저장</Text></Pressable>} footer={<><PrimaryButton label={busy ? '저장 중…' : question.my_answered ? '답변 수정하기  →' : '답변 등록하기  →'} onPress={() => void submit()} disabled={busy || !content.trim() || recording} /><Text style={styles.footnote}>두 사람 모두 답하면 서로의 답변이 열려요.</Text></>}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact variant="answer" />
        <View style={styles.inputCard}>
          <View style={styles.answerHead}><Text style={styles.label}>나의 답변</Text><Text style={styles.count}>{content.length} / 500</Text></View>
          <TextInput value={content} onChangeText={setContent} multiline maxLength={500} placeholder="기억나는 순간을 적어 보세요." placeholderTextColor={colors.secondaryText} textAlignVertical="top" style={styles.input} accessibilityLabel="나의 답변" />
          {photo && <View style={styles.preview}><Image source={{ uri: photo.uri }} style={styles.photo} /><Pressable onPress={() => setPhoto(null)}><Text style={styles.remove}>×</Text></Pressable></View>}
          {audio && <View style={styles.preview}><Text style={styles.toolText}>음성 녹음이 첨부됐어요.</Text><Pressable onPress={() => setAudio(null)}><Text style={styles.remove}>삭제</Text></Pressable></View>}
          {recording && <Text style={styles.recording}>● 녹음 중</Text>}
        </View>
        <View style={styles.tools}><Pressable onPress={() => setMode('text')} style={[styles.tool, mode === 'text' && styles.selectedTool]}><Text numberOfLines={1} style={styles.toolText}>텍스트 입력</Text></Pressable><Pressable onPress={() => void toggleRecording()} style={[styles.tool, mode === 'audio' && styles.selectedTool]}><Text numberOfLines={1} style={styles.toolText}>{recording ? '녹음 끝내기' : '음성으로 말하기'}</Text></Pressable><Pressable onPress={() => void pickPhoto()} style={[styles.tool, mode === 'photo' && styles.selectedTool]}><Text numberOfLines={1} style={styles.toolText}>사진 첨부</Text></Pressable></View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.remove}>다시 시도하기</Text></Pressable></View> : <LoadingView />}
    <Modal transparent visible={submitError || permissionError !== null} animationType="slide" onRequestClose={() => { setSubmitError(false); setPermissionError(null); }}><View style={styles.overlay}><View style={styles.sheet}>
      <Text style={styles.sheetTitle}>{submitError ? '답변을 올리지 못했어요' : permissionError === 'audio' ? '마이크 접근이 꺼져 있어요' : '사진 접근이 꺼져 있어요'}</Text>
      <Text style={styles.sheetBody}>{submitError ? '작성한 내용은 이 화면에 그대로 있어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.' : permissionError === 'audio' ? '음성을 녹음하려면 기기 설정에서 마이크 접근을 허용해 주세요. 텍스트로도 답변할 수 있어요.' : '사진을 첨부하려면 기기 설정에서 사진 접근을 허용해 주세요. 사진 없이도 답변할 수 있어요.'}</Text>
      <PrimaryButton label={submitError ? '다시 등록하기' : permissionError === 'audio' ? '텍스트로 계속하기' : '사진 없이 계속하기'} onPress={() => { if (submitError) { setSubmitError(false); void submit(); } else setPermissionError(null); }} />
      <Pressable onPress={() => { if (submitError) setSubmitError(false); else { setPermissionError(null); void Linking.openSettings(); } }} style={styles.secondary}><Text style={styles.secondaryText}>{submitError ? '작성 화면으로 돌아가기' : '기기 설정 열기'}</Text></Pressable>
    </View></View></Modal>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 16, paddingBottom: 24 },
  draft: { color: colors.secondaryText, fontSize: 11, fontWeight: '700' },
  inputCard: { backgroundColor: '#FFFFFF', borderColor: colors.inputBorder, borderWidth: 1, borderRadius: 18, minHeight: 322, padding: 15 },
  answerHead: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 13, fontWeight: '700', color: colors.secondaryText },
  count: { color: colors.secondaryText, fontSize: 12 },
  input: { minHeight: 210, paddingTop: 16, color: colors.bodyText, fontSize: 15, lineHeight: 24, textAlignVertical: 'top' },
  tools: { flexDirection: 'row', borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 15, padding: 4, backgroundColor: colors.card },
  tool: { flex: 1, minWidth: 0, minHeight: 42, borderRadius: 11, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2 },
  selectedTool: { backgroundColor: colors.nudgeBackground },
  toolText: { color: colors.bodyText, fontWeight: '700', fontSize: 10 },
  preview: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderRadius: 12, padding: 12 },
  photo: { width: 82, height: 82, borderRadius: 8 },
  remove: { color: colors.questionAccent, fontWeight: '700' },
  recording: { color: colors.questionAccent, fontWeight: '700', textAlign: 'center' },
  error: { color: colors.questionAccent, fontSize: 14, lineHeight: 22 },
  footnote: { textAlign: 'center', color: colors.secondaryText, fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#34241E88' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 },
  sheetTitle: { color: colors.bodyText, fontSize: 22, fontWeight: '800' },
  sheetBody: { color: colors.secondaryText, lineHeight: 24 },
  secondary: { minHeight: 54, backgroundColor: colors.selectionCard, borderColor: colors.inputBorder, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.bodyText, fontWeight: '700' },
});
