import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/colors';

export function SettingFrame({ title, children, footer, backTo = '/my' }: { title: string; children: React.ReactNode; footer?: React.ReactNode; backTo?: '/my' | '/setup' | '/my/account' | '/home' }) {
  return <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}><View style={styles.page}><View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" onPress={() => router.dismissTo(backTo)} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><Text style={styles.headerTitle}>{title}</Text><View style={styles.back} /></View><View style={styles.content}>{children}</View>{footer && <View style={styles.footer}>{footer}</View>}</View></SafeAreaView>;
}
export function SettingButton({ immediate = false, label, onPress, disabled = false }: { immediate?: boolean; label: string; onPress: () => void; disabled?: boolean }) { return <Pressable immediate={immediate} accessibilityRole="button" disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}><Text style={styles.buttonText}>{label}</Text></Pressable>; }
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.background }, page: { flex: 1, maxWidth: 420, width: '100%', alignSelf: 'center' }, header: { height: 54, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, back: { width: 44, height: 44, justifyContent: 'center' }, backText: { fontSize: 30, color: '#35241E' }, headerTitle: { color: '#35241E', fontSize: 17, fontWeight: '700' }, content: { flex: 1, paddingHorizontal: 24, paddingTop: 18, gap: 18 }, footer: { paddingHorizontal: 24, paddingVertical: 12 }, button: { minHeight: 50, borderRadius: 16, backgroundColor: '#FA7959', alignItems: 'center', justifyContent: 'center' }, disabled: { opacity: 0.5 }, buttonText: { color: '#35241E', fontSize: 16, fontWeight: '700' } });
