import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { api } from '../lib/api';
import { formatMontant, formatDate, TYPE_LABELS, STATUT_LABELS, statutColor, periodeActuelle } from '../lib/utils';
import { PageHeader, Badge, Btn, Table, Loading, EmptyState } from '../components/ui';
import { TransactionModal } from '../components/TransactionModal';

export default function TransactionsPage() {
  const qc = useQueryClient();
  const [mois, setMois] = useState(periodeActuelle());
  const [filterType, setFilterType] = useState('');
  const [filterStatut, setFilterStatut] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const params: Record<string, string> = { mois };
  if (filterType) params.type = filterType;
  if (filterStatut) params.statut = filterStatut;

  const { data: txs = [], isLoading } = useQuery({
    queryKey: ['transactions', mois, filterType, filterStatut],
    queryFn: () => api.getTransactions(params),
  });

  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });

  const payer = useMutation({
    mutationFn: (id: string) => api.updateTransaction(id, { statut: 'PAYE', dateReelle: format(new Date(), 'yyyy-MM-dd') }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); },
  });

  const accountMap = Object.fromEntries(accounts.map((a: any) => [a.id, a.nom]));

  if (isLoading) return <Loading />;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title="Transactions"
        subtitle="Toutes vos opérations financières, prévues et réelles"
        actions={<Btn variant="primary" size="sm" onClick={() => { setEditing(null); setModal(true); }}>+ Ajouter</Btn>}
      />

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input type="month" value={mois} onChange={e => setMois(e.target.value)} style={{ width: 'auto', fontSize: 12, padding: '6px 10px' }} />
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ width: 'auto', fontSize: 12, padding: '6px 10px' }}>
          <option value="">Tous les types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={filterStatut} onChange={e => setFilterStatut(e.target.value)} style={{ width: 'auto', fontSize: 12, padding: '6px 10px' }}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 'auto' }}>{txs.length} transaction(s)</span>
      </div>

      {txs.length === 0 ? (
        <EmptyState icon="📋" title="Aucune transaction" description="Aucune transaction pour cette période." action={<Btn variant="primary" onClick={() => setModal(true)}>+ Ajouter une transaction</Btn>} />
      ) : (
        <Table headers={['Date prévue', 'Titre', 'Catégorie', 'Compte', 'Montant', 'Statut', 'Date réelle', '']}>
          {txs.map((tx: any) => (
            <tr key={tx.id} style={{ background: tx.statut === 'EN_RETARD' ? 'var(--red-bg)' : undefined, borderBottom: '1px solid var(--border)' }}>
              <td style={{ padding: '11px 14px', fontFamily: 'var(--mono)', fontSize: 12 }}>{formatDate(tx.datePrevue, 'd MMM')}</td>
              <td style={{ padding: '11px 14px' }}>
                <div style={{ fontWeight: 500 }}>{tx.titre}</div>
                {tx.description && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{tx.description}</div>}
                <div style={{ fontSize: 10, color: 'var(--faint)', marginTop: 1 }}>{TYPE_LABELS[tx.type]}</div>
              </td>
              <td style={{ padding: '11px 14px' }}>
                {tx.category ? <Badge color="blue">{tx.category.icone} {tx.category.nom}</Badge> : <span style={{ color: 'var(--faint)', fontSize: 12 }}>—</span>}
              </td>
              <td style={{ padding: '11px 14px', fontSize: 12, color: 'var(--muted)' }}>
                {tx.compteSourceId ? accountMap[tx.compteSourceId] || '—' : '—'}
                {tx.compteDestId && <span> → {accountMap[tx.compteDestId]}</span>}
              </td>
              <td style={{ padding: '11px 14px', fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 500, color: tx.type === 'REVENU' ? 'var(--green)' : 'var(--red)' }}>
                {tx.type === 'REVENU' ? '+' : '−'}{formatMontant(tx.montant)}
              </td>
              <td style={{ padding: '11px 14px' }}>
                <Badge color={statutColor(tx.statut) as any}>{STATUT_LABELS[tx.statut]}</Badge>
              </td>
              <td style={{ padding: '11px 14px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--muted)' }}>
                {tx.dateReelle ? formatDate(tx.dateReelle, 'd MMM') : '—'}
              </td>
              <td style={{ padding: '11px 14px' }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {tx.statut === 'PREVU' && (
                    <Btn variant="outline" size="sm" onClick={() => payer.mutate(tx.id)}>✓ Payé</Btn>
                  )}
                  <Btn variant="ghost" size="sm" onClick={() => { setEditing(tx); setModal(true); }}>···</Btn>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <TransactionModal open={modal} onClose={() => { setModal(false); setEditing(null); }} transaction={editing} />
    </div>
  );
}
