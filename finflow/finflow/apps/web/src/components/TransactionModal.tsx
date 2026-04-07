import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal, FormRow, FormGroup, Btn } from './ui';
import { api } from '../lib/api';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  onClose: () => void;
  transaction?: any;
}

export function TransactionModal({ open, onClose, transaction }: Props) {
  const qc = useQueryClient();
  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: api.getCategories });

  const today = format(new Date(), 'yyyy-MM-dd');
  const [form, setForm] = useState({
    titre: transaction?.titre || '',
    type: transaction?.type || 'DEPENSE',
    montant: transaction?.montant || '',
    datePrevue: transaction?.datePrevue?.slice(0, 10) || today,
    dateReelle: transaction?.dateReelle?.slice(0, 10) || '',
    statut: transaction?.statut || 'PREVU',
    categoryId: transaction?.categoryId || '',
    compteSourceId: transaction?.compteSourceId || '',
    compteDestId: transaction?.compteDestId || '',
    recurrente: transaction?.recurrente || false,
    commentaire: transaction?.commentaire || '',
  });

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }));

  const mutation = useMutation({
    mutationFn: (data: any) => transaction
      ? api.updateTransaction(transaction.id, data)
      : api.createTransaction(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
      onClose();
    },
  });

  const handleSubmit = () => {
    if (!form.titre || !form.montant || !form.datePrevue) return;
    mutation.mutate({
      ...form,
      montant: parseFloat(form.montant as string),
      dateReelle: form.dateReelle || undefined,
      categoryId: form.categoryId || undefined,
      compteSourceId: form.compteSourceId || undefined,
      compteDestId: form.compteDestId || undefined,
      commentaire: form.commentaire || undefined,
    });
  };

  const needsDest = ['TRANSFERT', 'PAIEMENT_CARTE', 'REMBOURSEMENT_PRET'].includes(form.type);

  return (
    <Modal open={open} onClose={onClose} title={transaction ? 'Modifier la transaction' : 'Nouvelle transaction'}>
      <FormRow>
        <FormGroup label="Titre">
          <input value={form.titre} onChange={e => set('titre', e.target.value)} placeholder="Ex: Épicerie Maxi" />
        </FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Type">
          <select value={form.type} onChange={e => set('type', e.target.value)}>
            <option value="DEPENSE">Dépense</option>
            <option value="REVENU">Revenu</option>
            <option value="TRANSFERT">Transfert</option>
            <option value="ACHAT_CARTE">Achat carte</option>
            <option value="PAIEMENT_CARTE">Paiement carte</option>
            <option value="REMBOURSEMENT_PRET">Remb. prêt</option>
            <option value="FRAIS">Frais</option>
            <option value="INTERET">Intérêts</option>
          </select>
        </FormGroup>
        <FormGroup label="Montant ($)">
          <input type="number" step="0.01" min="0" value={form.montant} onChange={e => set('montant', e.target.value)} placeholder="0.00" />
        </FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Date prévue">
          <input type="date" value={form.datePrevue} onChange={e => set('datePrevue', e.target.value)} />
        </FormGroup>
        <FormGroup label="Date réelle">
          <input type="date" value={form.dateReelle} onChange={e => set('dateReelle', e.target.value)} />
        </FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Compte source">
          <select value={form.compteSourceId} onChange={e => set('compteSourceId', e.target.value)}>
            <option value="">— Choisir —</option>
            {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.nom}</option>)}
          </select>
        </FormGroup>
        {needsDest && (
          <FormGroup label="Compte destination">
            <select value={form.compteDestId} onChange={e => set('compteDestId', e.target.value)}>
              <option value="">— Choisir —</option>
              {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.nom}</option>)}
            </select>
          </FormGroup>
        )}
      </FormRow>
      <FormRow>
        <FormGroup label="Catégorie">
          <select value={form.categoryId} onChange={e => set('categoryId', e.target.value)}>
            <option value="">— Aucune —</option>
            {categories.map((c: any) => <option key={c.id} value={c.id}>{c.icone} {c.nom}</option>)}
          </select>
        </FormGroup>
        <FormGroup label="Statut">
          <select value={form.statut} onChange={e => set('statut', e.target.value)}>
            <option value="PREVU">Prévu</option>
            <option value="PAYE">Payé</option>
            <option value="REPORTE">Reporté</option>
            <option value="ANNULE">Annulé</option>
            <option value="EN_RETARD">En retard</option>
          </select>
        </FormGroup>
      </FormRow>
      <FormRow>
        <FormGroup label="Commentaire">
          <textarea value={form.commentaire} onChange={e => set('commentaire', e.target.value)} placeholder="Notes optionnelles…" style={{ minHeight: 60 }} />
        </FormGroup>
      </FormRow>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
        <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={mutation.isPending}>
          {transaction ? 'Enregistrer' : 'Créer la transaction'}
        </Btn>
      </div>
      {mutation.isError && <div style={{ color: 'var(--red)', fontSize: 12, marginTop: 8, textAlign: 'center' }}>{(mutation.error as Error).message}</div>}
    </Modal>
  );
}
