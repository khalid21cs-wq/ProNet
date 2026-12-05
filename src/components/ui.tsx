import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check as CheckIcon, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useT } from '@/i18n';

type BtnVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'danger-fill' | 'ghost' | 'dark' | 'green';
export function Button({ variant = 'primary', size, block, loading, className = '', children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md'; block?: boolean; loading?: boolean }) {
  return (
    <button type="button" className={`btn ${variant} ${size ?? ''} ${block ? 'block' : ''} ${className}`} {...rest} disabled={rest.disabled || loading}>
      {loading ? <span className="spinner" aria-hidden /> : null}
      {children}
    </button>
  );
}

export function IconButton({ label, children, className = '', badge, dot, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string; badge?: number; dot?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} className={`icon-btn ${className}`} {...rest}>
      {children}
      {dot ? <span className="dot-badge" aria-hidden /> : null}
      {badge ? <span className="count-badge">{badge > 9 ? '9+' : badge}</span> : null}
    </button>
  );
}

export interface FieldProps {
  label?: string; value: string; onChange?: (v: string) => void; error?: string | null; hint?: string; ok?: string | null;
  prefix?: ReactNode; type?: string; toggleShow?: boolean; max?: number; locked?: boolean; lockedHint?: string;
  multiline?: boolean; rows?: number; placeholder?: string; inputMode?: 'text' | 'numeric' | 'tel' | 'email' | 'url';
  autoFocus?: boolean; suffix?: ReactNode; onBlur?: () => void; autoComplete?: string; dir?: 'ltr' | 'rtl' | 'auto';
  name?: string; onEnter?: () => void; maxLength?: number; hideLabel?: boolean;
}
export function TextField(p: FieldProps) {
  const { t } = useT();
  const id = useId();
  const [show, setShow] = useState(false);
  const over = p.max !== undefined && p.value.length > p.max;
  const cls = `input ${p.error || over ? 'error' : ''} ${p.ok ? 'ok' : ''} ${p.locked ? 'locked' : ''}`;
  const common = {
    id, value: p.value, placeholder: p.placeholder, readOnly: p.locked, autoFocus: p.autoFocus, onBlur: p.onBlur,
    'aria-invalid': !!p.error || over, 'aria-describedby': `${id}-h`, autoComplete: p.autoComplete, dir: p.dir, name: p.name,
    maxLength: p.maxLength,
    onChange: (e: { target: { value: string } }) => p.onChange?.(e.target.value),
  };
  return (
    <div className="field">
      {p.label ? <label htmlFor={id} className={p.hideLabel ? 'sr-only' : undefined}>{p.label}</label> : null}
      <div className={cls}>
        {p.prefix ? <span className="prefix">{p.prefix}</span> : null}
        {p.multiline
          ? <textarea {...common} rows={p.rows ?? 4} />
          : <input {...common} type={p.toggleShow ? (show ? 'text' : 'password') : p.type ?? 'text'} inputMode={p.inputMode}
              onKeyDown={(e) => { if (e.key === 'Enter') p.onEnter?.(); }} />}
        {p.toggleShow ? <button type="button" className="suffix-btn" onClick={() => setShow(!show)}>{show ? t('act.hide') : t('act.show')}</button> : null}
        {p.locked ? <Lock size={18} className="faint" aria-hidden /> : null}
        {p.ok && !p.locked ? <CheckIcon size={20} className="green" aria-hidden /> : null}
        {p.suffix}
      </div>
      <div id={`${id}-h`} className="between" style={{ alignItems: 'flex-start' }}>
        <div className="grow">
          {p.error ? <div className="hint error"><AlertCircle size={15} aria-hidden style={{ marginTop: 2, flex: 'none' }} />{p.error}</div>
            : p.ok ? <div className="hint ok"><CheckCircle2 size={15} aria-hidden />{p.ok}</div>
            : p.locked && p.lockedHint ? <div className="hint">{p.lockedHint}</div>
            : p.hint ? <div className="hint">{p.hint}</div> : null}
        </div>
        {p.max !== undefined ? <div className={`counter ${over ? 'over' : ''}`}>{t('units.chars', { n: p.value.length, max: p.max })}</div> : null}
      </div>
    </div>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <div role="checkbox" tabIndex={0} aria-checked={checked} className={`check ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onChange(!checked); } }}>
      <span className="box">{checked ? <CheckIcon size={16} strokeWidth={3} /> : null}</span>
      <span className="grow">{children}</span>
    </div>
  );
}

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange?: (v: boolean) => void; disabled?: boolean; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange?.(!checked)} />;
}

export function Chip({ on, onClick, children, sm, className = '', count }: { on?: boolean; onClick?: () => void; children: ReactNode; sm?: boolean; className?: string; count?: number }) {
  return (
    <button type="button" aria-pressed={on} className={`chip ${on ? 'on' : ''} ${sm ? 'sm' : ''} ${className}`} onClick={onClick}>
      {children}{count !== undefined ? <span className="n">{count}</span> : null}
    </button>
  );
}

export function Chips({ children, wrap, tight, label }: { children: ReactNode; wrap?: boolean; tight?: boolean; label?: string }) {
  return <div className={`chips ${wrap ? 'wrap' : ''} ${tight ? 'tight' : ''}`} role="toolbar" aria-label={label}>{children}</div>;
}

export function Seg<V extends string>({ options, value, onChange, className = '', label }:
  { options: { value: V; label: ReactNode }[]; value: V; onChange: (v: V) => void; className?: string; label?: string }) {
  return (
    <div className={`seg ${className}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function UTabs<V extends string>({ options, value, onChange }: { options: { value: V; label: ReactNode }[]; value: V; onChange: (v: V) => void }) {
  return (
    <div className="utabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function StepBars({ total, current, label }: { total: number; current: number; label: string }) {
  return (
    <div className="stack-sm">
      <div className="small muted bold">{label}</div>
      <div className="step-bars" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }} aria-hidden>
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < current ? 'on' : ''} />)}
      </div>
    </div>
  );
}

