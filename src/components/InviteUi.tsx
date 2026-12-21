import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { colors } from '@/theme/colors';

export function InvitePage({ children, bottom, title, step, back = true }: {
  children: ReactNode; bottom?: ReactNode; title?: string; step?: string; back?: boolean;
}) {
  return <SafeAreaView style={styles.screen}>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          {step ? <InviteStepHeader title={title || '가족 초대하기'} step={step} />
            : <View style={styles.nav}><Pressable accessibilityRole="button" onPress={back ? () => router.replace('/setup') : undefined} disabled={!back} style={styles.back}><Text style={styles.backText}>{back ? '‹' : ''}</Text></Pressable><Text style={styles.navTitle}>{title || '가족 초대'}</Text><View style={styles.back} /></View>}
          <View style={styles.body}>{children}</View>
          {bottom ? <View style={styles.bottom}>{bottom}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function InviteStepHeader({ title, step }: { title: string; step: string }) {
  return <><View style={styles.stepRow}>
    <Text style={styles.eyebrow}>{title}</Text><Text style={styles.step}>{step}</Text>
  </View><View style={styles.progress}><View style={styles.progressOn} /><View style={step === '02 / 02' ? styles.progressOn : styles.progressOff} /></View></>;
}

export function ActionButton({ immediate = false, label, onPress, secondary = false, disabled = false, yellow = false }: {
  immediate?: boolean; label: string; onPress: () => void; secondary?: boolean; disabled?: boolean; yellow?: boolean;
}) {
  return <Pressable immediate={immediate} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[styles.button, secondary && styles.secondary, yellow && styles.yellow, disabled && styles.disabled]}>
    <Text style={styles.buttonText}>{label}</Text>
  </Pressable>;
}

export const inviteStyles = StyleSheet.create({
  title: { color: colors.introText, fontSize: 32, lineHeight: 42, fontWeight: '700', letterSpacing: -0.8 },
  subtitle: { color: colors.stepText, fontSize: 15, lineHeight: 23, marginTop: 12 },
  card: { backgroundColor: colors.selectionCard, borderColor: '#E7CDBF', borderWidth: 1, borderRadius: 18, padding: 15 },
  label: { color: colors.introText, fontSize: 16, fontWeight: '700', lineHeight: 24 },
  input: { height: 50, borderWidth: 1, borderColor: colors.primary, borderRadius: 16, backgroundColor: '#FFFFFF', paddingHorizontal: 12, fontSize: 16, color: colors.bodyText, marginTop: 11 },
  hint: { color: colors.stepText, fontSize: 13, lineHeight: 20, marginTop: 12 },
  error: { color: colors.questionAccent, fontSize: 14, lineHeight: 21, marginTop: 12 },
  note: { color: '#654B3F', fontSize: 14, lineHeight: 22 },
});

const styles = StyleSheet.create({
  fill: { flex: 1 }, screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  content: { width: '100%', maxWidth: 420, alignSelf: 'center', flexGrow: 1, paddingHorizontal: 24, paddingTop: Platform.OS === 'web' ? 56 : 12, paddingBottom: Platform.OS === 'web' ? 40 : 12 },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { color: colors.inviteText, fontSize: 13, fontWeight: '700', lineHeight: 20 },
  step: { color: colors.stepText, fontSize: 12, fontWeight: '700', lineHeight: 20 },
  progress: { flexDirection: 'row', gap: 8, marginTop: 10 },
  progressOn: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#DE4A38' },
  progressOff: { flex: 1, height: 4, borderRadius: 2, backgroundColor: '#E5D6C7' },
  nav: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, justifyContent: 'center' },
  backText: { fontSize: 28, color: colors.titleText, lineHeight: 32 },
  navTitle: { color: colors.titleText, fontSize: 16, fontWeight: '700' },
  body: { flexGrow: 1 }, bottom: { gap: 10, paddingTop: 18 },
  button: { minHeight: 54, paddingHorizontal: 12, borderRadius: 16, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  secondary: { backgroundColor: '#FFFAF0', borderWidth: 1, borderColor: '#E7CDBF' },
  yellow: { backgroundColor: colors.kakao }, disabled: { backgroundColor: '#EDDBD1' },
  buttonText: { color: colors.introText, fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
