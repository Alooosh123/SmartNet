import { I18nManager, Platform } from 'react-native';
import Svg from 'react-native-svg';
import { paths } from './iconPaths';
import { isRTL } from './language';

/**
 * The web kit's line icons (rounded caps, 1.75 stroke, 24 grid), ported by `mobile/scripts/port-icons.mjs`.
 * Add or redraw an icon on the web kit and run the script; never edit `iconPaths.tsx` by hand.
 */
export type IconName = keyof typeof paths;
export const ICON_NAMES = Object.keys(paths) as IconName[];

/** Drawn for Arabic (chevronLeft = "next"), mirrored when the layout runs left to right. */
const DIRECTIONAL = new Set<IconName>(['chevronLeft', 'chevronRight']);

/** The direction the screen is actually laid out in (the web build follows the document). */
export const layoutIsRTL = () => (Platform.OS === 'web' ? isRTL() : I18nManager.isRTL);

/**
 * Decorative by default: the control around it carries the words. Give `label` only to an icon that
 * stands alone and means something (a status with no text next to it).
 */
export function Icon({
  name,
  size = 22,
  color,
  strokeWidth = 1.75,
  label,
}: {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
  label?: string;
}) {
  const mirror = DIRECTIONAL.has(name) && !layoutIsRTL();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={Boolean(label)}
      accessibilityLabel={label}
      accessibilityRole={label ? 'image' : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      style={mirror ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      {paths[name]}
    </Svg>
  );
}
