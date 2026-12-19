import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { readReminder, saveReminder } from '@/lib/daily-reminder';
import { colors } from '@/theme/colors';

const hours = Array.from({ length: 24 }, (_, hour) => hour);
const label = (hour: number, minute = 0) => `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${String(minute).padStart(2, '0')}`;
export default function ReminderScreen() {
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState(20);
  const [minute, setMinute] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { void readReminder().then(value => { setEnabled(value.enabled); setHour(value.hour); setMinute(value.minute); }); }, []);
  const apply = async () => { setSaving(true); setError(''); try { await saveReminder(enabled, hour, minute); router.replace('/my'); } catch (e) { setError(e instanceof Error ? e.message : '알림을 저장하지 못했어요.'); } finally { setSaving(false); } };
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.header}><Pressable accessibilityRole="button" onPress={() => router.replace('/my')} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.title}>매일 질문 알림</Text><View style={styles.back} /></View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.heading}>가족과 이야기할 시간을 정해요</Text><Text style={styles.description}>선택한 시간에 오늘의 질문을 알려드려요.</Text>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: enabled }} onPress={() => setEnabled(value => !value)} style={styles.switchRow}><Text style={styles.rowTitle}>매일 알림 받기</Text><View style={[styles.switch, enabled && styles.switchOn]}><View style={[styles.knob, enabled && styles.knobOn]} /></View></Pressable>
      <View style={styles.timeCard}><Text style={styles.rowTitle}>알림 시간</Text><Text style={styles.timeValue}>{label(hour, minute)}</Text><Text style={styles.description}>시</Text><View style={styles.hours}>{hours.map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: hour === value }} onPress={() => setHour(value)} style={[styles.choice, hour === value && styles.choiceActive]}><Text style={styles.choiceText}>{label(value)}</Text></Pressable>)}</View><Text style={styles.description}>분</Text><View style={styles.hours}>{[0, 30].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ selected: minute === value }} onPress={() => setMinute(value)} style={[styles.choice, minute === value && styles.choiceActive]}><Text style={styles.choiceText}>{String(value).padStart(2, '0')}분</Text></Pressable>)}</View></View>
      {Platform.OS === 'web' && <Text style={styles.description}>기기 알림은 휴대폰 앱에서 설정할 수 있어요.</Text>}
      {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    </ScrollView>
    <Pressable accessibilityRole="button" disabled={saving || Platform.OS === 'web'} onPress={() => void apply()} style={[styles.button, Platform.OS === 'web' && styles.disabled]}><Text style={styles.buttonText}>{saving ? '저장 중...' : '설정 저장하기'}</Text></Pressable>
  </View></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center' }, header: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }, back: { width: 44, height: 44, justifyContent: 'center' }, backText: { fontSize: 30, color: '#35241E' }, title: { fontSize: 17, fontWeight: '700', color: '#35241E' }, content: { paddingHorizontal: 24, paddingTop: 22, gap: 16 }, heading: { fontSize: 23, lineHeight: 32, fontWeight: '800', color: '#35241E' }, description: { fontSize: 14, lineHeight: 22, color: '#6F5246' }, switchRow: { marginTop: 12, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 17, minHeight: 70, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, rowTitle: { color: '#35241E', fontSize: 16, fontWeight: '700' }, switch: { width: 46, height: 28, borderRadius: 14, backgroundColor: '#D7C6B8', padding: 3 }, switchOn: { backgroundColor: '#FA7959' }, knob: { width: 22, height: 22, backgroundColor: 'white', borderRadius: 11 }, knobOn: { alignSelf: 'flex-end' }, timeCard: { backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 17, padding: 16, gap: 13 }, timeValue: { color: '#C2452D', fontSize: 24, fontWeight: '800' }, hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { borderColor: '#E8D1C3', borderWidth: 1, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8 }, choiceActive: { backgroundColor: '#FBE6D9', borderColor: '#FA7959' }, choiceText: { color: '#753E2E', fontSize: 13, fontWeight: '700' }, error: { color: '#C2452D', fontSize: 13 }, button: { marginHorizontal: 24, marginBottom: 24, minHeight: 54, borderRadius: 15, backgroundColor: '#FA7959', alignItems: 'center', justifyContent: 'center' }, disabled: { opacity: 0.5 }, buttonText: { color: '#35241E', fontWeight: '800', fontSize: 16 } });
