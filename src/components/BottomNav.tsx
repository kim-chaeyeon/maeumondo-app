import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useMotionPreferences } from '@/components/MotionProvider';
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
  const { reduced, tab: transition } = useMotionPreferences();
  const [width, setWidth] = useState(0);
  const [tabTop, setTabTop] = useState(0);
  const [iconTop, setIconTop] = useState(0);
  const position = useRef(new Animated.Value(tabs.findIndex(tab => tab.name === active))).current;
  useLayoutEffect(() => {
    const target = tabs.findIndex(tab => tab.name === active);
    position.stopAnimation();
    const remaining = 180 - (Date.now() - transition.startedAt);
    if (reduced || !width || transition.current !== active || !transition.previous || remaining <= 0) {
      position.setValue(target);
      return;
    }
    const previous = tabs.findIndex(tab => tab.name === transition.previous);
    const elapsed = 1 - remaining / 180;
    position.setValue(previous + (target - previous) * Easing.bezier(0.2, 0, 0, 1)(elapsed));
    const animation = Animated.timing(position, { toValue: target, duration: remaining, easing: Easing.bezier(0.2, 0, 0, 1), useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, transition, width, position]);
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)} style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'web' ? 20 : 10) }]}>
    {width > 0 && <Animated.View pointerEvents="none" accessible={false} style={[styles.indicator, { top: tabTop + iconTop, left: 12 + (width - 24) / 8 - 25, transform: [{ translateX: position.interpolate({ inputRange: [0, 3], outputRange: [0, (width - 24) * 3 / 4] }) }] }]} />}
    {tabs.map(tab => <Pressable key={tab.name} onLayout={tab.name === 'home' ? event => setTabTop(event.nativeEvent.layout.y) : undefined} accessibilityRole="tab" aria-selected={Platform.OS === 'web' ? tab.name === active : undefined} accessibilityState={{ selected: tab.name === active }} onPress={() => { if (tab.name !== active) { if (tab.name === 'sheet') router.push('/exam-ticket-preview'); else router.replace(tab.route); } }} style={styles.tab}>
      <View onLayout={tab.name === 'home' ? event => setIconTop(event.nativeEvent.layout.y) : undefined} style={[styles.iconBox, width === 0 && tab.name === active && styles.selected]}><NavIcon name={tab.name} active={tab.name === active} size={22} /></View>
      <Text style={[styles.label, tab.name === active && styles.labelSelected]}>{tab.label}</Text>
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  bar: { minHeight: 72, borderTopWidth: 1, borderTopColor: '#DDD0BE', backgroundColor: '#FFFAF1', flexDirection: 'row', paddingHorizontal: 12, paddingTop: 5 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconBox: { width: 50, height: 29, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  selected: { backgroundColor: '#FBE6D9' },
  indicator: { position: 'absolute', width: 50, height: 29, borderRadius: 15, backgroundColor: '#FBE6D9' },
  label: { color: '#6F5246', fontSize: 11 },
  labelSelected: { color: '#C2452D', fontWeight: '700' },
});
