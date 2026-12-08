import { Text, type TextProps } from 'react-native';
import { fonts, useScheme, useTheme } from './theme';

/**
 * Text in the three Thmanyah cuts. Screens never set `fontFamily` or `fontWeight` themselves: custom
 * fonts on Android ignore `fontWeight`, so each weight is its own font file and is picked here.
 *
 * Android measures a text once and can keep that width after only its colour changes, which clipped
 * words after a theme switch. Keying the text by the scheme lays it out afresh.
 */
export type Weight = 'regular' | 'medium' | 'bold';

/** Thmanyah Sans: the interface, labels, buttons and every number. */
export function Txt({ weight = 'regular', size = 15, color, style, ...rest }: TextProps & { weight?: Weight; size?: number; color?: string }) {
  const t = useTheme();
  const { scheme } = useScheme();
  return (
    <Text
      key={scheme}
      {...rest}
      style={[{ fontFamily: fonts[weight], fontSize: size, color: color ?? t.text, lineHeight: Math.round(size * 1.55) }, style]}
    />
  );
}

/** Thmanyah Serif Display: page and section titles only. Read out as a heading. */
export function Title({ size = 22, color, style, ...rest }: TextProps & { size?: number; color?: string }) {
  const t = useTheme();
  const { scheme } = useScheme();
  return (
    <Text
      key={scheme}
      accessibilityRole="header"
      {...rest}
      style={[{ fontFamily: fonts.display, fontSize: size, color: color ?? t.text, lineHeight: Math.round(size * 1.45) }, style]}
    />
  );
}

/** Thmanyah Serif Text: long paragraphs, empty-state explanations, onboarding. */
export function Paragraph({ size = 15, color, style, ...rest }: TextProps & { size?: number; color?: string }) {
  const t = useTheme();
  const { scheme } = useScheme();
  return (
    <Text
      key={scheme}
      {...rest}
      style={[{ fontFamily: fonts.text, fontSize: size, color: color ?? t.text2, lineHeight: Math.round(size * 1.75) }, style]}
    />
  );
}

/** Secondary interface text: hints, captions, timestamps. */
export function Muted({ size = 13, ...rest }: TextProps & { size?: number; weight?: Weight }) {
  const t = useTheme();
  return <Txt size={size} color={t.text2} {...rest} />;
}
