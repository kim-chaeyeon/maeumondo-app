import { Platform, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { colors } from '@/theme/colors';
import { SCREEN_HEADER_HEIGHT } from '@/theme/layout';

export function QuestionScreenFrame({ title, children, footer, headerAction, backAction }: { title: string; children: React.ReactNode; footer?: React.ReactNode; headerAction?: React.ReactNode; backAction?: () => void }) {
  return <View style={styles.frame}>
    <View style={[styles.header, Platform.OS === 'web' && styles.webHeader]}>
      <Pressable onPress={backAction ?? (() => router.replace('/home'))} style={styles.back} accessibilityRole="button" accessibilityLabel="뒤로 가기"><Text style={styles.backText}>‹</Text></Pressable>
      <Text style={styles.headerTitle}>{title}</Text><View style={styles.headerAction}>{headerAction}</View>
    </View>
    <View style={styles.body}>{children}</View>
    {footer && <View style={styles.footer}>{footer}</View>}
  </View>;
}

export function PrimaryButton({ immediate = false, label, onPress, disabled }: { immediate?: boolean; label: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable immediate={immediate} onPress={onPress} disabled={disabled} accessibilityRole="button" style={[styles.button, disabled && { opacity: 0.5 }]}><Text style={styles.buttonText}>{label}</Text></Pressable>;
}

export function QuestionHeading({ date, prompt, compact = false, variant = 'normal' }: { date: string; prompt: string; compact?: boolean; variant?: 'normal' | 'answer' }) {
  const label = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(new Date(`${date}T12:00:00+09:00`));
  return <View style={[styles.questionCard, compact && styles.compactCard, variant === 'answer' && styles.answerCard]}>
    <Text style={[styles.eyebrow, variant === 'answer' && styles.answerEyebrow]}>{variant === 'answer' ? `오늘의 질문  ·  ${label}` : `${label} · 오늘의 질문`}</Text>
    <Text style={[styles.prompt, compact && styles.compactPrompt, variant === 'answer' && styles.answerPrompt]}>{prompt}</Text>
  </View>;
}

export function AnswerStatus({ name, answered }: { name: string; answered: boolean }) {
  return <View style={styles.status}><Text style={styles.statusName} numberOfLines={1}>{name}</Text><View style={[styles.statusChip, answered && styles.statusDone]}><Text style={[styles.statusLabel, answered && styles.statusDoneText]}>{answered ? '✓  답변 완료' : '미답변'}</Text></View></View>;
}

const styles = StyleSheet.create({
  frame: { flex: 1, width: '100%', maxWidth: 420, alignSelf: 'center', backgroundColor: colors.background },
  header: { height: SCREEN_HEADER_HEIGHT, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center' },
  webHeader: { marginTop: 44 },
  back: { width: 84, minHeight: 44, justifyContent: 'center' },
  headerAction: { width: 84, minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
  backText: { fontSize: 30, lineHeight: 34, color: colors.titleText },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: colors.titleText },
  body: { flex: 1, paddingHorizontal: 24, paddingTop: 18, gap: 18 },
  footer: { paddingHorizontal: 24, paddingBottom: 24, gap: 9 },
  button: { minHeight: 54, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  buttonText: { color: colors.titleText, fontSize: 17, fontWeight: '700' },
  questionCard: { width: '100%', backgroundColor: colors.nudgeBackground, borderRadius: 22, padding: 18, gap: 15 },
  compactCard: { backgroundColor: colors.nudgeBackground, gap: 9 },
  answerCard: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder, minHeight: 118, justifyContent: 'center' },
  answerEyebrow: { textAlign: 'center' },
  eyebrow: { color: colors.questionAccent, fontSize: 13, fontWeight: '700' },
  prompt: { color: colors.bodyText, fontSize: 24, lineHeight: 34, fontWeight: '700' },
  compactPrompt: { fontSize: 17, lineHeight: 26 },
  answerPrompt: { textAlign: 'center' },
  status: { flex: 1, minHeight: 82, backgroundColor: colors.selectionCard, borderWidth: 1, borderColor: colors.inputBorder, borderRadius: 14, padding: 14, gap: 6 },
  statusChip: { alignSelf: 'flex-start', backgroundColor: colors.nudgeBackground, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 13 },
  statusDone: { backgroundColor: colors.answerBackground },
  statusName: { fontSize: 12, color: colors.secondaryText },
  statusLabel: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: colors.bodyText },
  statusDoneText: { color: colors.completedText },
});
