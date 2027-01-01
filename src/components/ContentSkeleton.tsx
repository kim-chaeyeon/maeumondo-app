import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Animated, Easing, Platform, ScrollView, StyleSheet, View, type DimensionValue } from 'react-native';
import { AppText as Text } from '@/components/FontSize';
import { OnboardingShape } from './OnboardingShape';
import type { OnboardingVariant } from './OnboardingSkeleton';
import { BottomNav } from '@/components/BottomNav';

export type SkeletonVariant = OnboardingVariant | 'home' | 'solo-home' | 'list' | 'profile' | 'question' | 'editor' | 'answers' | 'detail' | 'share' | 'exam' | 'titles' | 'family' | 'notifications' | 'summary' | 'photo' | 'album' | 'invite';
const Bar = ({ width = '100%', height = 14, round = 7 }: { width?: DimensionValue; height?: number; round?: number }) => <View style={{ width, height, borderRadius: round, backgroundColor: '#EBDCCD' }} />;
const Lines = () => <><Bar width="84%" /><Bar width="62%" height={12} /></>;
const Card = ({ children, height }: { children?: ReactNode; height?: number }) => <View style={[styles.card, height ? { minHeight: height } : undefined]}>{children || <Lines />}</View>;
const Person = () => <View style={styles.row}><Bar width={48} height={48} round={24} /><View style={styles.grow}><Bar width="65%" /><Bar width="85%" height={10} /></View><Bar width={72} height={38} round={12} /></View>;
const Button = () => <Bar height={48} round={15} />;
function Shape({ variant }: { variant: SkeletonVariant }) {
  if (variant === 'start' || variant === 'setup' || variant.startsWith('invite-')) return <OnboardingShape variant={variant as OnboardingVariant} />;
  if (variant === 'invite') return <View style={styles.stack}><Bar width="40%" height={16} /><Bar width="85%" height={28} /><Bar width="64%" height={28} /><Bar width="94%" height={14} /><Card height={240}><View style={{ flex: 1 }} /><Bar width="70%" height={20} /></Card><Lines /><Button /><Button /></View>;
  if (variant === 'album') return <View style={styles.stack}>{[0, 1].map(i => <Card key={i}><View style={{ aspectRatio: 1.35, backgroundColor: '#EBDCCD', borderRadius: 16 }} /><Bar width="36%" height={12} /><Bar width="86%" height={18} /><Button /></Card>)}</View>;
  if (variant === 'photo') return <View style={{ height: '100%', backgroundColor: '#EBDCCD' }} />;
  if (variant === 'summary') return <View style={styles.stack}><Bar /><Bar width="88%" /><Bar width="58%" /></View>;
  if (variant === 'home') return <View style={styles.stack}>
    <View style={[styles.row, styles.homeHeader]}><Bar width={102} height={30} /><View style={{ flex: 1 }} /><Bar width={28} height={28} round={14} /><Bar width={36} height={36} round={18} /></View>
    <Card><Person /></Card>
    <Card height={304}><View style={styles.row}><Bar width={85} height={12} /><View style={{ flex: 1 }} /><Bar width={65} height={12} /></View><Bar height={23} /><Bar width="70%" height={23} /><View style={styles.row}>{[0, 1].map(i => <View key={i} style={[styles.grow, styles.status]}><Bar width="40%" height={10} /><Bar width="78%" height={13} /></View>)}</View><Bar height={39} round={10} /><Button /></Card>
    <Card><View style={styles.row}><Bar width={34} height={34} round={10} /><View style={styles.grow}><Lines /></View></View></Card>
    <Bar width="48%" height={19} />{[0, 1].map(i => <Card key={i}><View style={styles.row}><Bar width={30} height={30} round={15} /><Bar width="72%" height={12} /></View></Card>)}
  </View>;
  if (variant === 'solo-home') return <View style={styles.stack}>
    <View style={[styles.row,styles.homeHeader]}><Bar width={102} height={30}/><View style={{flex:1}}/><Bar width={28} height={28} round={14}/><Bar width={36} height={36} round={18}/></View>
    <Card height={80}><View style={styles.row}><Bar width={48} height={48} round={24}/><View style={styles.grow}><Bar width="54%"/><Bar width="42%" height={10}/></View></View></Card>
    <Card height={294}><Bar width="40%" height={12}/><View style={{gap:10,marginVertical:14}}><Bar width="66%" height={24}/><Bar width="58%" height={24}/></View><Lines/><View style={{flex:1}}/><Button/></Card>
    <Card height={218}><View style={styles.row}><Bar width={58} height={64} round={16}/><View style={styles.grow}><Bar width="80%"/><Bar width="92%" height={12}/></View></View><Lines/><View style={{flex:1}}/><Button/></Card>
  </View>;
  if (variant === 'profile') return <View style={styles.stack}><Card><Person /></Card>{[0, 1].map(i => <View key={i} style={styles.stack}><Bar width="32%" /><Card>{Array.from({ length: i === 0 ? 3 : 5 }, (_, j) => <View key={j} style={[styles.row, { minHeight: 42 }]}><Bar width="53%" /><View style={{ flex: 1 }} /><Bar width="22%" height={11} /></View>)}</Card></View>)}</View>;
  if (variant === 'list' || variant === 'notifications') return <View style={styles.stack}>{Array.from({ length: variant === 'list' ? 5 : 3 }, (_, i) => <Card key={i}><View style={styles.row}><Bar width={40} height={40} round={variant === 'list' ? 10 : 20} /><View style={styles.grow}><Bar width={i % 2 ? '70%' : '94%'} /><Bar width="48%" height={10} /></View></View></Card>)}</View>;
  if (variant === 'family' || variant === 'titles') return <View style={styles.stack}><Bar width="30%" height={12} /><Bar width="80%" height={28} /><Bar width="90%" height={12} /><Card height={140}><Person /><Lines /></Card>{variant === 'titles' && <Card height={150}><Lines /><Button /></Card>}</View>;
  if (variant === 'exam') return <View style={styles.stack}><Card><Bar width="45%" /><Bar height={145} round={18} /><Bar width="70%" height={24} /><Lines /></Card><Card><Person /></Card><Card><View style={styles.row}>{[0, 1, 2].map(i => <View key={i} style={styles.grow}><Bar width="65%" height={24} /><Bar width="80%" height={10} /></View>)}</View></Card><Button /></View>;
  return <View style={styles.stack}><Card height={118}><Bar width="50%" height={12} /><Bar height={22} /><Bar width="70%" height={22} /></Card>
    {variant === 'editor' ? <><Card height={322}><Bar width="28%" /><Lines /><View style={{ flex: 1 }} /><Bar width="30%" height={24} /></Card><Bar height={48} round={15} /></> : variant === 'share' ? <Card height={330}><Lines /><Bar height={170} round={15} /><Lines /></Card> : <>{[0, 1].map(i => <Card key={i}><Bar width="32%" /><Lines /></Card>)}{variant === 'detail' && <Card><Lines /><Bar width="65%" /></Card>}</>}
    <Button />
  </View>;
}

