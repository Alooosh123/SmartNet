import {
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useId,
} from 'react';
import { CURRENCY } from '../lib/format';
import { type KitTextKey, kitLang, kitText } from '../lib/i18n';
import { Icon } from './Icon';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
}

export function Field({ label, hint, children }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {hint && <div className="field__hint">{hint}</div>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  if (props.type === 'date' || props.type === 'datetime-local' || props.type === 'time') return <DateInput {...props} />;
  return <input className="input" {...props} />;
}

type DateType = 'date' | 'datetime-local' | 'time';

const PICK: Record<DateType, [Intl.DateTimeFormatOptions, KitTextKey]> = {
  date: [{ day: 'numeric', month: 'long', year: 'numeric' }, 'pickDate'],
  'datetime-local': [{ day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }, 'pickDateTime'],
  time: [{ hour: 'numeric', minute: '2-digit' }, 'pickTime'],
};

/**
 * Chrome draws an empty date field in Arabic reversed («ةنس/رهش/موي») and its digits in Hindi numerals. The native
 * input stays on top, transparent, so its picker, keyboard and form behaviour are unchanged; the face underneath shows
 * the value formatted like the rest of the interface (Latin digits, the month by name).
 */
function DateInput({ className, style, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const type = props.type as DateType;
  const value = typeof props.value === 'string' ? props.value : '';
  const [options, emptyKey] = PICK[type];
  let label = '';
  if (value) {
    const date = new Date(type === 'time' ? `2000-01-01T${value}` : type === 'date' ? `${value}T00:00:00` : value);
    if (!Number.isNaN(date.getTime())) label = new Intl.DateTimeFormat(kitLang() === 'ar' ? 'ar-u-nu-latn' : 'en-GB', options).format(date);
  }
  return (
    <span className={['date-input', className].filter(Boolean).join(' ')} style={style}>
      <input
        className="input date-input__native"
        {...props}
        onClick={(event) => {
          props.onClick?.(event);
          try {
            event.currentTarget.showPicker?.();
          } catch {
            // Not allowed here (e.g. inside a cross-origin frame): the browser's own behaviour remains.
          }
        }}
      />
      <span className={label ? 'input date-input__face' : 'input date-input__face is-empty'} aria-hidden="true">
        <span className="date-input__text">{label || props.placeholder || kitText(emptyKey)}</span>
        <Icon name={type === 'time' ? 'clock' : 'calendar'} />
      </span>
    </span>
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="input" {...props} />;
}

export function Select({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className="input" {...props}>
      {children}
    </select>
  );
}

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: number | null;
  onChange: (value: number | null) => void;
}

/** Whole-rial amount with live thousands separators. */
export function MoneyInput({ value, onChange, ...props }: MoneyInputProps) {
  return (
    <div className="input-affix">
      <input
        className="input num"
        dir="ltr"
        inputMode="numeric"
        autoComplete="off"
        value={value === null ? '' : value.toLocaleString('en-US')}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d٠-٩]/g, '').replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
          onChange(digits ? Number(digits) : null);
        }}
        {...props}
      />
      <span className="input-affix__suffix">{CURRENCY}</span>
    </div>
  );
}

export function FormError({ error }: { error: unknown }) {
  const text = error instanceof Error ? error.message : error ? String(error) : '';
  return text ? <div className="form-error">{text}</div> : null;
}
