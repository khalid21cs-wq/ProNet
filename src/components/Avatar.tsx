import type { ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import { useT } from '@/i18n';
import { useStore } from '@/store/store';
import { badgeLevel, fullName, isGraduateBadge } from '@/lib/selectors';
import type { Company, User } from '@/types';
import { useSheets } from './Overlays';

/** ProNet flower: 8 petals + centre dot. `animate` = splash bloom (petals clockwise, then centre pops). */
export function FlowerMark({ size = 64, fg = '#fff', bg = 'var(--navy)', animate = false }: { size?: number; fg?: string; bg?: string; animate?: boolean }) {
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i * 45 - 90) * (Math.PI / 180);
    return { cx: 50 + 27 * Math.cos(a), cy: 50 + 27 * Math.sin(a), d: i * 0.1 };
  });
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={animate ? 'splash-anim' : undefined}>
      {petals.map((p, i) => (
        <circle key={i} className="p" cx={p.cx} cy={p.cy} r={17} fill={fg} style={animate ? { animationDelay: `${p.d}s`, transformOrigin: `${p.cx}px ${p.cy}px` } : undefined} />
      ))}
      <circle cx={50} cy={50} r={27} fill={fg} className="p" style={animate ? { animationDelay: '0.75s', transformOrigin: '50px 50px' } : undefined} />
      <circle cx={50} cy={50} r={14} fill={bg} />
      <circle cx={50} cy={50} r={6} fill={fg} className="c" style={animate ? { transformOrigin: '50px 50px' } : undefined} />
    </svg>
  );
}

export function VerifyBadge({ level, size = 18, onClick }: { level: 1 | 2 | 3; size?: number; onClick?: () => void }) {
  const { t } = useT();
  const label = t(`badge.l${level}`);
  const inner = <Check size={size * 0.6} strokeWidth={3.5} aria-hidden />;
  const style = { width: size, height: size };
  return onClick
    // A span with role="button" so it can sit inside other tappable rows without nesting <button>s.
    ? <span role="button" tabIndex={0} className={`vbadge tap l${level}`} style={style} aria-label={label} title={label}
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); onClick(); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); onClick(); } }}>{inner}</span>
    : <span className={`vbadge l${level}`} style={style} role="img" aria-label={label} title={label}>{inner}</span>;
}

function Silhouette({ hue }: { hue: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden style={{ background: `hsl(${hue} 8% 84%)` }}>
      <circle cx="50" cy="38" r="17" fill={`hsl(${hue} 6% 66%)`} />
      <path d="M16 96c4-22 18-32 34-32s30 10 34 32" fill={`hsl(${hue} 6% 66%)`} />
    </svg>
  );
}

export interface BloomRing { count: number; newCount: number; streak?: boolean; live?: boolean; viewOnce?: boolean; allSeen?: boolean }

/** Every Bloom (story) is a petal around the avatar. Shape + count, not colour only. */
export function Petals({ ring, size }: { ring: BloomRing; size: number }) {
  const n = Math.min(8, Math.max(0, ring.count));
  const seen = n - Math.min(n, ring.newCount);
  const p = size * 0.22;
  return (
    <span className="petals breathe" aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 45 - 90) * (Math.PI / 180);
        const rr = size / 2 + 1;
        const color = ring.streak ? '#d4a017' : i < seen ? '#c4c8cf' : 'var(--teal-bright)';
        return <i key={i} className="petal" style={{ width: p, height: p, background: color, transform: `translate(calc(-50% + ${rr * Math.cos(a)}px), calc(-50% + ${rr * Math.sin(a)}px))` }} />;
      })}
    </span>
  );
}

export function Avatar({ user, size = 48, badge = true, ring, add, onBadge, hue }: {
  user?: User | null; size?: number; badge?: boolean; ring?: BloomRing; add?: boolean; onBadge?: () => void; hue?: number;
}) {
  const { t } = useT();
  const s = useStore((st) => st);
  const sheets = useSheets();
  const level = badgeLevel(s, user ?? undefined);
  const label = user ? t('a11y.avatar', { name: fullName(user) }) : '';
  const ringLabel = ring && ring.newCount > 0 && user ? t('a11y.petals', { name: user.firstName, n: ring.newCount }) : undefined;
  const bsize = size >= 80 ? 26 : size >= 48 ? 18 : 15;
  return (
    <span className="avatar" style={{ width: size, height: size }} role="img" aria-label={ringLabel ?? label}>
      {ring?.live ? <span className="live-ring" /> : ring && ring.allSeen ? <span className="seen-ring" /> : null}
      {ring && !ring.live && ring.count > 0 ? <Petals ring={ring} size={size} /> : null}
      <span className="face"><Silhouette hue={user?.hue ?? hue ?? 200} /></span>
      {ring?.live ? <span className="live-pill">LIVE</span> : null}
      {ring?.viewOnce ? <span className="vo-badge">1</span> : null}
      {add ? <span className="add-badge"><Plus size={14} strokeWidth={3} /></span> : null}
      {badge && user && !add ? (
        <span className="vbadge-wrap" style={{ position: 'absolute', bottom: -2, insetInlineEnd: -2 }}>
          <VerifyBadge level={level} size={bsize} onClick={onBadge ?? (size >= 40 ? () => sheets.open({ type: 'badges', userId: user.id }) : undefined)} />
        </span>
      ) : null}
    </span>
  );
}

export function CompanyLogo({ company, size = 48, badge = true, ring }: { company?: Pick<Company, 'name' | 'initials' | 'hue' | 'status'>; size?: number; badge?: boolean; ring?: BloomRing }) {
  if (!company) return null;
  const verified = company.status === 'approved';
  return (
    <span className="logo-sq" style={{ width: size, height: size, fontSize: size * 0.36, borderRadius: size * 0.22, background: `hsl(${company.hue} 10% 86%)` }} role="img" aria-label={company.name}>
      {ring && ring.count > 0 ? <Petals ring={ring} size={size} /> : null}
      {company.initials}
      {badge && verified ? <span className="vbadge-wrap" style={{ position: 'absolute', bottom: -4, insetInlineEnd: -4 }}><VerifyBadge level={3} size={size >= 80 ? 26 : 18} /></span> : null}
    </span>
  );
}

/** Name with the verification badge — shown everywhere a name appears. */
export function Name({ user, bold = true, children }: { user?: User; bold?: boolean; children?: ReactNode }) {
  const { t } = useT();
  const s = useStore((st) => st);
  if (!user) return null;
  const level = badgeLevel(s, user);
  const grad = isGraduateBadge(user);
  return (
    <span className="badge-inline" style={{ fontWeight: bold ? 600 : 400 }}>
      <span dir="auto">{fullName(user)}</span>
      <span className="sr-only">, {grad ? t('badge.graduate', { u: user.university ?? '' }) : t(`badge.l${level}`)}</span>
      {children}
    </span>
  );
}
