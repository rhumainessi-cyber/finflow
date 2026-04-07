import React from 'react';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../lib/store';

const navItems = [
  { to: '/', label: 'Tableau de bord', icon: '▦', exact: true },
  { to: '/comptes', label: 'Comptes', icon: '🏦' },
  { to: '/transactions', label: 'Transactions', icon: '↕' },
  { to: '/calendrier', label: 'Calendrier', icon: '📅' },
  { to: '/budgets', label: 'Budgets', icon: '⏱' },
  { to: '/cartes', label: 'Cartes de crédit', icon: '💳' },
  { to: '/simulation', label: 'Simulation', icon: '📊' },
  { to: '/rapports', label: 'Rapports', icon: '📄' },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const { data: alerts } = useQuery({ queryKey: ['alerts'], queryFn: api.getAlerts, refetchInterval: 60000 });
  const unreadCount = alerts?.filter((a: any) => !a.lue).length ?? 0;

  return (
    <aside style={{
      width: 220, minWidth: 220, background: 'var(--surface)',
      borderRight: '1px solid var(--border)', display: 'flex',
      flexDirection: 'column', height: '100vh', position: 'sticky', top: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 18px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 28, height: 28, background: 'var(--text)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ color: 'white', fontSize: 14 }}>◆</span>
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-.3px' }}>FinFlow</div>
          <div style={{ fontSize: 10, color: 'var(--faint)' }}>Trésorerie personnelle</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '10px 8px', flex: 1, overflowY: 'auto' }}>
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.08em', color: 'var(--faint)', textTransform: 'uppercase', padding: '12px 10px 6px' }}>Principal</div>
        {navItems.slice(0, 3).map(item => <NavItem key={item.to} {...item} />)}
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.08em', color: 'var(--faint)', textTransform: 'uppercase', padding: '12px 10px 6px' }}>Planification</div>
        {navItems.slice(3, 6).map(item => <NavItem key={item.to} {...item} />)}
        <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.08em', color: 'var(--faint)', textTransform: 'uppercase', padding: '12px 10px 6px' }}>Outils</div>
        {navItems.slice(6).map(item => <NavItem key={item.to} {...item} />)}
      </nav>

      {/* Bottom */}
      <div style={{ padding: '12px 8px', borderTop: '1px solid var(--border)' }}>
        <NavLink to="/alertes" style={({ isActive }) => navStyle(isActive)}>
          <span>🔔</span>
          <span>Alertes</span>
          {unreadCount > 0 && (
            <span style={{ background: 'var(--red)', color: 'white', fontSize: 10, fontWeight: 600, padding: '1px 5px', borderRadius: 10, marginLeft: 'auto' }}>
              {unreadCount}
            </span>
          )}
        </NavLink>
        <NavLink to="/parametres" style={({ isActive }) => navStyle(isActive)}>
          <span>⚙</span>
          <span>Paramètres</span>
        </NavLink>
        <button
          onClick={logout}
          style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px', borderRadius: 'var(--radius-sm)', cursor: 'pointer', color: 'var(--muted)', fontSize: 13.5, border: 'none', background: 'none', width: '100%', fontFamily: 'var(--font)' }}
        >
          <span>↩</span>
          <span>Déconnexion</span>
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--faint)' }}>{user?.nom?.split(' ')[0]}</span>
        </button>
      </div>
    </aside>
  );
}

function navStyle(isActive: boolean): React.CSSProperties {
  return {
    display: 'flex', alignItems: 'center', gap: 9, padding: '8px 10px',
    borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontSize: 13.5,
    color: isActive ? 'var(--accent)' : 'var(--muted)',
    background: isActive ? 'var(--accent-bg)' : 'none',
    fontWeight: isActive ? 500 : 400,
    textDecoration: 'none',
    transition: 'all .15s',
  };
}

function NavItem({ to, label, icon }: { to: string; label: string; icon: string }) {
  return (
    <NavLink to={to} end={to === '/'} style={({ isActive }) => navStyle(isActive)}>
      <span style={{ fontSize: 14 }}>{icon}</span>
      <span>{label}</span>
    </NavLink>
  );
}
