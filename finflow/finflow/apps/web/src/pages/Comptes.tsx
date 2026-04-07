import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatMontant, ACCOUNT_TYPE_LABELS, accountTypeIcon } from '../lib/utils';
import { PageHeader, MetricCard, Card, SectionHeader, Badge, Btn, Modal, FormRow, FormGroup, Loading, EmptyState } from '../components/ui';

function AccountModal({ open, onClose, account }: { open: boolean; onClose: () => void; account?: any }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    nom: account?.nom || '', type: account?.type || 'BANCAIRE',
    institution: account?.institution || '', devise: account?.devise || 'CAD',
    soldeInitial: account?.soldeInitial || '', actif: account?.actif ?? true,
    limiteCredit: account?.limiteCredit || '', tauxInteret: account?.tauxInteret ? (account.tauxInteret * 100).toFixed(2) : '',
    dateReleve: account?.dateReleve || '', dateEcheance: account?.dateEcheance || '',
    paiementMinimum: account?.paiementMinimum || '', notes: account?.notes || '',
  });
  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));
  const mut = useMutation({
    mutationFn: (data: any) => account ? api.updateAccount(account.id, data) : api.createAccount(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['accounts'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); onClose(); },
  });
  const isCredit = ['CARTE_CREDIT', 'PRET', 'DETTE_PERSONNELLE'].includes(form.type);

  const handleSubmit = () => {
    if (!form.nom || form.soldeInitial === '') return;
    mut.mutate({
      nom: form.nom, type: form.type, institution: form.institution || undefined,
      devise: form.devise, soldeInitial: parseFloat(form.soldeInitial as string), actif: form.actif,
      limiteCredit: form.limiteCredit ? parseFloat(form.limiteCredit as string) : undefined,
      tauxInteret: form.tauxInteret ? parseFloat(form.tauxInteret as string) / 100 : undefined,
      dateReleve: form.dateReleve ? parseInt(form.dateReleve as string) : undefined,
      dateEcheance: form.dateEcheance ? parseInt(form.dateEcheance as string) : undefined,
      paiementMinimum: form.paiementMinimum ? parseFloat(form.paiementMinimum as string) : undefined,
      notes: form.notes || undefined,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={account ? 'Modifier le compte' : 'Nouveau compte'}>
      <FormRow>
        <FormGroup label="Nom du compte"><input value={form.nom} onChange={e => set('nom', e.target.value)} placeholder="Ex: Compte chèques BMO" /></FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Type">
          <select value={form.type} onChange={e => set('type', e.target.value)}>
            {Object.entries(ACCOUNT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </FormGroup>
        <FormGroup label="Institution"><input value={form.institution} onChange={e => set('institution', e.target.value)} placeholder="Desjardins, BMO…" /></FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Solde initial ($)"><input type="number" step="0.01" value={form.soldeInitial} onChange={e => set('soldeInitial', e.target.value)} placeholder="0.00" /></FormGroup>
        <FormGroup label="Devise"><select value={form.devise} onChange={e => set('devise', e.target.value)}><option>CAD</option><option>USD</option><option>EUR</option></select></FormGroup>
      </FormRow>
      {isCredit && <>
        <FormRow>
          <FormGroup label="Limite de crédit ($)"><input type="number" step="0.01" value={form.limiteCredit} onChange={e => set('limiteCredit', e.target.value)} placeholder="5000" /></FormGroup>
          <FormGroup label="Taux d'intérêt (%)"><input type="number" step="0.01" value={form.tauxInteret} onChange={e => set('tauxInteret', e.target.value)} placeholder="19.99" /></FormGroup>
        </FormRow>
        <FormRow>
          <FormGroup label="Jour de relevé (1-31)"><input type="number" min="1" max="31" value={form.dateReleve} onChange={e => set('dateReleve', e.target.value)} /></FormGroup>
          <FormGroup label="Jour d'échéance (1-31)"><input type="number" min="1" max="31" value={form.dateEcheance} onChange={e => set('dateEcheance', e.target.value)} /></FormGroup>
        </FormRow>
        <FormRow>
          <FormGroup label="Paiement minimum ($)"><input type="number" step="0.01" value={form.paiementMinimum} onChange={e => set('paiementMinimum', e.target.value)} /></FormGroup>
        </FormRow>
      </>}
      <FormRow><FormGroup label="Notes"><textarea value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Notes optionnelles…" style={{ minHeight: 60 }} /></FormGroup></FormRow>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={mut.isPending}>{account ? 'Enregistrer' : 'Créer le compte'}</Btn>
      </div>
    </Modal>
  );
}

export default function ComptesPage() {
  const { data: accounts = [], isLoading } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  if (isLoading) return <Loading />;

  const bancaires = accounts.filter((a: any) => ['BANCAIRE', 'EPARGNE'].includes(a.type));
  const cartes = accounts.filter((a: any) => a.type === 'CARTE_CREDIT');
  const dettes = accounts.filter((a: any) => ['PRET', 'DETTE_PERSONNELLE'].includes(a.type));

  const totalActifs = bancaires.reduce((s: number, a: any) => s + (a.soldeActuel || 0), 0);
  const totalDettes = [...cartes, ...dettes].reduce((s: number, a: any) => s + (a.soldeActuel || 0), 0);

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title="Comptes"
        subtitle="Gérez vos comptes bancaires, cartes de crédit et prêts"
        actions={<Btn variant="primary" size="sm" onClick={() => { setEditing(null); setModal(true); }}>+ Nouveau compte</Btn>}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 24 }}>
        <MetricCard label="Actifs liquides" value={formatMontant(totalActifs)} sub={`${bancaires.length} compte(s)`} color="green" />
        <MetricCard label="Dettes en cours" value={formatMontant(totalDettes)} sub={`${cartes.length + dettes.length} compte(s)`} color="red" />
        <MetricCard label="Valeur nette" value={formatMontant(totalActifs - totalDettes)} sub="Actifs − passifs" color={(totalActifs - totalDettes) >= 0 ? 'green' : 'red'} />
      </div>

      {bancaires.length > 0 && <>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Comptes bancaires &amp; épargne</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {bancaires.map((a: any) => <AccountCard key={a.id} account={a} onEdit={() => { setEditing(a); setModal(true); }} />)}
        </div>
      </>}

      {cartes.length > 0 && <>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Cartes de crédit</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {cartes.map((a: any) => <AccountCard key={a.id} account={a} onEdit={() => { setEditing(a); setModal(true); }} />)}
        </div>
      </>}

      {dettes.length > 0 && <>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Prêts &amp; dettes</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {dettes.map((a: any) => <AccountCard key={a.id} account={a} onEdit={() => { setEditing(a); setModal(true); }} />)}
        </div>
      </>}

      {accounts.length === 0 && <EmptyState icon="🏦" title="Aucun compte" description="Ajoutez votre premier compte pour commencer." action={<Btn variant="primary" onClick={() => setModal(true)}>+ Nouveau compte</Btn>} />}

      <AccountModal open={modal} onClose={() => { setModal(false); setEditing(null); }} account={editing} />
    </div>
  );
}

