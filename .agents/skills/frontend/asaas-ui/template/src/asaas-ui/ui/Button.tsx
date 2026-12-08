import type { ButtonHTMLAttributes, Ref } from 'react';
import { cx } from '../lib/cx';
import { Icon, type IconName } from './Icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  icon?: IconName;
  /** Icon-only button; `label` becomes the accessible name. */
  label?: string;
  /** Shows a spinner in place of the icon and blocks the button while an action runs. */
  loading?: boolean;
  /** Text shown while `loading`, e.g. «جارٍ الحفظ…»; without it the label stays, so the button keeps its width. */
  loadingLabel?: string;
  /** React 19 passes it as a prop; it reaches the <button>. */
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'glass',
  size = 'md',
  icon,
  label,
  loading,
  loadingLabel,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  const iconOnly = !children && Boolean(label);
  return (
    <button
      type={type}
      className={cx('btn', `btn--${variant}`, size === 'sm' && 'btn--sm', iconOnly && 'btn--icon', className)}
      disabled={disabled || loading}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="btn__spinner" aria-hidden="true" /> : icon && <Icon name={icon} />}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}
