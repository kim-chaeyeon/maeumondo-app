import { useState } from 'react';
import { StyleSheet, Text as NativeText, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text, useFontSize, type FontSize } from '@/components/FontSize';
import { SettingButton, SettingFrame } from '@/components/SettingFrame';
import { router } from 'expo-router';

const options: { value: FontSize; label: string; detail: string }[] = [
  { value: 'normal', label: '보통 16px', detail: '기본 글자 크기' },
  { value: 'large', label: '크게 20px', detail: '한눈에 보기 쉬운 크기' },
];

export default function TextSizeScreen() {
  const { size, setSize } = useFontSize();
  const [selected, select] = useState<FontSize>(size);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const apply = async () => {
    setBusy(true); setError('');
    try { await setSize(selected); router.dismissTo('/my'); }
    catch { setError('글자 크기를 저장하지 못했어요. 다시 시도해 주세요.'); }
    finally { setBusy(false); }
  };
  return <SettingFrame title="글자 크기" footer={<SettingButton label={busy ? '적용 중…' : '글자 크기 적용하기'} onPress={() => void apply()} disabled={busy} />}>
    <View style={styles.intro}><Text style={styles.eyebrow}>보기 설정</Text><Text style={styles.title}>편하게 읽는 글자 크기</Text><Text style={styles.description}>크기를 고르면 아래에서 질문과 답변을 미리 볼 수 있어요.</Text></View>
    <View style={styles.options}>{options.map(option => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ selected: selected === option.value }} onPress={() => select(option.value)} style={[styles.option, selected === option.value && styles.selected]}><View style={styles.optionCopy}><NativeText style={styles.optionLabel}>{option.label}</NativeText><NativeText style={styles.optionDetail}>{option.detail}</NativeText></View><View style={styles.indicator} importantForAccessibility="no-hide-descendants">{selected === option.value ? <NativeText style={styles.check}>✓</NativeText> : <View style={styles.radio} />}</View></Pressable>)}</View>
    <View style={styles.preview}><NativeText style={styles.previewLabel}>미리보기 · {selected === 'large' ? '20px' : '16px'}</NativeText><NativeText style={[styles.question, { fontSize: selected === 'large' ? 23 : 18, lineHeight: selected === 'large' ? 33 : 27 }]}>가장 행복했던 순간은 언제였나요?</NativeText><NativeText style={[styles.answer, { fontSize: selected === 'large' ? 20 : 16, lineHeight: selected === 'large' ? 30 : 24 }]}>작년 가을, 함께 바다에 간 날이 떠올라요.</NativeText></View>
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
  </SettingFrame>;
}

const styles = StyleSheet.create({
  intro: { gap: 7 }, eyebrow: { color: '#B74D35', fontSize: 13, fontWeight: '700' }, title: { color: '#35241E', fontSize: 25, lineHeight: 34, fontWeight: '700' }, description: { color: '#6F5246', fontSize: 14, lineHeight: 22 },
  options: { gap: 10 },
  option: { minHeight: 88, borderRadius: 17, borderWidth: 1, borderColor: '#E8D1C3', backgroundColor: '#FFFCF6', paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  selected: { backgroundColor: '#FBE6D9', borderColor: '#FF795B' },
  optionCopy: { flex: 1, gap: 8 },
  indicator: { width: 20, height: 24, alignItems: 'center', justifyContent: 'center' },
  check: { color: '#753E2E', fontSize: 21, lineHeight: 24, fontWeight: '600' },
  radio: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: '#8B6A59' },
  optionLabel: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: '#35241E' },
  optionDetail: { fontSize: 12, lineHeight: 18, color: '#6F5246' },
  preview: { borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 18, backgroundColor: '#FFFCF6', padding: 18, gap: 11 }, previewLabel: { fontSize: 13, fontWeight: '700', color: '#B74D35' }, question: { color: '#35241E', fontWeight: '700' }, answer: { color: '#6F5246' }, error: { color: '#C2452D', fontSize: 13 },
});
