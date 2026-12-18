import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMyFamily } from '@/lib/family';
import { colors } from '@/theme/colors';

const examples = [
  { label: '서운하게 했을 때', text: '아까 내 말이 날카로웠어. 네 이야기를 끝까지 듣지 않아서 미안해. 지금 바로 답하지 않아도 괜찮아.' },
  { label: '약속을 못 지켰을 때', text: '기다리게 해서 미안해. 우리 약속을 가볍게 생각한 건 아니야. 다음에는 먼저 이야기하고 꼭 지킬게.' },
];

type Phase = 'write' | 'review' | 'failed';

export default function ApologyScreen() {
  const [phase, setPhase] = useState<Phase>('write');
  const [message, setMessage] = useState(examples[0].text);
  const [partnerName, setPartnerName] = useState('가족');
  const [error, setError] = useState('');
  useEffect(() => { void getMyFamily().then(family => {
    if (family?.nickname_for_partner) setPartnerName(family.nickname_for_partner);
  }).catch(() => {}); }, []);
  const close = () => router.canGoBack() ? router.back() : router.replace('/home');
  const openMessages = async () => {
    try {
      const webIos = Platform.OS === 'web' && /iPad|iPhone|iPod/.test(navigator.userAgent);
      const url = `sms:${Platform.OS === 'ios' || webIos ? '&' : '?'}body=${encodeURIComponent(message.trim())}`;
      await Linking.openURL(url);
    } catch { setPhase('failed'); }
  };
  const review = () => {
    if (!message.trim()) { setError('보낼 문구를 입력해 주세요.'); return; }
    setError(''); setPhase('review');
  };
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right', 'bottom']}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={phase === 'write' ? close : () => setPhase('write')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>마음 전하기</Text><View style={styles.back} /></View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>{phase === 'write' ? '사과 문자' : phase === 'review' ? '전송 전 확인' : '문자 앱 열기 실패'}</Text>
          <Text style={styles.title}>{phase === 'write' ? '미처 전하지 못한 말' : phase === 'review' ? '이 문구로 보낼까요?' : '문자 앱을 열지 못했어요'}</Text>
          <Text style={styles.helper}>{phase === 'write' ? '예시에서 시작해도, 처음부터 직접 써도 좋아요.' : phase === 'review' ? '마음온도에서는 문자를 자동으로 보내지 않아요.' : '아직 문자는 보내지지 않았어요.'}</Text>
        </View>
        {phase === 'write' ? <>
          <Text style={styles.label}>시작 문구 고르기 · 선택 사항</Text>
          <View style={styles.choices}>{examples.map(example => <Pressable key={example.label} accessibilityRole="button" onPress={() => { setMessage(example.text); setError(''); }} style={styles.choice}><Text style={styles.choiceText}>{example.label}</Text></Pressable>)}<Pressable accessibilityRole="button" onPress={() => { setMessage(''); setError(''); }} style={styles.choice}><Text style={styles.choiceText}>직접 쓰기</Text></Pressable></View>
          <Text style={styles.label}>내 말로 다듬기</Text>
          <TextInput multiline maxLength={1000} value={message} onChangeText={setMessage} placeholder="전하고 싶은 마음을 직접 적어 주세요." placeholderTextColor={colors.secondaryText} textAlignVertical="top" style={styles.input} accessibilityLabel="사과 문구 직접 작성" />
          <Text style={styles.note}>아직 문자가 보내지지 않아요.</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </> : phase === 'review' ? <>
          <View style={styles.info}><Text style={styles.label}>받는 가족</Text><Text style={styles.infoText}>{partnerName}</Text><Text style={styles.helper}>전화번호는 문자 앱에서 직접 선택해 주세요.</Text></View>
          <View style={styles.info}><Text style={styles.label}>보낼 문구</Text><Text style={styles.infoText}>{message.trim()}</Text></View>
          <Text style={styles.note}>문자 앱에서 수신자를 확인한 다음 전송을 눌러 주세요.</Text>
        </> : <>
          <Text style={styles.helper}>작성한 문구는 그대로 있어요. 다시 시도하거나 문구를 복사해 원하는 메시지 앱에 붙여넣으세요.</Text>
          <View style={styles.info}><Text style={styles.infoText}>{message.trim()}</Text></View>
        </>}
      </ScrollView>
      <View style={styles.actions}>
        {phase === 'write' ? <PrimaryButton label="보내기 전 확인" onPress={review} /> : phase === 'review' ? <><PrimaryButton label="문자 앱 열기" onPress={() => void openMessages()} /><SecondaryButton label="문구 수정하기" onPress={() => setPhase('write')} /></> : <><PrimaryButton label="문구 복사하기" onPress={() => void Clipboard.setStringAsync(message.trim())} /><SecondaryButton label="문자 앱 다시 열기" onPress={() => void openMessages()} /></>}
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.primary}><Text style={styles.primaryText}>{label}</Text></Pressable>;
}
function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.secondary}><Text style={styles.secondaryText}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, page: { flex: 1, backgroundColor: colors.background },
  header: { height: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24 },
  back: { width: 36, height: 44, justifyContent: 'center' }, backText: { fontSize: 36, color: '#35241E', lineHeight: 38 },
  headerTitle: { color: '#35241E', fontSize: 18, fontWeight: '700' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24, gap: 14 },
  intro: { backgroundColor: '#FBE6D9', borderRadius: 21, padding: 17, gap: 6 },
  eyebrow: { color: '#753E2E', fontSize: 13, fontWeight: '700' },
  title: { color: '#35241E', fontSize: 25, lineHeight: 35, fontWeight: '700' },
  helper: { color: '#654B3F', fontSize: 14, lineHeight: 22 },
  label: { color: '#753E2E', fontSize: 14, fontWeight: '700' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { borderRadius: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', minHeight: 46, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center' },
  choiceText: { color: '#753E2E', fontSize: 13, fontWeight: '700' },
  input: { minHeight: 160, maxHeight: 240, borderRadius: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', color: '#35241E', fontSize: 16, lineHeight: 25, padding: 12, outlineStyle: 'none' } as never,
  note: { color: '#654B3F', fontSize: 13, lineHeight: 20 },
  error: { color: '#C2452D', fontSize: 13 },
  info: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 16, padding: 16, gap: 9 },
  infoText: { color: '#35241E', fontSize: 16, lineHeight: 25 },
  actions: { paddingHorizontal: 24, paddingTop: 9, paddingBottom: 14, gap: 10, backgroundColor: colors.background },
  primary: { backgroundColor: '#FA7959', borderRadius: 15, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  primaryText: { color: '#35241E', fontSize: 16, fontWeight: '700' },
  secondary: { backgroundColor: '#FFFCF6', borderRadius: 15, minHeight: 52, borderWidth: 1, borderColor: '#E8D1C3', justifyContent: 'center', alignItems: 'center' },
  secondaryText: { color: '#753E2E', fontSize: 16, fontWeight: '700' },
});
