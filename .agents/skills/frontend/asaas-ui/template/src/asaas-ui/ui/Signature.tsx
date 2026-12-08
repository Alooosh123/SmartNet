import { type CSSProperties, useId } from 'react';
import { cx } from '../lib/cx';
import { kitText } from '../lib/i18n';

/**
 * The signature moments of «أساس الفاخر» (needs styles/luxe.css): the golden thread, the seal and
 * the gold shimmer, plus the star divider. Styles in luxe.css; each one stays still under reduced motion.
 */

const f = (n: number) => n.toFixed(2);

/** The logo's eight-point star (long points on the axes, short on the diagonals, concave sides), as a path. */
export function starPathD(cx: number, cy: number, long: number, short: number, pull = 0.42): string {
  const point = (i: number) => {
    const angle = -Math.PI / 2 + ((i % 8) * Math.PI) / 4;
    const radius = i % 2 === 0 ? long : short;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as const;
  };
  const [x0, y0] = point(0);
  let d = `M${f(x0)},${f(y0)}`;
  for (let i = 0; i < 8; i++) {
    const [x1, y1] = point(i);
    const [x2, y2] = point(i + 1);
    d += ` Q${f(cx + ((x1 + x2) / 2 - cx) * pull)},${f(cy + ((y1 + y2) / 2 - cy) * pull)} ${f(x2)},${f(y2)}`;
  }
  return `${d} Z`;
}

/** The seal's scalloped rim: `lobes` soft lobes around (50, 50) on a 100 box. */
function rosetteD(lobes = 16, inner = 45.5, outer = 52.5): string {
  const at = (r: number, a: number) => `${f(50 + r * Math.cos(a))},${f(50 + r * Math.sin(a))}`;
  const step = (2 * Math.PI) / lobes;
  let d = `M${at(inner, -Math.PI / 2)}`;
  for (let i = 0; i < lobes; i++) {
    const a = -Math.PI / 2 + i * step;
    d += ` Q${at(outer, a + step / 2)} ${at(inner, a + step)}`;
  }
  return `${d} Z`;
}

const ROSETTE = rosetteD();
const SEAL_STAR = starPathD(50, 50, 23, 10.5);
const SMALL_STAR = starPathD(12, 12, 11, 5);

interface SealProps {
  /** Width and height in px; without it the CSS `--seal-size` decides (72 px by default). */
  size?: number;
  /** Plays the stamp once when it appears (remount it, e.g. with a new `key`, to play it again). */
  stamp?: boolean;
  /** Accessible name; the seal is an image. */
  label?: string;
  className?: string;
}

/** الختم: the gold seal with the logo's eight-point star, for a successful publish. */
export function Seal({ size, stamp = false, label = kitText('seal'), className }: SealProps) {
  const id = useId();
  return (
    <span className={cx('seal', stamp && 'seal--stamp', className)} role="img" aria-label={label}
      style={size ? ({ '--seal-size': `${size}px` } as CSSProperties) : undefined}>
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="seal__s1" />
            <stop offset="1" className="seal__s2" />
          </linearGradient>
        </defs>
        <path d={ROSETTE} fill={`url(#${id}-gold)`} />
        <circle cx="50" cy="50" r="38" className="seal__ring" />
        <circle cx="50" cy="50" r="34" className="seal__ring seal__ring--fine" />
        <path d={SEAL_STAR} className="seal__star" />
      </svg>
    </span>
  );
}

interface GoldThreadProps {
  /** The line's path (SVG `d`), drawn inside the caller's <svg>. */
  d: string;
  /** Data is travelling: the line turns gold and a glint runs along it (still under reduced motion). */
  live?: boolean;
  className?: string;
}

/** الخيط الذهبي: a connector line that carries a running glint while a run is live. Render inside an <svg>. */
export function GoldThread({ d, live = false, className }: GoldThreadProps) {
  return (
    <g className={className}>
      <path d={d} className={cx('gold-thread', live && 'gold-thread--live')} />
      {live && <path d={d} pathLength={100} className="gold-thread__halo" />}
      {live && <path d={d} pathLength={100} className="gold-thread__glint" />}
    </g>
  );
}

interface GoldShimmerProps {
  /** Number of placeholder lines (default 3). */
  lines?: number;
  /** Height of each line in px (default 14). */
  height?: number;
  /** What is loading, read by screen readers. */
  label?: string;
}

const WIDTHS = ['100%', '86%', '64%', '78%', '52%'];

/** لمعة الذهب for loading: quiet placeholder lines with a slow gold light passing over them. */
export function GoldShimmer({ lines = 3, height = 14, label = kitText('loading') }: GoldShimmerProps) {
  return (
    <div className="gold-shimmer-stack" role="status" aria-label={label}>
      {Array.from({ length: lines }, (_, i) => (
        <span key={i} className="gold-shimmer"
          style={{ inlineSize: WIDTHS[i % WIDTHS.length], '--shimmer-h': `${height}px` } as CSSProperties} />
      ))}
    </div>
  );
}

/** A divider: two hairlines and the logo's star between them, with an optional word. */
export function StarDivider({ label }: { label?: string }) {
  return (
    <div className="star-rule" role="separator" aria-label={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={SMALL_STAR} /></svg>
      {label && <span className="star-rule__label">{label}</span>}
      {label && <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={SMALL_STAR} /></svg>}
    </div>
  );
}
