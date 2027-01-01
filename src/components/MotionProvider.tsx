import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';
import { usePathname } from 'expo-router';

export type MotionTab = 'home' | 'photo' | 'sheet' | 'user';
type TabTransition = { current: MotionTab | null; previous: MotionTab | null; startedAt: number };
const MotionContext = createContext<{ reduced: boolean; tab: TabTransition }>({ reduced: true, tab: { current: null, previous: null, startedAt: 0 } });
export const useMotionPreferences = () => useContext(MotionContext);
const tabPaths: Record<string, MotionTab> = { '/home': 'home', '/memories': 'photo', '/exam': 'sheet', '/my': 'user' };
const modalPaths = new Set(['/notifications', '/exam-ticket-preview', '/poke']);

/** Presentation state only: never changes navigation, requests or screen keys. */
export function MotionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [reduced, setReduced] = useState(true);
  const [tab, setTab] = useState<TabTransition>({ current: tabPaths[pathname] ?? null, previous: null, startedAt: 0 });
  const previousPath = useRef(pathname);
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let mounted = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', value => {
      changed = true;
      if (mounted) setReduced(value);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (mounted && !changed) setReduced(value);
    }).catch(() => {});
    return () => { mounted = false; subscription.remove(); };
  }, []);
  useLayoutEffect(() => {
    const current = tabPaths[pathname];
    if (current) setTab(old => old.current === current ? old : { current, previous: old.current, startedAt: Date.now() });
  }, [pathname]);
  useLayoutEffect(() => {
    const oldPath = previousPath.current;
    previousPath.current = pathname;
    progress.stopAnimation();
    progress.setValue(1);
    if (Platform.OS !== 'web' || reduced || oldPath === pathname || modalPaths.has(pathname) || modalPaths.has(oldPath)) return;
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => { animation.stop(); };
  }, [pathname, reduced, progress]);
  return <MotionContext.Provider value={{ reduced, tab }}>
    <Animated.View style={{ flex: 1, opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>
  </MotionContext.Provider>;
}
