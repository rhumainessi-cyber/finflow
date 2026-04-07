import React from 'react';

// ─── Badge ────────────────────────────────────────────────────────────────────
type BadgeColor = 'green' | 'red' | 'amber' | 'blue' | 'purple' | 'teal' | 'gray';
export function Badge({ color = 'gray', children }: { color?: BadgeColor; children: React.ReactNode }) {
  const styles: Record<BadgeColor, React.CSSProperties> = {
    green:  { background: 'var(--green-bg)',  color: 'var(--green)' },
    red:    { background: 'var(--red-bg)',    color: 'var(--red)' },
    amber:  { background: 'var(--amber-bg)', color: 'var(--amber)' },
    blue:   { background: 'var(--accent-bg)', color: 'var(--accent)' },
    purple: { background: 'var(--purple-bg)', color: 'var(--purple)' },
    teal:   { background: 'var(--teal-bg)',   color: 'var(--teal)' },
    gray:   { background: 'var(--surface2)',  color: 'var(--muted)', border: '1px solid var(--border)' },
  };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '2px 8px',
      borderRadius: 20, fontSize: 11, fontWeight: 500, ...styles[color],
    }}>
      {children}
    </span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
type BtnVariant = 'primary' | 'outline' | 'ghost' | 'danger';
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
}
export function Btn({ variant = 'outline', size = 'md', loading, children, style, ...props }: BtnProps) {
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontFamily: 'var(--font)', fontWeight: 500, cursor: 'pointer',
    borderRadius: 'var(--radius-sm)', transition: 'all .15s',
    border: '1px solid transparent',
    padding: size === 'sm' ? '5px 10px' : '8px 14px',
    fontSize: size === 'sm' ? 12 : 13,
    opacity: loading ? 0.6 : 1,
  };
  const variants: Record<BtnVariant, React.CSSProperties> = {
    primary: { background: 'var(--text)', color: 'white', borderColor: 'var(--text)' },
    outline: { background: 'white', color: 'var(--text)', borderColor: 'var(--border2)' },
    ghost:   { background: 'none', color: 'var(--muted)', borderColor: 'transparent' },
    danger:  { background: 'var(--red-bg)', color: 'var(--red)', borderColor: '#fca5a5' },
  };
  return (
    <button style={{ ...base, ...variants[variant], ...style }} disabled={loading} {...props}>
      {loading ? '…' : children}
    </button>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return (
    <div className={className} style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '18px 20px', ...style,
    }}>
      {children}
    </div>
  );
}

// ─── MetricCard ───────────────────────────────────────────────────────────────
export function MetricCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: 'green' | 'red' | 'amber' }) {
  const colorMap = { green: 'var(--green)', red: 'var(--red)', amber: 'var(--amber)' };
  return (
    <div style={{
      background: 'var(--surface2)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius)', padding: '16px 18px',
    }}>
      <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.5px', fontFamily: 'var(--mono)', color: color ? colorMap[color] : 'var(--text)' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

// ─── PageHeader ───────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 2 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.4px' }}>{title}</h1>
        {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{actions}</div>}
      </div>
      {subtitle && <p style={{ color: 'var(--muted)', fontSize: 13 }}>{subtitle}</p>}
    </div>
  );
}

// ─── SectionHeader ────────────────────────────────────────────────────────────
export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
      <h2 style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-.2px' }}>{title}</h2>
      {action}
    </div>
  );
}

// ─── Loading ─────────────────────────────────────────────────────────────────
export function Loading({ text = 'Chargement…' }: { text?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, color: 'var(--muted)', gap: 10 }}>
      <span style={{ fontSize: 13 }}>{text}</span>
    </div>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }: { icon?: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
      {icon && <div style={{ fontSize: 32, marginBottom: 10 }}>{icon}</div>}
      <div style={{ fontWeight: 500, fontSize: 14, color: 'var(--text)', marginBottom: 4 }}>{title}</div>
      {description && <div style={{ fontSize: 12, marginBottom: 16 }}>{description}</div>}
      {action}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: 'var(--surface)', borderRadius: 14, padding: 26, width: 500, maxWidth: '100%', boxShadow: 'var(--shadow-md)', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', fontSize: 18, padding: 4, borderRadius: 4, lineHeight: 1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── FormRow ─────────────────────────────────────────────────────────────────
export function FormRow({ children }: { children: React.ReactNode }) {
  return <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>{children}</div>;
}
export function FormGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ flex: 1 }}>
      <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: '.05em', textTransform: 'uppercase', marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

// ─── Progress ─────────────────────────────────────────────────────────────────
export function Progress({ value, color = 'green' }: { value: number; color?: 'green' | 'amber' | 'red' }) {
  const colorMap = { green: 'var(--green)', amber: 'var(--amber)', red: 'var(--red)' };
  return (
    <div style={{ height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden', marginTop: 6 }}>
      <div style={{ height: '100%', width: `${Math.min(value, 100)}%`, background: colorMap[color], borderRadius: 3, transition: 'width .3s' }} />
    </div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
export function Tabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return (
    <div style={{ display: 'flex', gap: 2, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 3, width: 'fit-content', marginBottom: 20 }}>
      {tabs.map(t => (
        <button key={t} onClick={() => onChange(t)} style={{
          padding: '6px 14px', borderRadius: 5, fontSize: 12, fontWeight: 500, cursor: 'pointer',
          transition: 'all .15s', border: 'none', fontFamily: 'var(--font)',
          background: active === t ? 'var(--surface)' : 'none',
          color: active === t ? 'var(--text)' : 'var(--muted)',
          boxShadow: active === t ? 'var(--shadow)' : 'none',
        }}>{t}</button>
      ))}
    </div>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────
export function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div style={{ overflowX: 'auto', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
            {headers.map(h => (
              <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--muted)' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
