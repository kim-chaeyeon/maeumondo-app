import { Children, useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getMyFamily, type Family } from '@/lib/family';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { useFocusedTask } from '@/hooks/useFocusedTask';
import { colors } from '@/theme/colors';
import { useFontSize } from '@/components/FontSize';
import { BottomNav } from '@/components/BottomNav';
import { readReminder, type ReminderSetting } from '@/lib/daily-reminder';
import { getMyTitles } from '@/lib/exam';

export default function MyScreen() {
  const [family, setFamily] = useState<Family | null>(null);
  const [error, setError] = useState('');
  const [reminder, setReminder] = useState<ReminderSetting | null>(null);
  const [titleCount, setTitleCount] = useState<number | null>(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    void readReminder().then(value => { if (active) setReminder(value); }).catch(() => { /* Keep the last saved reminder. */ });
    void getMyTitles().then(items => { if (active) setTitleCount(new Set(items.map(item => item.title)).size); }).catch(() => { /* Preserve the last successful count on a temporary failure. */ });
    return () => { active = false; };
  }, []));
  const loadTask = useCallback(async (isCurrent: () => boolean) => { try { const f = await getMyFamily(true); if (!isCurrent()) return; if (!f) return router.replace('/home'); setFamily(f); setError(''); } catch { if (isCurrent()) setError('가족 정보를 불러오지 못했어요.'); } }, []);
  const load = useFocusedTask(loadTask);
  const partner = family?.nickname_for_partner || '가족';
  const { size } = useFontSize();
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}>
    <View style={styles.header}><Text style={styles.title}>마이페이지</Text></View>
    {family ? <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.profile}><View style={styles.avatar}><Image source={family.role === 'parent' ? require('../../assets/figma/characters/clover-parent.png') : require('../../assets/figma/characters/sprout-child.png')} resizeMode="contain" style={styles.character} /></View><View style={styles.profileBody}><Text style={styles.small}>우리 가족</Text><Text style={styles.profileName}>{family.partner_nickname_for_me || '나'}</Text></View></View>
      <Section title="가족과 문답"><Row label="상대 애칭 재설정" value={partner} onPress={() => router.push('/my/nickname')} /><Row label="매일 질문 알림" value={reminder ? (reminder.enabled ? `켜짐 · ${reminder.hour < 12 ? '오전' : '오후'} ${reminder.hour % 12 || 12}:${String(reminder.minute).padStart(2, '0')}` : '꺼짐') : undefined} onPress={() => router.push('/my/reminder')} /><Row label="획득한 가족 칭호" value={titleCount === null ? undefined : `${titleCount}개`} onPress={() => router.push('/my/titles')} /></Section>
      <Section title="앱 및 계정"><Row label="글자 크기" value={size === 'large' ? '크게 20px' : '보통 16px'} onPress={() => router.push('/my/text-size')} /><Row label="가족 연결 관리" value={family.status === 'closed' ? '연결 없음' : '연결 중'} onPress={() => router.push('/my/family')} /><Row label="개인정보 처리방침" onPress={() => router.push('/my/privacy')} /><Row label="회원 탈퇴" onPress={() => router.push('/my/delete-account')} /><Row label="로그아웃" danger onPress={() => router.push('/my/logout')} /></Section>
    </ScrollView> : error ? <View style={styles.center}><Text style={styles.small}>{error}</Text><Pressable onPress={() => void load()}><Text style={styles.link}>다시 시도하기</Text></Pressable></View> : <ContentSkeleton variant="profile" inset />}
    <BottomNav active="user" />
  </View></SafeAreaView>;
}
function Section({ title, children }: { title: string; children: React.ReactNode }) { const rows = Children.toArray(children); return <View style={styles.section}><Text style={styles.sectionTitle}>{title}</Text><View style={styles.group}>{rows.map((child, index) => <View key={index} style={index > 0 ? styles.separator : undefined}>{child}</View>)}</View></View>; }
function Row({ label, value, onPress, danger = false }: { label: string; value?: string; onPress?: () => void; danger?: boolean }) { return <Pressable accessibilityRole={onPress ? 'button' : 'text'} disabled={!onPress} onPress={onPress} style={styles.row}><Text style={[styles.rowLabel, danger && styles.danger]}>{label}</Text>{value && <Text style={styles.rowValue}>{value}</Text>}{onPress && <Text style={styles.chevron}>›</Text>}</Pressable>; }
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, maxWidth: 420, width: '100%', alignSelf: 'center' }, header: { height: 54, paddingHorizontal: 24, justifyContent: 'center' }, title: { color: '#35241E', fontSize: 20, fontWeight: '700' }, content: { paddingHorizontal: 24, paddingVertical: 18, gap: 16 }, profile: { backgroundColor: '#FBE6D9', borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }, avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' }, character: { width: 48, height: 54 }, profileBody: { gap: 3 }, small: { color: '#6F5246', fontSize: 14 }, profileName: { color: '#35241E', fontSize: 19, fontWeight: '700' }, section: { gap: 7 }, sectionTitle: { color: '#6F5246', fontSize: 14, fontWeight: '700' }, group: { backgroundColor: '#FFFCF6', borderWidth: 1, borderColor: '#E8D1C3', borderRadius: 17, paddingHorizontal: 14, paddingVertical: 3 }, row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 7 }, separator: { borderTopWidth: 1, borderTopColor: '#E8D1C3' }, rowLabel: { flex: 1, color: '#40332E', fontSize: 15, fontWeight: '700' }, danger: { color: '#873E29' }, rowValue: { color: '#6F5246', fontSize: 12 }, chevron: { color: '#753E2E', fontSize: 22 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }, link: { color: '#753E2E', fontWeight: '700' }, tabBar: { minHeight: 72, borderTopWidth: 1, borderTopColor: '#DDD0BE', backgroundColor: '#FFFAF1', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 4 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }, tabIcon: { width: 50, height: 28 }, tabText: { color: '#6F5246', fontSize: 11 } });
