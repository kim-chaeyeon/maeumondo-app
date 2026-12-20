import { PhotoImage } from '@/components/PhotoImage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Linking, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text, AppTextInput as TextInput } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { PrimaryButton, QuestionHeading, QuestionScreenFrame } from '@/components/QuestionUi';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { AnswerHint } from '@/components/AnswerHint';
import { ActionIcon } from '@/components/ActionIcon';
import { getAnswerDraft, getTodayQuestion, getVisibleAnswers, saveAnswer, setAnswerDraft, uploadAnswerMedia, type TodayQuestion } from '@/lib/questions';
import { client } from '@/lib/auth';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';

export default function AnswerScreen() {
  const [question, setQuestion] = useState<TodayQuestion | null>(null);
  const [content, setContent] = useState('');
  const [photo, setPhoto] = useState<{ uri: string; mime: string; file?: File } | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [preview, setPreview] = useState(false);
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const manualStopRef = useRef(false);
  const transcriptBaseRef = useRef('');
  const inputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState(false);
  const [permissionError, setPermissionError] = useState<'photo' | 'audio' | null>(null);
  const [mode, setMode] = useState<'text' | 'audio' | 'photo'>('text');
  const [authorId, setAuthorId] = useState<string | null>(null);
  const initialized = useRef(false);
  const loadTask = useCallback(async (isCurrent: () => boolean) => {
    if (initialized.current) return;
    try {
      const q = await getTodayQuestion();
      const uid = (await client?.auth.getUser())?.data.user?.id;
      const answers = await getVisibleAnswers(q.id);
      const draft = uid ? await getAnswerDraft(q.id, uid) : null;
      if (!isCurrent()) return;
      initialized.current = true;
      setQuestion(q); setAuthorId(uid || null); setError('');
      setContent(draft ?? answers.find(a => a.author_id === uid)?.content ?? '');
    } catch { if (isCurrent()) setError('답변을 불러오지 못했어요. 다시 시도해 주세요.'); }
  }, []);
  const load = useFocusedTask(loadTask);
  useEffect(() => () => { manualStopRef.current = true; recognitionRef.current?.stop(); }, []);
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  async function pickPhoto() {
    if (recording) { manualStopRef.current = true; recognitionRef.current?.stop(); setRecording(false); }
    setMode('photo');
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) { setPermissionError('photo'); return; }
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.75 });
    if (!result.canceled) {
      const asset = result.assets[0];
      const mime = asset.mimeType || 'image/jpeg';
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) { setError('JPG, PNG, WebP 사진을 선택해 주세요.'); return; }
      setPhoto({ uri: asset.uri, mime, file: Platform.OS === 'web' ? asset.file : undefined }); setMode('photo'); setError('');
    }
  }
  function toggleRecording() {
    setMode('audio');
    if (recording) { manualStopRef.current = true; recognitionRef.current?.stop(); setRecording(false); return; }
    if (Platform.OS !== 'web') {
      openKeyboardDictation();
      return;
    }
    type Recognition = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null; start: () => void; stop: () => void };
    const browserWindow = window as typeof window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Constructor = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (!Constructor) { openKeyboardDictation(); return; }
    try {
      const recognition = new Constructor();
      recognition.lang = 'ko-KR'; recognition.continuous = true; recognition.interimResults = true;
      manualStopRef.current = false;
      transcriptBaseRef.current = content.trim() ? `${content.trim()} ` : '';
      recognition.onresult = event => {
        const spoken = Array.from(event.results).map(result => result[0]?.transcript || '').join(' ').trim();
        setContent(`${transcriptBaseRef.current}${spoken}`.slice(0, 500));
      };
      recognition.onerror = event => { setRecording(false); if (manualStopRef.current) return; if (event.error === 'not-allowed' || event.error === 'service-not-allowed') setPermissionError('audio'); else if (event.error === 'no-speech') setError('말소리가 들리지 않았어요. 다시 시도해 주세요.'); else setError('받아쓰기를 완료하지 못했어요. 다시 말하거나 직접 입력해 주세요.'); };
      recognition.onend = () => { setRecording(false); recognitionRef.current = null; };
      recognition.start(); recognitionRef.current = recognition; setSeconds(0); setRecording(true); setError('');
    } catch { setRecording(false); setError('받아쓰기를 시작하지 못했어요. 직접 입력해 주세요.'); }
  }
  function openKeyboardDictation() {
    setMode('text');
    setError('이 환경에서는 자동 받아쓰기를 지원하지 않아요. 열린 키보드의 마이크를 누르면 말한 내용이 답변에 입력돼요.');
    requestAnimationFrame(() => inputRef.current?.focus());
  }
  function selectTextMode() {
    if (recording) { manualStopRef.current = true; recognitionRef.current?.stop(); setRecording(false); }
    setMode('text'); inputRef.current?.focus();
  }
  async function submit() {
    if (!question || busy) return;
    setBusy(true); setError('');
    try {
      const answer = await saveAnswer(question, content);
      if (photo) { await uploadAnswerMedia(answer, 'photo', photo.uri, photo.mime, photo.file, photoCaption); setPhoto(null); }
      if (authorId) await setAnswerDraft(question.id, authorId, null);
      router.replace('/question');
    } catch (e) { setError(e instanceof Error ? e.message : '등록에 실패했어요.'); setSubmitError(true); }
    finally { setBusy(false); }
  }
  async function saveDraft() {
    if (!question || !authorId) return;
    try { await setAnswerDraft(question.id, authorId, content); setError('임시 저장했어요.'); }
    catch (e) { setError(`임시 저장에 실패했어요: ${e instanceof Error ? e.message : String(e)}`); }
  }
  function goToPreview() {
    if (!content.trim()) { setError('답변을 입력해 주세요.'); return; }
    if (recording) { manualStopRef.current = true; recognitionRef.current?.stop(); setRecording(false); }
    setError(''); setPreview(true);
  }
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
    {question ? <QuestionScreenFrame title="답변 작성" backAction={preview ? () => setPreview(false) : () => router.replace('/question')} headerAction={preview ? <Pressable onPress={() => setPreview(false)}><Text style={styles.draft}>수정</Text></Pressable> : <Pressable onPress={() => void saveDraft()} style={styles.draftButton} accessibilityLabel="임시 저장"><ActionIcon name="draft" size={15} /><Text style={styles.draft}>임시 저장</Text></Pressable>} footer={<><PrimaryButton label={preview ? busy ? '저장 중…' : '답변 등록하기' : '답변 확인하기  →'} onPress={() => preview ? void submit() : goToPreview()} disabled={busy || !content.trim()} /><Text style={styles.footnote}>{preview ? '등록 전 답변과 사진을 확인해 주세요.' : '두 사람 모두 답하면 서로의 답변이 열려요.'}</Text></>}>
      {preview ? <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact />
        <View style={styles.previewAnswer}><Text style={styles.label}>나의 답변</Text><Text style={styles.previewContent}>{content.trim()}</Text></View>
        {photo && <><View style={styles.photoSectionHead}><Text style={styles.photoSectionTitle}>추억 사진</Text><Text style={styles.count}>1장 첨부됨</Text></View><View style={styles.previewPhotoCard}><PhotoImage uri={photo.uri} style={styles.previewPhoto} /><View style={styles.previewPhotoFoot}><TextInput value={photoCaption} onChangeText={setPhotoCaption} maxLength={60} placeholder="사진에 이름을 붙여 주세요" placeholderTextColor={colors.secondaryText} style={styles.captionInput} /><Pressable onPress={() => setPhoto(null)} style={styles.photoDelete}><Text style={styles.photoDeleteText}>삭제</Text></Pressable></View></View><Text style={styles.photoFootnote}>서로 답변을 남기면 사진도 함께 볼 수 있어요.</Text></>}
      </ScrollView> :
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <QuestionHeading date={question.question_date} prompt={question.prompt} compact variant="answer" />
        <View style={[styles.inputCard, mode === 'audio' && styles.audioCard]}>
          <View style={styles.answerHead}><Text style={styles.label}>{mode === 'audio' ? '실시간 받아쓰기' : '나의 답변'}</Text><Text style={mode === 'audio' ? styles.recordingChip : styles.count}>{mode === 'audio' && recording ? '● 듣는 중' : `${content.length} / 500`}</Text></View>
          <TextInput ref={inputRef} value={content} onChangeText={setContent} multiline maxLength={500} placeholder={mode === 'audio' ? '편하게 말씀해 주세요.' : '기억나는 순간을 적어 보세요.'} placeholderTextColor={colors.secondaryText} textAlignVertical="top" style={[styles.input, mode === 'audio' && styles.speechInput, photo && mode !== 'audio' && styles.photoInput]} accessibilityLabel="나의 답변" />
          {mode === 'audio' && <View style={styles.speechControls}><View style={styles.wave}>{[9,17,26,13,21,31,13,24,16,29,12,20,10,25,15,9].map((height, index) => <View key={index} style={[styles.waveBar, { height }]} />)}</View><Text style={styles.timer}>{String(Math.floor(seconds / 60)).padStart(2,'0')}:{String(seconds % 60).padStart(2,'0')}</Text><Pressable immediate onPress={toggleRecording} style={styles.mic}><Text style={styles.micText}>{recording ? '■' : '♩'}</Text></Pressable><Text style={styles.speechHint}>{recording ? '듣고 있어요. 편하게 말해 주세요.' : '마이크를 누르면 말한 내용이 글자로 들어가요.'}</Text></View>}
          {photo && mode !== 'audio' && <View style={styles.photoPreview}><PhotoImage uri={photo.uri} style={styles.photo} compact /><Pressable onPress={() => setPhoto(null)} style={styles.removePhoto}><Text style={styles.remove}>×</Text></Pressable></View>}
          <View style={styles.hintSlot}><AnswerHint question={question} draft={content} onApply={value => { selectTextMode(); setContent(value.slice(0, 500)); }} /></View>
        </View>
        {photo && mode === 'audio' && <View style={styles.audioPhotoPreview}><PhotoImage uri={photo.uri} style={styles.photo} compact /><Pressable onPress={() => setPhoto(null)} style={styles.removePhoto}><Text style={styles.remove}>×</Text></Pressable></View>}
        <View style={styles.tools}><Pressable immediate onPress={selectTextMode} style={[styles.tool, mode === 'text' && styles.selectedTool]}><ActionIcon name="edit" size={15} color={mode === 'text' ? colors.questionAccent : colors.secondaryText} /><Text numberOfLines={1} style={[styles.toolText, mode === 'text' && styles.selectedToolText]}>텍스트 입력</Text></Pressable><Pressable immediate onPress={toggleRecording} style={[styles.tool, mode === 'audio' && styles.selectedTool]}><ActionIcon name="mic" size={15} color={mode === 'audio' ? colors.questionAccent : colors.secondaryText} /><Text numberOfLines={1} style={[styles.toolText, mode === 'audio' && styles.selectedToolText]}>음성으로 말하기</Text></Pressable><Pressable immediate onPress={() => void pickPhoto()} style={[styles.tool, mode === 'photo' && styles.selectedTool]}><ActionIcon name="image" size={15} color={mode === 'photo' ? colors.questionAccent : colors.secondaryText} /><Text numberOfLines={1} style={[styles.toolText, mode === 'photo' && styles.selectedToolText]}>사진 첨부</Text></Pressable></View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
      }
    </QuestionScreenFrame> : error ? <View style={styles.center}><Text style={styles.error}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.remove}>다시 시도하기</Text></Pressable></View> : <QuestionScreenFrame title="답변 작성"><ContentSkeleton variant="editor" /></QuestionScreenFrame>}
    <Modal transparent visible={submitError || permissionError !== null} animationType="slide" onRequestClose={() => { setSubmitError(false); setPermissionError(null); }}><View style={styles.overlay}><View style={styles.sheet}>
      <Text style={styles.sheetTitle}>{submitError ? '답변을 올리지 못했어요' : permissionError === 'audio' ? '마이크 접근이 꺼져 있어요' : '사진 접근이 꺼져 있어요'}</Text>
      <Text style={styles.sheetBody}>{submitError ? `작성한 내용은 이 화면에 그대로 있어요. ${error || '연결 상태를 확인한 뒤 다시 시도해 주세요.'}` : permissionError === 'audio' ? '기기 설정에서 마이크 접근을 허용해 주세요. 키보드 마이크로도 받아쓸 수 있어요.' : '사진을 첨부하려면 기기 설정에서 사진 접근을 허용해 주세요. 사진 없이도 답변할 수 있어요.'}</Text>
      <PrimaryButton label={submitError ? '다시 등록하기' : permissionError === 'audio' ? '텍스트로 계속하기' : '사진 없이 계속하기'} onPress={() => { if (submitError) { setSubmitError(false); void submit(); } else setPermissionError(null); }} />
      <Pressable onPress={() => { if (submitError) setSubmitError(false); else { setPermissionError(null); void Linking.openSettings(); } }} style={styles.secondary}><Text style={styles.secondaryText}>{submitError ? '작성 화면으로 돌아가기' : '기기 설정 열기'}</Text></Pressable>
    </View></View></Modal>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { gap: 16, paddingBottom: 24 },
  draftButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  draft: { color: colors.secondaryText, fontSize: 11, fontWeight: '700' },
  inputCard: { backgroundColor: '#FFFFFF', borderColor: colors.inputBorder, borderWidth: 1, borderRadius: 18, height: 322, padding: 15, overflow: 'hidden' },
  audioCard: { height: 352 },
  answerHead: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontSize: 13, fontWeight: '700', color: colors.secondaryText },
  count: { color: colors.secondaryText, fontSize: 12 },
  hintSlot: { position: 'absolute', left: 15, bottom: 14 },
  input: { height: 220, paddingTop: 16, color: colors.bodyText, fontSize: 15, lineHeight: 24, textAlignVertical: 'top' },
  speechInput: { height: 70, fontSize: 17, lineHeight: 28 },
  photoInput: { height: 140 },
  speechControls: { alignItems: 'center', gap: 8, paddingVertical: 4 },
  wave: { flexDirection: 'row', height: 42, alignItems: 'center', gap: 4 },
  waveBar: { width: 4, borderRadius: 5, backgroundColor: colors.primary },
  timer: { color: colors.questionAccent, fontWeight: '700', fontSize: 15 },
  mic: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.questionAccent, alignItems: 'center', justifyContent: 'center', borderWidth: 6, borderColor: colors.nudgeBackground },
  micText: { color: '#FFFFFF', fontSize: 25, fontWeight: '700' },
  speechHint: { color: colors.secondaryText, fontSize: 12, textAlign: 'center' },
  recordingChip: { color: colors.questionAccent, backgroundColor: colors.nudgeBackground, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 4, fontSize: 11, fontWeight: '700' },
  tools: { flexDirection: 'row', borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 15, padding: 4, backgroundColor: colors.card },
  tool: { flex: 1, minWidth: 0, minHeight: 42, borderRadius: 11, flexDirection: 'row', gap: 3, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 1 },
  selectedTool: { backgroundColor: colors.nudgeBackground },
  toolText: { color: colors.secondaryText, fontWeight: '700', fontSize: 10, flexShrink: 1 },
  selectedToolText: { color: colors.questionAccent },
  photoPreview: { width: 92, height: 92, position: 'absolute', left: 15, bottom: 52 },
  audioPhotoPreview: { width: 92, height: 92, marginLeft: 15 },
  photo: { width: 92, height: 92, borderRadius: 12 },
  removePhoto: { position: 'absolute', top: -6, right: -6, backgroundColor: colors.card, borderRadius: 15, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  remove: { color: colors.questionAccent, fontWeight: '700' },
  error: { color: colors.questionAccent, fontSize: 14, lineHeight: 22 },
  previewAnswer: { borderRadius: 18, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.card, padding: 18, gap: 10 },
  previewContent: { color: colors.bodyText, fontSize: 17, lineHeight: 28 },
  photoSectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  photoSectionTitle: { color: colors.bodyText, fontSize: 18, fontWeight: '700' },
  previewPhotoCard: { borderRadius: 18, borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.card, padding: 12, gap: 10 },
  previewPhoto: { width: '100%', height: 190, borderRadius: 14 },
  previewPhotoFoot: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  captionInput: { flex: 1, minHeight: 44, color: colors.bodyText, fontSize: 15 },
  photoDelete: { borderRadius: 12, borderWidth: 1, borderColor: colors.inputBorder, paddingHorizontal: 12, paddingVertical: 8 },
  photoDeleteText: { color: colors.bodyText, fontWeight: '700' },
  photoFootnote: { color: colors.secondaryText, fontSize: 12 },
  footnote: { textAlign: 'center', color: colors.secondaryText, fontSize: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#34241E88' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 },
  sheetTitle: { color: colors.bodyText, fontSize: 22, fontWeight: '800' },
  sheetBody: { color: colors.secondaryText, lineHeight: 24 },
  secondary: { minHeight: 54, backgroundColor: colors.selectionCard, borderColor: colors.inputBorder, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: colors.bodyText, fontWeight: '700' },
});
