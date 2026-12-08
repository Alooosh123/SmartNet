import { type ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

/** Native-thread animations on phones; the web build animates in JavaScript. */
export const native = Platform.OS !== 'web';

/** True when the phone asks for less motion: then everything appears at once and nothing idles. */
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => live && setReduce(value))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** Fades and rises into place once, after `delay` ms. For page sections and list rows (cap the delay in long lists). */
export function Reveal({ children, delay = 0, distance = 16, style }: { children: ReactNode; delay?: number; distance?: number; style?: StyleProp<ViewStyle> }) {
  const [progress] = useState(() => new Animated.Value(0));
  const reduce = useReduceMotion();
  useEffect(() => {
    if (reduce) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.spring(progress, { toValue: 1, delay, damping: 18, stiffness: 140, mass: 0.9, useNativeDriver: native });
    anim.start();
    return () => anim.stop();
  }, [progress, delay, reduce]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 0.9, 1] }),
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** A Pressable that sinks a little under the finger and springs back. */
export function PressScale({
  children,
  style,
  scaleTo = 0.965,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; scaleTo?: number }) {
  const [scale] = useState(() => new Animated.Value(1));
  const reduce = useReduceMotion();
  const to = (value: number) =>
    reduce ? scale.setValue(1) : Animated.spring(scale, { toValue: value, damping: 15, stiffness: 320, mass: 0.6, useNativeDriver: native }).start();
  return (
    <Pressable
      {...rest}
      onPressIn={(event) => {
        to(scaleTo);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        to(1);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