export function ContentSkeleton({ variant = 'list', inset = false, immediate = false, message }: { variant?: SkeletonVariant; inset?: boolean; immediate?: boolean; message?: string }) {
  const [visible, setVisible] = useState(immediate);
  const [slow, setSlow] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => subscription.remove();
  }, []);
  const [width, setWidth] = useState(360);
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let active = true;
    let preferenceChanged = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      preferenceChanged = true;
      if (active) setReduceMotion(value);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (active && !preferenceChanged) setReduceMotion(value);
    }).catch(() => {});
    const delay = setTimeout(() => setVisible(true), 200);
    const explanation = setTimeout(() => setSlow(true), 3000);
    return () => { active = false; subscription.remove(); clearTimeout(delay); clearTimeout(explanation); };
  }, []);
  useEffect(() => {
    if (!visible || reduceMotion || !foreground) return;
    const animation = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }));
    animation.start();
    return () => { animation.stop(); progress.setValue(0); };
  }, [visible, reduceMotion, foreground, progress]);
  const onboarding = variant === 'start' || variant === 'setup' || variant.startsWith('invite-');
  const inline = variant === 'summary' || variant === 'photo';
  const body = <View style={[styles.surface, onboarding && { flexGrow: 1 }, variant === 'photo' && { height: '100%' }, inset && styles.inset, (variant === 'home' || variant === 'solo-home') && styles.home]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <View style={{ opacity: visible ? 1 : 0, ...(onboarding ? { flexGrow: 1 } : {}), ...(variant === 'photo' ? { height: '100%' } : {}) }} accessible={false} importantForAccessibility="no-hide-descendants"><Shape variant={variant} /></View>
    {visible && !reduceMotion && <Animated.View pointerEvents="none" style={[styles.shimmer, { transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [-120, width + 120] }) }] }]}>{[0.03, 0.07, 0.12, 0.2, 0.12, 0.07, 0.03].map((opacity, i) => <View key={i} style={{ flex: 1, backgroundColor: `rgba(255,255,255,${opacity})` }} />)}</Animated.View>}
    {slow && variant !== 'photo' && <Text accessibilityLiveRegion="polite" style={styles.explanation}>{message || (inline ? 'AI가 내용을 정리하고 있어요.' : '저장된 내용을 불러오고 있어요. 잠시만 기다려 주세요.')}</Text>}
  </View>;
  return <View style={[styles.root, variant === 'photo' && { height: '100%' }, !inline && variant !== 'list' && variant !== 'album' && styles.screen]} accessibilityLabel="내용을 불러오는 중" accessibilityState={{ busy: true }}>
    {inline || variant === 'list' || variant === 'album' ? body : <ScrollView contentContainerStyle={{ paddingBottom: onboarding ? 0 : 16, ...(onboarding ? { flexGrow: 1 } : {}) }}>{body}</ScrollView>}
    {(variant === 'home' || variant === 'solo-home') && <BottomNav active="home" />}
  </View>;
}
const styles = StyleSheet.create({
  root: { width: '100%' }, screen: { flex: 1, maxWidth: 420, alignSelf: 'center' }, surface: { overflow: 'hidden' }, inset: { paddingHorizontal: 24, paddingTop: 18 }, home: { paddingHorizontal: 20, paddingTop: Platform.OS === 'web' ? 44 : 0 }, homeHeader: { height: 54 },
  stack: { gap: 12 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, grow: { flex: 1, gap: 9 }, status: { backgroundColor: '#F5EBE0', padding: 12, borderRadius: 12 },
  card: { padding: 14, gap: 13, borderRadius: 18, backgroundColor: '#FFFCF6', borderColor: '#E8D1C3', borderWidth: 1 },
  shimmer: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 120, flexDirection: 'row' },
  explanation: { color: '#6F5246', fontSize: 13, lineHeight: 21, marginTop: 16, textAlign: 'center' },
});
