import { type ReactNode, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { latinDigits } from './format';
import { type KitWord, kitText } from './i18n';
import { Icon, type IconName } from './Icon';
import { useRevealField } from './keyboard';
import { PressScale } from './motion';
import { Txt } from './Text';
import { fonts, radius, TAP, useTheme } from './theme';

/* ───────── Layout ───────── */

/** A soft opaque card: the phone's version of the web kit's glass. */
export function Card({ children, style, strong }: { children: ReactNode; style?: ViewStyle | ViewStyle[]; strong?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={[
        { backgroundColor: strong ? t.cardStrong : t.card, borderRadius: radius.lg, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: t.hairline, gap: 10 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Children side by side, starting from the reading start (the right in Arabic). */
export function Row({ children, gap = 10, style }: { children: ReactNode; gap?: number; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

/* ───────── Buttons ───────── */

export type ButtonVariant = 'primary' | 'ink' | 'soft' | 'ghost' | 'danger';

/**
 * One primary button per screen, for its main action. While `busy` it shows a spinner and cannot be
 * pressed again, so a slow network never sends the same form twice.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  busy,
  small,
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  const look: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: t.accentFill, fg: t.onAccent },
    ink: { bg: t.ink, fg: t.onInk },
    soft: { bg: t.cardStrong, fg: t.text, border: t.hairline },
    ghost: { bg: 'transparent', fg: t.text, border: t.hairline },
    danger: { bg: t.unpaid, fg: '#ffffff' },
  };
  const { bg, fg, border } = look[variant];
  const off = Boolean(disabled || busy);
  const height = small ? 40 : 52;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: Boolean(busy) }}
      disabled={off}
      onPress={onPress}
      // A small button still answers a 48-point finger.
      hitSlop={small ? (TAP - height) / 2 : undefined}
      scaleTo={0.97}
      style={[{ minHeight: height, borderRadius: radius.pill, backgroundColor: bg, borderWidth: border ? 1 : 0, borderColor: border, opacity: off ? 0.55 : 1 }, style]}
    >
      <View style={{ minHeight: height, paddingHorizontal: small ? 14 : 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {busy ? <ActivityIndicator color={fg} size="small" /> : icon ? <Icon name={icon} size={small ? 17 : 19} color={fg} /> : null}
        <Txt weight="bold" size={small ? 13.5 : 16} color={fg} style={{ flexShrink: 1, textAlign: 'center' }}>
          {label}
        </Txt>
      </View>
    </PressScale>
  );
}

/** An icon-only button. `label` is what a screen reader says, so it is required. */
export function IconButton({ name, onPress, label, tone }: { name: IconName; onPress: () => void; label: string; tone?: 'plain' | 'soft' }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TAP,
        height: TAP,
        borderRadius: TAP / 2,
        backgroundColor: tone === 'plain' ? 'transparent' : t.cardStrong,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={name} size={20} color={t.text} />
    </Pressable>
  );
}

/* ───────── Choices ───────── */

/** Two to four options side by side (a period, a view). The first option sits at the reading start. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: t.hairline, borderRadius: radius.pill, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.cardStrong : 'transparent' }}
          >
            <Txt weight={on ? 'bold' : 'medium'} size={13.5} color={on ? t.text : t.text2}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ───────── Fields ───────── */

const NUMERIC = new Set(['number-pad', 'decimal-pad', 'numeric', 'phone-pad']);

/**
 * A labelled input. The label stays visible above the field (never a placeholder instead of a label),
 * the error replaces the hint and is announced, number keyboards turn Arabic-Indic digits into Latin
 * ones as they are typed, and a password field gets its show/hide button.
 */
export function Field({
  label,
  hint,
  error,
  onChangeText,
  secureTextEntry,
  ...input
}: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const t = useTheme();
  const reveal = useRevealField();
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(Boolean(secureTextEntry));
  const numeric = NUMERIC.has(input.keyboardType ?? '');

  useEffect(() => {
    if (error) AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  return (
    <View style={{ gap: 6 }}>
      <Txt weight="medium" size={13} color={t.text2}>
        {label}
      </Txt>
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={t.text3}
          {...input}
          secureTextEntry={hidden}
          onChangeText={onChangeText && ((text) => onChangeText(numeric ? latinDigits(text) : text))}
          onFocus={(e) => {
            setFocus(true);
            reveal();
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            input.onBlur?.(e);
          }}
          style={[
            {
              minHeight: input.multiline ? 96 : 52,
              borderRadius: radius.md,
              paddingHorizontal: 14,
              paddingEnd: secureTextEntry ? TAP + 4 : 14,
              paddingVertical: 12,
              backgroundColor: t.cardStrong,
              borderWidth: 1.5,
              borderColor: error ? t.unpaid : focus ? t.accentFill : t.hairline,
              color: t.text,
              fontFamily: fonts.regular,
              fontSize: 16,
              textAlignVertical: input.multiline ? 'top' : 'center',
            } as TextStyle,
            input.style,
          ]}
        />
        {secureTextEntry ? (
          <View style={{ position: 'absolute', end: 2, top: 2 }}>
            <IconButton tone="plain" name={hidden ? 'eye' : 'eyeOff'} label={kitText(hidden ? 'showPassword' : 'hidePassword')} onPress={() => setHidden((h) => !h)} />
          </View>
        ) : null}
      </View>
      {error ? (
        <Txt size={12.5} color={t.unpaid}>
          {error}
        </Txt>
      ) : hint ? (
        <Txt size={12} color={t.text3}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

/* ───────── Status ───────── */

export type Status = 'paid' | 'partial' | 'unpaid';

/** A state is never shown by colour alone: its reserved colour, an icon and a word, always together. */
export function StatusPill({ status, label }: { status: Status; label?: string }) {
  const t = useTheme();
  const looks: Record<Status, { fg: string; bg: string; icon: IconName; word: KitWord }> = {
    paid: { fg: t.paid, bg: t.paidBg, icon: 'checkCircle', word: 'statusPaid' },
    partial: { fg: t.partial, bg: t.partialBg, icon: 'clock', word: 'statusPartial' },
    unpaid: { fg: t.unpaid, bg: t.unpaidBg, icon: 'alert', word: 'statusUnpaid' },
  };
  const look = looks[status];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, backgroundColor: look.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Icon name={look.icon} size={14} color={look.fg} />
      <Txt weight="bold" size={12.5} color={look.fg}>
        {label ?? kitText(look.word)}
      </Txt>
    </View>
  );
}
