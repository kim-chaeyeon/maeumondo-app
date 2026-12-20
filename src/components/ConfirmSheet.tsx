import { Modal, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { AppText as Text } from '@/components/FontSize';

export function ConfirmSheet({ visible, badge, title, message, cancelLabel, confirmLabel, onCancel, onConfirm, darkCancel = false }: { visible: boolean; badge: string; title: string; message: string; cancelLabel: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void; darkCancel?: boolean }) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={styles.overlay}><View style={styles.card}>
      <Text style={styles.badge}>{badge}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={onCancel} style={[styles.button, darkCancel ? styles.dark : styles.coral]}><Text style={[styles.buttonText, darkCancel && styles.lightText]}>{cancelLabel}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={onConfirm} style={[styles.button, styles.outline]}><Text style={styles.outlineText}>{confirmLabel}</Text></Pressable>
    </View></View>
  </Modal>;
}
const styles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: 'rgba(53,36,30,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }, card: { width: '100%', maxWidth: 360, backgroundColor: '#FDF4E4', borderRadius: 30, padding: 22, gap: 10 }, badge: { alignSelf: 'flex-start', backgroundColor: '#FBE6D9', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, color: '#753E2E', fontSize: 12, fontWeight: '700', overflow: 'hidden' }, title: { marginTop: 4, color: '#35241E', fontSize: 22, lineHeight: 31, fontWeight: '700' }, message: { color: '#6F5246', fontSize: 14, lineHeight: 23, marginBottom: 8 }, button: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 13 }, coral: { backgroundColor: '#FA7959' }, dark: { backgroundColor: '#35241E' }, outline: { backgroundColor: '#FDF4E4', borderColor: '#D49B82', borderWidth: 1 }, buttonText: { color: '#35241E', fontSize: 15, fontWeight: '700' }, lightText: { color: '#FFFCF6' }, outlineText: { color: '#873E29', fontSize: 15, fontWeight: '700' } });
