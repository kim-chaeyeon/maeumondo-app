import { forwardRef, useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, Pressable as NativePressable, StyleSheet, type PressableProps } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export type BouncePressableProps = PressableProps & {
  /** Browser popup, clipboard, camera and keyboard actions must retain user activation. */
  immediate?: boolean;
  /** Immediate action with restrained feedback; default retains its delayed action. */
  feedbackVariant?: 'default' | 'subtle';
  /** Dismiss backdrops are not buttons and should not scale the sheet. */
  feedback?: boolean;
};
const AnimatedPressable = Animated.createAnimatedComponent(NativePressable);
const easing = Easing.bezier(0.23, 1, 0.32, 1);

/** Same layout/hit target as Pressable; only the rendered transform changes. */
export const Pressable = forwardRef<ComponentRef<typeof NativePressable>, BouncePressableProps>(function BouncePressable(
  { style, children, onPress, onPressIn, onPressOut, disabled, immediate = false, feedback = true, feedbackVariant = 'default', onHoverIn, onHoverOut, ...props }, ref,
) {
  const systemReduced = useReducedMotion();
  const [reduced, setReduced] = useState(systemReduced);
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const scale = useSharedValue(1);
  const alive = useRef(true);
  const locked = useRef(false);
  const pending = useRef<Parameters<NonNullable<PressableProps['onPress']>>[0] | null>(null);
  const latest = useRef({ onPress, disabled });
  latest.current = { onPress, disabled };
  useEffect(() => {
    alive.current = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (alive.current) setReduced(value); });
    return () => { alive.current = false; pending.current = null; cancelAnimation(scale); subscription.remove(); };
  }, [scale]);
  useEffect(() => {
    if (disabled) { pending.current = null; locked.current = false; cancelAnimation(scale); scale.set(1); setPressed(false); }
  }, [disabled, scale]);
  const finish = () => {
    if (!alive.current) return;
    const event = pending.current;
    pending.current = null;
    locked.current = false;
    if (event && !latest.current.disabled) latest.current.onPress?.(event);
  };
  const resolved = StyleSheet.flatten(typeof style === 'function' ? style({ pressed, hovered }) : style);
  // Keep caller transforms (e.g. translated close buttons) before the press scale.
  const baseTransform = resolved?.transform;
  const animatedStyle = useAnimatedStyle(() => ({ transform: [...(Array.isArray(baseTransform) ? baseTransform : []), { scale: scale.get() }] }), [baseTransform]);
  return <AnimatedPressable {...props} ref={ref} disabled={disabled}
    style={[resolved, animatedStyle]}
    onHoverIn={event => { setHovered(true); onHoverIn?.(event); }}
    onHoverOut={event => { setHovered(false); onHoverOut?.(event); }}
    onPressIn={event => {
      if (disabled || locked.current) return;
      setPressed(true);
      if (!reduced && feedback) scale.set(withTiming(feedbackVariant === 'subtle' ? 0.98 : 0.96, { duration: feedbackVariant === 'subtle' ? 70 : 90, easing }));
      onPressIn?.(event);
    }}
    onPressOut={event => {
      setPressed(false);
      if (!locked.current) scale.set(withTiming(1, { duration: reduced || !feedback ? 0 : 120, easing }));
      onPressOut?.(event);
    }}
    onPress={event => {
      if (disabled || locked.current || !onPress) return;
      event.persist?.();
      locked.current = true;
      const synchronous = reduced || !feedback || (immediate && Platform.OS === 'web') || feedbackVariant === 'subtle';
      pending.current = synchronous ? null : event;
      if (reduced || !feedback) { scale.set(1); locked.current = false; onPress(event); return; }
      if (feedbackVariant === 'subtle') {
        // Activation is immediate; completion only unlocks subsequent taps.
        scale.set(withTiming(1, { duration: 120, easing }, finished => { if (finished) scheduleOnRN(finish); }));
        onPress(event);
        return;
      }
      // A quick tap still shows compression, a small overshoot, then settles before navigation.
      scale.set(withSequence(
        withTiming(0.96, { duration: 45, easing }),
        withTiming(1.025, { duration: 85, easing }),
        withTiming(1, { duration: 65, easing }, finished => { if (finished) scheduleOnRN(finish); }),
      ));
      if (synchronous) onPress(event);
    }}>
    {typeof children === 'function' ? children({ pressed, hovered }) : children}
  </AnimatedPressable>;
});
