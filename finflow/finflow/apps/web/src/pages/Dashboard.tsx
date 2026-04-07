import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore } from '../lib/store';
import { formatMontant, formatDate } from '../lib/utils';
import { PageHeader, MetricCard, Card, SectionHeader, Badge, Btn, Loading, EmptyState } from '../components/ui';
import { TransactionModal } from '../components/TransactionModal';
import { useNavigate } from 'react-router-dom';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [txModal, setTxModal] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: api.dashboard,
    refetchInterval: 30000,
  });

  if (isLoading) return <Loading text="Chargement du tableau de bord…" />;

  const d = data || {};
  const projection: any[] = d.projection || [];
  const alertes = d.alertesActives || 0;

  // Prochaines échéances (transactions futures des 7 prochains jours)
  const dans7j = projection.slice(0, 7).flatMap((p: any) => p.transactions || []);

  const netMois = (d.revenusduMois || 0) - (d.depensesDuMois || 0);

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title={`Bonjour, ${user?.nom?.split(' ')[0]} 👋`}
        subtitle={`Vue d'ensemble de votre trésorerie — ${formatDate(new Date().toISOString(), "EEEE d MMMM yyyy")}`}
        actions={
          <>
            <Btn variant="outline" size="sm" onClick={() => navigate('/transactions')}>Voir transactions</Btn>
            <Btn variant="primary" size="sm" onClick={() => setTxModal(true)}>+ Transaction</Btn>
          </>
        }
      />

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 20 }}>
        <MetricCard label="Solde total" value={formatMontant(d.soldeTotal || 0)} sub="Comptes bancaires + épargne" />
        <MetricCard label="Revenus ce mois" value={formatMontant(d.revenusduMois || 0)} sub="Transactions payées" color="green" />
        <MetricCard label="Dépenses ce mois" value={formatMontant(d.depensesDuMois || 0)} sub="Transactions payées" color="red" />
        <MetricCard
          label="Solde projeté (30j)"
          value={formatMontant(d.soldeProjecte30j || 0)}
          sub={d.joursARisque > 0 ? `${d.joursARisque} jour(s) à risque` : 'Aucun jour à risque'}
          color={d.joursARisque > 0 ? 'red' : undefined}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        {/* Projection */}
        <Card>
          <SectionHeader
            title="Projection — 30 prochains jours"
            action={d.joursARisque > 0 ? <Badge color="red">{d.joursARisque} jour(s) à risque</Badge> : <Badge color="green">Trésorerie saine</Badge>}
          />
          {projection.length === 0 ? (
            <EmptyState icon="📊" title="Aucune donnée" description="Ajoutez des transactions prévues pour voir la projection." />
          ) : (
            <div>
              {projection.filter((_: any, i: number) => i % 3 === 0 || projection[i]?.isRisk).slice(0, 10).map((p: any) => {
                const pct = Math.min(Math.abs(p.solde) / Math.max(Math.abs(d.soldeTotal || 1), 1) * 100, 100);
                return (
                  <div key={p.date} style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px',
                    borderRadius: 6, marginBottom: 2,
                    background: p.isRisk ? 'var(--red-bg)' : 'transparent',
                  }}>
                    <span style={{ width: 80, fontSize: 11, color: p.isRisk ? 'var(--red)' : 'var(--muted)' }}>
                      {p.isRisk ? '⚠ ' : ''}{formatDate(p.date, 'd MMM')}
                    </span>
                    <div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${Math.max(pct, 2)}%`, background: p.isRisk ? 'var(--red)' : p.solde < d.soldeTotal * 0.3 ? 'var(--amber)' : 'var(--green)', borderRadius: 3 }} />
                    </div>
                    <span style={{ width: 90, textAlign: 'right', fontSize: 12, fontFamily: 'var(--mono)', fontWeight: 500, color: p.isRisk ? 'var(--red)' : 'var(--text)' }}>
                      {formatMontant(p.solde)}
                    </span>
                  </div>
                );
              })}
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 8 }}>
                <a onClick={() => navigate('/calendrier')} style={{ cursor: 'pointer', color: 'var(--accent)' }}>Voir la projection complète →</a>
              </div>
            </div>
          )}
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Alertes */}
          <Card>
            <SectionHeader
              title="Alertes actives"
              action={<Badge color={alertes > 0 ? 'red' : 'green'}>{alertes}</Badge>}
            />
            {alertes === 0 ? (
              <EmptyState icon="✅" title="Aucune alerte" description="Tout semble en ordre." />
            ) : (
              <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>
                {alertes} alerte(s) nécessite(nt) votre attention.
              </div>
            )}
            <Btn variant="outline" size="sm" onClick={() => navigate('/alertes')}>Voir toutes les alertes</Btn>
          </Card>

          {/* Flux du mois */}
          <Card>
            <SectionHeader title={`Bilan — mois en cours`} />
            <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
              <div style={{ flex: 1, background: 'var(--green-bg)', border: '1px solid #86efac', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 10, color: 'var(--green)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>Revenus</div>
                <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'var(--mono)', color: 'var(--green)' }}>{formatMontant(d.revenusduMois || 0)}</div>
              </div>
              <div style={{ flex: 1, background: 'var(--red-bg)', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 12px' }}>
                <div style={{ fontSize: 10, color: 'var(--red)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 4 }}>Dépenses</div>
                <div style={{ fontSize: 18, fontWeight: 600, fontFamily: 'var(--mono)', color: 'var(--red)' }}>{formatMontant(d.depensesDuMois || 0)}</div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Net ce mois</span>
              <span style={{ fontSize: 15, fontWeight: 600, fontFamily: 'var(--mono)', color: netMois >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {netMois >= 0 ? '+' : ''}{formatMontant(netMois)}
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Prochaines transactions */}
      {dans7j.length > 0 && (
        <Card>
          <SectionHeader title="Prochaines échéances (7 jours)" action={<Btn variant="ghost" size="sm" onClick={() => navigate('/transactions')}>Tout voir →</Btn>} />
          {dans7j.slice(0, 5).map((tx: any) => (
            <div key={tx.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: tx.type === 'REVENU' ? 'var(--green)' : 'var(--amber)', flexShrink: 0, marginTop: 1 }} />
              <span style={{ width: 70, fontSize: 11, color: 'var(--muted)' }}>{formatDate(tx.datePrevue, 'd MMM')}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, fontSize: 13 }}>{tx.titre}</div>
                {tx.category && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{tx.category.icone} {tx.category.nom}</div>}
              </div>
              <span style={{ fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 500, color: tx.type === 'REVENU' ? 'var(--green)' : 'var(--red)' }}>
                {tx.type === 'REVENU' ? '+' : '−'}{formatMontant(tx.montant)}
              </span>
            </div>
          ))}
        </Card>
      )}

      <TransactionModal open={txModal} onClose={() => setTxModal(false)} />
    </div>
  );
}