function AccountCard({ account: a, onEdit }: { account: any; onEdit: () => void }) {
  const isCredit = ['CARTE_CREDIT', 'PRET', 'DETTE_PERSONNELLE'].includes(a.type);
  const solde = a.soldeActuel ?? 0;
  const pct = a.limiteCredit ? Math.round(solde / a.limiteCredit * 100) : 0;

  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '16px 18px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
      <div style={{ width: 40, height: 40, borderRadius: 9, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
        {accountTypeIcon(a.type)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 }}>
          <span style={{ fontWeight: 500, fontSize: 14 }}>{a.nom}</span>
          <Badge color={a.actif ? 'green' : 'gray'}>{a.actif ? 'Actif' : 'Inactif'}</Badge>
        </div>
        {a.institution && <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>{a.institution} · {a.devise}{a.tauxInteret ? ` · ${(a.tauxInteret * 100).toFixed(2)}%` : ''}</div>}
        <div style={{ fontSize: 20, fontWeight: 600, fontFamily: 'var(--mono)', color: isCredit && solde > 0 ? 'var(--red)' : 'var(--text)' }}>
          {formatMontant(solde, a.devise)}
        </div>
        {isCredit && a.limiteCredit && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--muted)' }}>Disponible: {formatMontant(a.limiteCredit - solde)}</span>
              <span style={{ fontSize: 11, color: pct > 80 ? 'var(--red)' : 'var(--muted)' }}>{pct}%</span>
            </div>
            <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden', marginTop: 4 }}>
              <div style={{ height: '100%', width: `${Math.min(pct, 100)}%`, background: pct > 80 ? 'var(--red)' : pct > 60 ? 'var(--amber)' : 'var(--green)', borderRadius: 2 }} />
            </div>
          </>
        )}
      </div>
      <Btn variant="ghost" size="sm" onClick={onEdit} style={{ flexShrink: 0 }}>···</Btn>
    </div>
  );
}
