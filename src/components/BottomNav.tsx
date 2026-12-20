import { Platform, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/BouncePressable';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText as Text } from '@/components/FontSize';
import { NavIcon, type NavIconName } from '@/components/NavIcon';

const tabs: { name: NavIconName; label: string; route: '/home' | '/memories' | '/exam' | '/my' }[] = [
  { name: 'home', label: '홈', route: '/home' },
  { name: 'photo', label: '추억', route: '/memories' },
  { name: 'sheet', label: '시험', route: '/exam' },
  { name: 'user', label: '마이', route: '/my' },
];

export function BottomNav({ active }: { active: Exclude<NavIconName, 'bell'> }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'web' ? 20 : 10) }]}>
    {tabs.map(tab => <Pressable key={tab.name} accessibilityRole="tab" accessibilityState={{ selected: tab.name === active }} onPress={() => { if (tab.name !== active) { if (tab.name === 'sheet') router.push('/exam-ticket-preview'); else router.replace(tab.route); } }} style={styles.tab}>
      <View style={[styles.iconBox, tab.name === active && styles.selected]}><NavIcon name={tab.name} active={tab.name === active} size={22} /></View>
      <Text style={[styles.label, tab.name === active && styles.labelSelected]}>{tab.label}</Text>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  bar: { minHeight: 72, borderTopWidth: 1, borderTopColor: '#DDD0BE', backgroundColor: '#FFFAF1', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 5 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconBox: { width: 50, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  selected: { backgroundColor: '#FBE6D9' },
  label: { color: '#6F5246', fontSize: 11 },
  labelSelected: { color: '#C2452D', fontWeight: '700' },
});
