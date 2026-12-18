import { useEffect, useState } from 'react';
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { prepareKakaoShare, sharePokeMessage } from '@/lib/invite-sharing';
import { sendPoke } from '@/lib/notifications';
import { colors } from '@/theme/colors';

const messages = ['오늘도 네 이야기가 궁금해!', '천천히, 편할 때 답해 줘.', '우리 오늘 한 줄만 나눠 볼까?'];

export default function PokeScreen() {
  const close = () => router.canGoBack() ? router.back() : router.replace('/home');
  const [selected, setSelected] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (Platform.OS === 'web') void prepareKakaoShare().catch(() => {}); }, []);
  const submit = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      await sharePokeMessage(messages[selected]);
      await sendPoke(messages[selected]);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error && cause.message.includes('POKE_TOO_SOON') ? '잠시 후 다시 보내 주세요.' : '응원을 보내지 못했어요. 다시 시도해 주세요.');
    } finally { setBusy(false); }
  };
  return <SafeAreaView style={styles.page}>
    <View style={styles.sheet}>
      <View style={styles.handle} />
      <View style={styles.top}><Text style={styles.badge}>콕 찌르기</Text><Pressable accessibilityRole="button" onPress={close} style={styles.cancel}><Text style={styles.cancelText}>취소</Text></Pressable></View>
      <Text style={styles.title}>{sent ? '응원 알림을 보냈어요!' : '어떤 응원을 보낼까요?'}</Text>
      <Text style={styles.subtitle}>{sent ? '카카오톡에서도 메시지 전송을 마무리해 주세요.' : '메시지를 고른 뒤 카카오톡에서 보낼 수 있어요.'}</Text>
      {!sent ? <View style={styles.options}>{messages.map((message, index) => <Pressable key={message} accessibilityRole="radio" accessibilityState={{ checked: selected === index }} onPress={() => setSelected(index)} style={[styles.option, selected === index && styles.optionSelected]}><Text style={styles.check}>{selected === index ? '✓' : '○'}</Text><Text style={styles.optionText}>{message}</Text>{selected === index && <Text style={styles.selectedLabel}>선택됨</Text>}</Pressable>)}</View> : null}
      {!sent ? <Pressable accessibilityRole="button" onPress={() => router.push('/poke/custom')} style={styles.custom}><Text style={styles.customText}>직접 쓰기  ›</Text></Pressable> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable accessibilityRole="button" disabled={busy} onPress={sent ? close : () => void submit()} style={styles.send}><Text style={styles.sendText}>{sent ? '홈으로 돌아가기' : busy ? '보내는 중…' : '카카오톡 열기  →'}</Text></Pressable>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(48,33,25,0.54)' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 26, gap: 14 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#CFAD9B', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { backgroundColor: '#FBE6D9', color: '#753E2E', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, fontWeight: '700' },
  cancel: { minWidth: 56, minHeight: 44, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#753E2E', fontSize: 14, fontWeight: '700' },
  title: { color: '#35241E', fontSize: 25, fontWeight: '700', lineHeight: 34 },
  subtitle: { color: '#654B3F', fontSize: 14, lineHeight: 22, marginTop: -9 },
  options: { gap: 8 },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 12, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', borderRadius: 15 },
  optionSelected: { backgroundColor: '#FBE6D9', borderColor: '#FA7959' },
  check: { color: '#753E2E', fontSize: 16, fontWeight: '700' },
  optionText: { flex: 1, color: '#35241E', fontSize: 15, fontWeight: '700' },
  selectedLabel: { color: '#753E2E', fontSize: 11, fontWeight: '700', backgroundColor: '#FFFCF6', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 },
  custom: { minHeight: 48, backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  customText: { color: '#753E2E', fontSize: 15, fontWeight: '700' },
  send: { minHeight: 54, backgroundColor: '#FA7959', borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#35241E', fontSize: 16, fontWeight: '700' },
  error: { color: '#C2452D', fontSize: 14 },
});