export function Progress({ value, tone }: { value: number; tone?: 'green' }) {
  return <div className={`progress ${tone ?? ''}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

export function CharRing({ count, max, size = 36 }: { count: number; max: number; size?: number }) {
  const r = size / 2 - 4; const c = 2 * Math.PI * r; const pct = Math.min(1, count / max);
  const color = count >= max ? 'var(--red)' : count > max * 0.9 ? 'var(--amber)' : 'var(--teal-bright)';
  return (
    <svg width={size} height={size} aria-hidden style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={4} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={4} strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round" />
    </svg>
  );
}

/** Six boxes, auto-advance, paste whole code, OS one-time-code autofill, auto-submit on 6th digit. */
export function OtpInput({ value, onChange, onComplete, error, success, label }: { value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; error?: boolean; success?: boolean; label: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { refs.current[Math.min(value.length, 5)]?.focus(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (v: string) => {
    const clean = v.replace(/\D/g, '').slice(0, 6);
    onChange(clean);
    if (clean.length === 6) onComplete?.(clean);
    refs.current[Math.min(clean.length, 5)]?.focus();
  };
  return (
    <div className={`otp ${error ? 'error' : ''} ${success ? 'success' : ''}`} role="group" aria-label={label}>
      {Array.from({ length: 6 }, (_, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`${label} ${i + 1}`} value={value[i] ?? ''}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, '');
            if (d.length > 1) { set(value.slice(0, i) + d); return; }
            const arr = value.split(''); arr[i] = d; set(arr.join('').slice(0, 6));
          }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !value[i] && i > 0) { set(value.slice(0, i - 1)); } }}
          onPaste={(e) => { e.preventDefault(); set(e.clipboardData.getData('text')); }} />
      ))}
    </div>
  );
}

export function Checklist({ items }: { items: { ok: boolean; label: string }[] }) {
  return (
    <ul className="checklist" style={{ listStyle: 'none', margin: 0 }} aria-live="polite">
      {items.map((it) => (
        <li key={it.label} className={`item ${it.ok ? 'ok' : ''}`}>
          <span className="tick" aria-hidden>{it.ok ? <CheckIcon size={14} strokeWidth={3} /> : null}</span>
          <span>{it.label}<span className="sr-only">{it.ok ? ' ✓' : ''}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function useCountdown(seconds: number, key: unknown) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    setLeft(seconds);
    const id = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [seconds, key]);
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
  return { left, label: `${mm}:${ss}` };
}

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setN(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return n;
}

export function Notice({ tone = 'grey', icon, children }: { tone?: 'blue' | 'amber' | 'teal' | 'red' | 'grey'; icon?: ReactNode; children: ReactNode }) {
  return <div className={`notice ${tone}`} role="note">{icon}<div className="grow">{children}</div></div>;
}

export function SectionTitle({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return <div className="between pad-x" style={{ paddingTop: 16, paddingBottom: 8 }}><h2 className="subtitle">{title}</h2>{action}</div>;
}

export function Placeholder({ label, ratio = 'r16x10', children, style }: { label?: string; ratio?: string; children?: ReactNode; style?: React.CSSProperties }) {
  return (
    <div className={`media ${ratio}`} style={style}>
      <div className="xbox" />
      {label ? <span className="ph" style={{ position: 'relative' }}>{label}</span> : null}
      {children}
    </div>
  );
}
