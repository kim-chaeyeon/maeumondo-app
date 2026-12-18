import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMyFamily } from '@/lib/family';
import { sharePokeMessage } from '@/lib/invite-sharing';
import { sendPoke } from '@/lib/notifications';
import { colors } from '@/theme/colors';

type Phase = 'write' | 'review' | 'failed';

export default function CustomPokeScreen() {
  const [phase, setPhase] = useState<Phase>('write');
  const [message, setMessage] = useState('');
  const [partnerName, setPartnerName] = useState('가족');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { void getMyFamily().then(family => {
    if (family?.nickname_for_partner) setPartnerName(family.nickname_for_partner);
  }).catch(() => {}); }, []);
  const back = () => phase !== 'write' ? setPhase('write') : router.replace('/home');
  const review = () => {
    if (!message.trim()) { setError('응원 문구를 입력해 주세요.'); return; }
    setError(''); setPhase('review');
  };
  const share = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await sharePokeMessage(message.trim());
      await sendPoke(message.trim());
      router.replace('/home');
    } catch (cause) {
      if (cause instanceof Error && cause.message.includes('POKE_TOO_SOON')) setError('잠시 후 다시 보내 주세요.');
      else setPhase('failed');
    } finally { setBusy(false); }
  };
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right', 'bottom']}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={back} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>콕 찌르기</Text><Text style={styles.progress}>{phase === 'write' ? '01 / 02' : phase === 'review' ? '02 / 02' : '전송 전'}</Text></View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>{phase === 'write' ? '응원 메시지' : phase === 'review' ? '전송 전 확인' : '카카오톡 열기 실패'}</Text>
          <Text style={styles.title}>{phase === 'write' ? '내 말로 응원해요' : phase === 'review' ? '이 문구로 보낼까요?' : '카카오톡을 열지 못했어요'}</Text>
          <Text style={styles.helper}>{phase === 'write' ? '가족에게 전하고 싶은 말을 직접 써 주세요.' : phase === 'review' ? '카카오톡에서 받는 사람을 직접 선택해 주세요.' : '아직 카카오톡 메시지는 보내지지 않았어요.'}</Text>
        </View>
        {phase === 'write' ? <>
          <View style={styles.editorCard}><View style={styles.row}><Text style={styles.label}>내 응원 문구</Text><Text style={styles.count}>{message.length} / 500</Text></View><TextInput accessibilityLabel="응원 문구 직접 작성" multiline maxLength={500} value={message} onChangeText={setMessage} placeholder="오늘도 네 이야기가 궁금해!" placeholderTextColor={colors.secondaryText} textAlignVertical="top" style={styles.input} /></View>
          <Text style={styles.note}>아직 메시지가 보내지지 않아요.</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </> : phase === 'review' ? <>
          <View style={styles.info}><Text style={styles.label}>받는 가족</Text><Text style={styles.infoText}>{partnerName}</Text><Text style={styles.helper}>카카오톡에서 받는 사람을 직접 선택해 주세요.</Text></View>
          <View style={styles.info}><Text style={styles.label}>보낼 문구</Text><Text style={styles.infoText}>{message.trim()}</Text></View>
          <Text style={styles.note}>가족 알림에도 이 문구가 표시돼요.</Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </> : <><Text style={styles.helper}>작성한 문구는 그대로 있어요. 다시 시도하거나 복사해 카카오톡에 붙여넣으세요.</Text><View style={styles.info}><Text style={styles.infoText}>{message.trim()}</Text></View></>}
      </ScrollView>
      <View style={styles.actions}>
        {phase === 'write' ? <Primary label="보내기 전 확인" onPress={review} /> : phase === 'review' ? <><Primary label={busy ? '열고 있어요…' : '카카오톡 열기'} onPress={() => void share()} /><Secondary label="문구 수정하기" onPress={() => setPhase('write')} /></> : <><Primary label="문구 복사하기" onPress={() => void Clipboard.setStringAsync(message.trim())} /><Secondary label="카카오톡 다시 열기" onPress={() => void share()} /></>}
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function Primary({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={styles.primary}><Text style={styles.primaryText}>{label}</Text></Pressable>; }
function Secondary({ label, onPress }: { label: string; onPress: () => void }) { return <Pressable accessibilityRole="button" onPress={onPress} style={styles.secondary}><Text style={styles.secondaryText}>{label}</Text></Pressable>; }

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, flex: { flex: 1 },
  header: { height: 62, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 38 }, backText: { color: '#35241E', fontSize: 36 }, headerTitle: { color: '#35241E', fontSize: 18, fontWeight: '700' }, progress: { color: '#753E2E', fontSize: 12, fontWeight: '700' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24, gap: 14 },
  intro: { backgroundColor: '#FBE6D9', borderRadius: 21, padding: 17, gap: 6 }, eyebrow: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, title: { color: '#35241E', fontSize: 25, lineHeight: 35, fontWeight: '700' }, helper: { color: '#654B3F', fontSize: 14, lineHeight: 22 },
  editorCard: { borderRadius: 17, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', padding: 14, gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between' }, label: { color: '#753E2E', fontSize: 14, fontWeight: '700' }, count: { color: '#654B3F', fontSize: 12 },
  input: { minHeight: 150, color: '#35241E', fontSize: 16, lineHeight: 25, textAlignVertical: 'top', outlineStyle: 'none' } as never,
  note: { color: '#654B3F', fontSize: 13, lineHeight: 20 }, error: { color: '#C2452D', fontSize: 13 },
  info: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 16, padding: 16, gap: 9 }, infoText: { color: '#35241E', fontSize: 16, lineHeight: 25 },
  actions: { paddingHorizontal: 24, paddingTop: 9, paddingBottom: 14, gap: 10 },
  primary: { backgroundColor: '#FA7959', borderRadius: 15, minHeight: 52, justifyContent: 'center', alignItems: 'center' }, primaryText: { color: '#35241E', fontSize: 16, fontWeight: '700' },
  secondary: { backgroundColor: '#FFFCF6', borderRadius: 15, minHeight: 52, borderWidth: 1, borderColor: '#E8D1C3', justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: '#753E2E', fontSize: 16, fontWeight: '700' },
});
