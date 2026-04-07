import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { api } from '../lib/api';
import { formatMontant, formatDate } from '../lib/utils';
import { PageHeader, Card, Tabs, Loading, EmptyState, Badge } from '../components/ui';

export default function CalendrierPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState('Calendrier');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });
  const principalAccount = accounts.find((a: any) => a.type === 'BANCAIRE');

  const { data: projectionData, isLoading } = useQuery({
    queryKey: ['projection', principalAccount?.id],
    queryFn: () => principalAccount ? api.getProjection(principalAccount.id, 90) : null,
    enabled: !!principalAccount,
  });

  const projection: any[] = projectionData?.projection || [];
  const projByDate = Object.fromEntries(projection.map((p: any) => [p.date, p]));

  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const firstDow = getDay(days[0]); // Sunday = 0

  const JOURS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  const selectedProj = selectedDay ? projByDate[selectedDay] : null;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title="Calendrier de trésorerie"
        subtitle={`Projection jour par jour${principalAccount ? ` — ${principalAccount.nom}` : ''}`}
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontFamily: 'var(--font)', fontSize: 13 }}>←</button>
            <span style={{ fontSize: 13, fontWeight: 500, minWidth: 120, textAlign: 'center' }}>{format(currentMonth, 'MMMM yyyy', { locale: fr })}</span>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} style={{ background: 'var(--surface)', border: '1px solid var(--border2)', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontFamily: 'var(--font)', fontSize: 13 }}>→</button>
          </div>
        }
      />

      {!principalAccount && <EmptyState icon="🏦" title="Aucun compte bancaire" description="Ajoutez un compte bancaire pour voir la projection." />}

      {principalAccount && <>
        <Tabs tabs={['Calendrier', 'Chronologique']} active={view} onChange={setView} />

        {isLoading ? <Loading /> : view === 'Calendrier' ? (
          <div style={{ display: 'grid', gridTemplateColumns: selectedDay ? '1fr 280px' : '1fr', gap: 16 }}>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16 }}>
              {/* Day names */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
                {JOURS.map(j => <div key={j} style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'var(--muted)', letterSpacing: '.05em', textTransform: 'uppercase', padding: 4 }}>{j}</div>)}
              </div>
              {/* Cells */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
                {Array(firstDow).fill(null).map((_, i) => <div key={`e${i}`} />)}
                {days.map(day => {
                  const dateStr = format(day, 'yyyy-MM-dd');
                  const p = projByDate[dateStr];
                  const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
                  const isSelected = selectedDay === dateStr;
                  return (
                    <div
                      key={dateStr}
                      onClick={() => setSelectedDay(isSelected ? null : dateStr)}
                      style={{
                        minHeight: 62, background: p?.isRisk ? 'var(--red-bg)' : p && p.solde > 0 ? 'var(--green-bg)' : 'var(--surface)',
                        border: isSelected ? '2px solid var(--accent)' : isToday ? '2px solid var(--accent)' : p?.isRisk ? '1px solid #fca5a5' : '1px solid var(--border)',
                        borderRadius: 6, padding: '5px 6px', cursor: 'pointer', transition: 'all .15s',
                        opacity: !p ? 0.5 : 1,
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 600, color: isToday ? 'var(--accent)' : 'var(--muted)', marginBottom: 2 }}>{format(day, 'd')}</div>
                      {p && <div style={{ fontSize: 10, fontFamily: 'var(--mono)', fontWeight: 500, color: p.isRisk ? 'var(--red)' : 'var(--green)' }}>
                        {p.isRisk ? '−' : ''}{Math.abs(p.solde).toLocaleString('fr-CA', { maximumFractionDigits: 0 })} $
                      </div>}
                      {p?.transactions?.length > 0 && <div style={{ fontSize: 9, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1 }}>{p.transactions[0].titre}</div>}
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div style={{ display: 'flex', gap: 14, marginTop: 12, flexWrap: 'wrap' }}>
                {[
                  { bg: 'var(--green-bg)', border: '#86efac', label: 'Solde positif' },
                  { bg: 'var(--red-bg)', border: '#fca5a5', label: 'Solde négatif projeté' },
                  { bg: 'var(--surface)', border: 'var(--accent)', label: "Aujourd'hui / sélectionné" },
                ].map(l => (
                  <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--muted)' }}>
                    <div style={{ width: 12, height: 12, background: l.bg, border: `1px solid ${l.border}`, borderRadius: 3 }} />
                    {l.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Day detail panel */}
            {selectedDay && selectedProj && (
              <Card>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>{formatDate(selectedDay, 'EEEE d MMMM')}</div>
                <div style={{ fontSize: 20, fontWeight: 600, fontFamily: 'var(--mono)', color: selectedProj.isRisk ? 'var(--red)' : 'var(--green)', marginBottom: 12 }}>
                  {formatMontant(selectedProj.solde)}
                </div>
                {selectedProj.isRisk && <div style={{ background: 'var(--red-bg)', border: '1px solid #fca5a5', borderRadius: 6, padding: '6px 10px', fontSize: 12, color: 'var(--red)', marginBottom: 12 }}>⚠ Solde négatif projeté</div>}
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>Transactions</div>
                {selectedProj.transactions.length === 0
                  ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>Aucun mouvement prévu</div>
                  : selectedProj.transactions.map((tx: any) => (
                    <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 0', borderBottom: '1px solid var(--border)' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{tx.titre}</div>
                        {tx.category && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{tx.category.icone} {tx.category.nom}</div>}
                      </div>
                      <span style={{ fontSize: 13, fontFamily: 'var(--mono)', color: tx.type === 'REVENU' ? 'var(--green)' : 'var(--red)' }}>
                        {tx.type === 'REVENU' ? '+' : '−'}{formatMontant(tx.montant)}
                      </span>
                    </div>
                  ))
                }
              </Card>
            )}
          </div>
        ) : (
          /* Chronologique */
          <Card>
            <div style={{ maxHeight: 600, overflowY: 'auto' }}>
              {projection.filter(p => p.transactions?.length > 0 || p.isRisk).slice(0, 60).map((p: any) => (
                <div key={p.date} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', background: p.isRisk ? 'var(--red-bg)' : 'transparent', paddingLeft: p.isRisk ? 8 : 0, marginLeft: p.isRisk ? -8 : 0 }}>
                  <div style={{ width: 80, fontSize: 12, color: p.isRisk ? 'var(--red)' : 'var(--muted)', flexShrink: 0, paddingTop: 2 }}>
                    {p.isRisk ? '⚠ ' : ''}{formatDate(p.date, 'd MMM')}
                  </div>
                  <div style={{ flex: 1 }}>
                    {p.transactions.map((tx: any) => (
                      <div key={tx.id} style={{ marginBottom: 3 }}>
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{tx.titre}</span>
                        <span style={{ fontSize: 12, color: tx.type === 'REVENU' ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--mono)', marginLeft: 8 }}>
                          {tx.type === 'REVENU' ? '+' : '−'}{formatMontant(tx.montant)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div style={{ width: 100, textAlign: 'right', fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 500, flexShrink: 0, color: p.isRisk ? 'var(--red)' : p.solde < 500 ? 'var(--amber)' : 'var(--green)' }}>
                    {formatMontant(p.solde)}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </>}
    </div>
  );
}
