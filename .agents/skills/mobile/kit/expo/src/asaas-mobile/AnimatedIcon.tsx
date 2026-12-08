import { useEffect, useState } from 'react';
import { Animated, Easing, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from './Icon';
import { native, useReduceMotion } from './motion';

/**
 * How an icon moves. Each motion fits what the icon shows:
 * swing (a bell, a phone: a little ring), pop (a check, a star), bob (a pin, a bike: a small hop),
 * spin (a sun: one turn), beat (a wallet, a heart: two quick pulses), tilt (a pen: a nod).
 */
export type Motion = 'swing' | 'pop' | 'bob' | 'spin' | 'beat' | 'tilt';

const DEFAULT_MOTION: Partial<Record<IconName, Motion>> = {
  phone: 'swing',
  chat: 'swing',
  message: 'swing',
  bell: 'swing',
  clock: 'swing',
  alert: 'swing',
  tag: 'swing',
  sun: 'spin',
  refresh: 'spin',
  settings: 'spin',
  moon: 'tilt',
  edit: 'tilt',
  receipt: 'tilt',
  file: 'tilt',
  signature: 'tilt',
  pin: 'bob',
  mapPin: 'bob',
  bike: 'bob',
  upload: 'bob',
  download: 'bob',
  send: 'bob',
  home: 'bob',
  logout: 'bob',
  arrowDown: 'bob',
  arrowUp: 'bob',
  rocket: 'bob',
  check: 'pop',
  checkCircle: 'pop',
  star: 'pop',
  sparkle: 'pop',
  user: 'pop',
  plus: 'pop',
  wallet: 'beat',
  bag: 'beat',
  heart: 'beat',
  vault: 'beat',
};

/** One play of the motion, as a 0 → 1 timeline. */
function play(value: Animated.Value, motion: Motion) {
  value.setValue(0);
  const duration = motion === 'spin' ? 900 : motion === 'beat' ? 700 : 620;
  return Animated.timing(value, {
    toValue: 1,
    duration,
    easing: motion === 'spin' ? Easing.inOut(Easing.cubic) : Easing.linear,
    useNativeDriver: native,
  });
}

function transformFor(v: Animated.Value, motion: Motion): ViewStyle['transform'] {
  switch (motion) {
    case 'swing':
      return [{ rotate: v.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: ['0deg', '-16deg', '12deg', '-8deg', '4deg', '0deg'] }) }];
    case 'pop':
      return [{ scale: v.interpolate({ inputRange: [0, 0.35, 0.65, 1], outputRange: [1, 1.28, 0.94, 1] }) }];
    case 'bob':
      return [
        { translateY: v.interpolate({ inputRange: [0, 0.35, 0.6, 0.8, 1], outputRange: [0, -6, 0, -2, 0] }) },
        { scaleY: v.interpolate({ inputRange: [0, 0.58, 0.64, 0.72, 1], outputRange: [1, 1, 0.88, 1, 1] }) },
      ];
    case 'spin':
      return [
        { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
        { scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.12, 1] }) },
      ];
    case 'beat':
      return [{ scale: v.interpolate({ inputRange: [0, 0.18, 0.36, 0.54, 0.72, 1], outputRange: [1, 1.18, 1, 1.12, 1, 1] }) }];
    case 'tilt':
      return [{ rotate: v.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: ['0deg', '-18deg', '8deg', '0deg'] }) }];
  }
}

/**
 * A line icon that moves on its own: once when it appears (after `delay`), again whenever `trigger`
 * changes, and with `idle` every `every` ms, so a page never sits quite still. Give neighbours rising
 * delays and different periods so they don't move together. Still under reduced motion, and while
 * `active` is false (a tab that is not the current one).
 */
export function AnimatedIcon({
  name,
  size = 22,
  color,
  motion,
  delay = 0,
  trigger,
  idle = false,
  every = 4200,
  active = true,
}: {
  name: IconName;
  size?: number;
  color: string;
  motion?: Motion;
  delay?: number;
  trigger?: unknown;
  idle?: boolean;
  every?: number;
  active?: boolean;
}) {
  const reduce = useReduceMotion();
  const kind = motion ?? DEFAULT_MOTION[name] ?? 'pop';
  const [value] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduce || !active) return;
    const once = Animated.sequence([Animated.delay(delay), play(value, kind)]);
    const anim = idle ? Animated.sequence([once, Animated.loop(Animated.sequence([Animated.delay(every), play(value, kind)]))]) : once;
    anim.start();
    return () => anim.stop();
  }, [value, kind, delay, idle, every, reduce, trigger, active]);

  return (
    <Animated.View style={{ transform: transformFor(value, kind) }}>
      <Icon name={name} size={size} color={color} />
    </Animated.View>
  );
}

/** An animated icon in a soft rounded tile: the start of a settings row or a quick action. */
export function IconTile({
  name,
  color,
  background,
  size = 42,
  ...motionProps
}: {
  name: IconName;
  color: string;
  background: string;
  size?: number;
  delay?: number;
  idle?: boolean;
  every?: number;
  motion?: Motion;
  trigger?: unknown;
}) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.36, backgroundColor: background, alignItems: 'center', justifyContent: 'center' }}>
      <AnimatedIcon name={name} size={size * 0.5} color={color} {...motionProps} />
    </View>
  );
}
