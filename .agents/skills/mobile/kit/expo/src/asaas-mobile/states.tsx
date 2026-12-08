import { type ReactNode, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue } from 'react-native';
import { Button, Card } from './controls';
import { kitText } from './i18n';
import { Icon, type IconName } from './Icon';
import { AnimatedIcon } from './AnimatedIcon';
import { native, useReduceMotion } from './motion';
import { Muted, Paragraph, Title, Txt } from './Text';
import { radius, useTheme } from './theme';

/**
 * The four states every screen that loads data draws: loading (skeletons in the shape of what is coming),
 * error (what went wrong and a retry), empty (what is missing and the next step), and the data itself.
 *
 *   const { data, error, loading, reload } = useApi<Invoice[]>('/invoices');
 *   if (loading && !data) return <ListSkeleton />;
 *   if (error && !data) return <ErrorState error={error} onRetry={reload} />;
 *   if (!data?.length) return <EmptyState icon="receipt" title=… body=… action={…} />;
 */

/** A soft block that breathes while its content loads. Still under reduced motion. */
export function Skeleton({ width = '100%', height = 14, round = false }: { width?: DimensionValue; height?: number; round?: boolean }) {
  const t = useTheme();
  const reduce = useReduceMotion();
  const [pulse] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduce]);
  return <Animated.View style={{ width, height, borderRadius: round ? height / 2 : radius.sm / 2, backgroundColor: t.hairline, opacity: pulse }} />;
}

/** A few rows shaped like a list of cards, for the first load of a list screen. */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View accessible accessibilityLabel={kitText('loading')} accessibilityState={{ busy: true }} style={{ gap: 12 }}>
      {Array.from({ length: rows }, (_, i) => (
        <Card key={i}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Skeleton width={42} height={42} round />
            <View style={{ flex: 1, gap: 8 }}>
              <Skeleton width="60%" />
              <Skeleton width="35%" height={11} />
            </View>
          </View>
        </Card>
      ))}
    </View>
  );
}

const messageOf = (error: unknown) => (error instanceof Error && error.message ? error.message : kitText('unexpectedError'));

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTheme();
  return (
    <View accessibilityLiveRegion="polite" style={{ paddingVertical: 44, alignItems: 'center', gap: 12, paddingHorizontal: 24 }}>
      <Icon name="alert" size={30} color={t.unpaid} />
      <Title size={19} style={{ textAlign: 'center' }}>
        {kitText('loadError')}
      </Title>
      <Muted style={{ textAlign: 'center' }}>{messageOf(error)}</Muted>
      <Button label={kitText('retry')} icon="refresh" variant="soft" onPress={onRetry} />
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, body, action }: { icon?: IconName; title: string; body: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ paddingVertical: 40, alignItems: 'center', gap: 10, paddingHorizontal: 24 }}>
      <View style={{ width: 72, height: 72, borderRadius: 26, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: t.hairline }}>
        <AnimatedIcon name={icon} size={32} color={t.accent} delay={300} idle every={5200} />
      </View>
      <Title size={20} style={{ textAlign: 'center' }}>
        {title}
      </Title>
      <Paragraph style={{ textAlign: 'center' }}>{body}</Paragraph>
      {action}
    </View>
  );
}

/** A quiet line of information inside a page (hours, a rule, a warning before an action). */
export function Notice({ children, tone = 'info', icon }: { children: ReactNode; tone?: 'info' | 'warn' | 'ok'; icon?: IconName }) {
  const t = useTheme();
  const look = tone === 'warn' ? { bg: t.partialBg, fg: t.partial, icon: 'alert' as const } : tone === 'ok' ? { bg: t.paidBg, fg: t.paid, icon: 'checkCircle' as const } : { bg: t.card, fg: t.text2, icon: 'clock' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: look.bg, borderRadius: radius.md, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: t.hairline }}>
      <Icon name={icon ?? look.icon} size={18} color={look.fg} />
      <Txt size={13} color={tone === 'info' ? t.text2 : look.fg} style={{ flex: 1 }}>
        {children}
      </Txt>
    </View>
  );
}

/** The server's answer to a failed form, above its submit button. */
export function FormError({ error }: { error: unknown }) {
  const t = useTheme();
  if (!error) return null;
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ backgroundColor: t.unpaidBg, borderRadius: radius.md, padding: 12 }}>
      <Txt size={13} color={t.unpaid}>
        {messageOf(error)}
      </Txt>
    </View>
  );
}
