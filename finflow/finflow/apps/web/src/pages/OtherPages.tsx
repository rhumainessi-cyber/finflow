import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatMontant, formatDate, periodeActuelle, formatPeriode } from '../lib/utils';
import { useAuthStore } from '../lib/store';
import { PageHeader, MetricCard, Card, SectionHeader, Badge, Btn, Loading, EmptyState, Progress, Modal, FormRow, FormGroup } from '../components/ui';

// ─── BUDGETS ──────────────────────────────────────────────────────────────────
export function BudgetsPage() {
  const [periode, setPeriode] = useState(periodeActuelle());
  const { data: budgets = [], isLoading } = useQuery({ queryKey: ['budgets', periode], queryFn: () => api.getBudgets(periode) });
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: api.getCategories });

  const budget = budgets[0];
  const lignes = budget?.lignes || [];
  const totalPrevu = lignes.reduce((s: number, l: any) => s + l.montantPrevu, 0);
  const totalReel = lignes.reduce((s: number, l: any) => s + (l.montantReel || 0), 0);
  const pctGlobal = totalPrevu > 0 ? Math.round(totalReel / totalPrevu * 100) : 0;

  if (isLoading) return <Loading />;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title="Budgets"
        subtitle="Comparaison prévu vs réel par catégorie"
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <input type="month" value={periode} onChange={e => setPeriode(e.target.value)} style={{ width: 'auto', fontSize: 12, padding: '5px 10px' }} />
          </div>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 24 }}>
        <MetricCard label="Budget total prévu" value={formatMontant(totalPrevu)} />
        <MetricCard label="Dépensé à ce jour" value={formatMontant(totalReel)} sub={`${pctGlobal}% du budget`} color={pctGlobal > 100 ? 'red' : pctGlobal > 80 ? 'amber' : undefined} />
        <MetricCard label="Restant" value={formatMontant(Math.max(totalPrevu - totalReel, 0))} sub="Budget disponible" color="green" />
      </div>

      {lignes.length === 0 ? <EmptyState icon="📊" title="Aucun budget" description="Aucune ligne budgétaire pour cette période." /> : (
        <Card>
          <SectionHeader title={`Détail — ${formatPeriode(periode)}`} />
          <div>
            {lignes.map((l: any) => {
              const pct = l.montantPrevu > 0 ? Math.round((l.montantReel || 0) / l.montantPrevu * 100) : 0;
              const color = pct >= 100 ? 'red' : pct >= 80 ? 'amber' : 'green';
              return (
                <div key={l.id} style={{ display: 'grid', gridTemplateColumns: '200px 1fr 100px 100px 80px', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 16 }}>{l.category?.icone}</span>
                    <span style={{ fontWeight: 500, fontSize: 13 }}>{l.category?.nom}</span>
                  </div>
                  <div>
                    <Progress value={pct} color={color} />
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 12, color: 'var(--muted)', fontFamily: 'var(--mono)' }}>{formatMontant(l.montantPrevu)}</div>
                  <div style={{ textAlign: 'right', fontSize: 12, fontFamily: 'var(--mono)' }}>{formatMontant(l.montantReel || 0)}</div>
                  <div style={{ textAlign: 'right' }}>
                    <Badge color={color}>{pct}%</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// ─── CARTES ───────────────────────────────────────────────────────────────────
export function CartesPage() {
  const qc = useQueryClient();
  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });
  const { data: txs = [] } = useQuery({ queryKey: ['transactions'], queryFn: () => api.getTransactions({ mois: periodeActuelle() }) });
  const [payModal, setPayModal] = useState<any>(null);

  const cartes = accounts.filter((a: any) => a.type === 'CARTE_CREDIT');

  const txByCarte = (carteId: string) =>
    txs.filter((t: any) => t.compteSourceId === carteId && ['ACHAT_CARTE', 'FRAIS', 'INTERET'].includes(t.type));

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader
        title="Cartes de crédit"
        subtitle="Suivi détaillé de vos cartes, soldes et échéances"
        actions={<Btn variant="primary" size="sm" onClick={() => setPayModal({})}>Enregistrer un paiement</Btn>}
      />

      {cartes.length === 0 ? <EmptyState icon="💳" title="Aucune carte" description="Ajoutez une carte de crédit depuis la section Comptes." /> : (
        <>
          {/* Cartes visuelles */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16, marginBottom: 28 }}>
            {cartes.map((c: any) => {
              const solde = c.soldeActuel || 0;
              const pct = c.limiteCredit ? Math.round(solde / c.limiteCredit * 100) : 0;
              const interet = c.tauxInteret && solde > 0 ? Math.round(solde * c.tauxInteret / 12 * 100) / 100 : 0;
              return (
                <div key={c.id}>
                  <div style={{ background: 'linear-gradient(135deg,#1e293b 0%,#334155 100%)', borderRadius: 14, padding: 20, color: 'white', height: 150, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', marginBottom: 14 }}>
                    <div style={{ position: 'absolute', top: -30, right: -30, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,.05)' }} />
                    <div>
                      <div style={{ fontSize: 12, opacity: .65 }}>{c.nom}</div>
                      <div style={{ fontFamily: 'var(--mono)', fontSize: 13, letterSpacing: '.1em', opacity: .7, marginTop: 3 }}>•••• •••• •••• ••••</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                        <div style={{ fontSize: 22, fontWeight: 600, fontFamily: 'var(--mono)' }}>{formatMontant(solde)}</div>
                        <div style={{ fontSize: 11, opacity: .55, marginTop: 2 }}>sur {formatMontant(c.limiteCredit || 0)} · {pct}% utilisé</div>
                      </div>
                      {c.dateEcheance && <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, opacity: .6 }}>Échéance</div>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>Le {c.dateEcheance}</div>
                      </div>}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                    <MetricCard label="Disponible" value={formatMontant((c.limiteCredit || 0) - solde)} />
                    <MetricCard label="Intérêts estimés" value={formatMontant(interet)} sub="Si paiement min." color={interet > 0 ? 'amber' : undefined} />
                  </div>
                  <Card>
                    <SectionHeader title="Achats récents" />
                    {txByCarte(c.id).slice(0, 4).map((tx: any) => (
                      <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                        <div>
                          <div style={{ fontWeight: 500 }}>{tx.titre}</div>
                          <div style={{ fontSize: 11, color: 'var(--muted)' }}>{formatDate(tx.datePrevue, 'd MMM')}</div>
                        </div>
                        <span style={{ fontFamily: 'var(--mono)', color: 'var(--red)' }}>−{formatMontant(tx.montant)}</span>
                      </div>
                    ))}
                    {txByCarte(c.id).length === 0 && <div style={{ fontSize: 12, color: 'var(--muted)' }}>Aucun achat ce mois</div>}
                  </Card>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Payment modal */}
      <PaiementCarteModal open={!!payModal} onClose={() => setPayModal(null)} cartes={cartes} />
    </div>
  );
}

function PaiementCarteModal({ open, onClose, cartes }: any) {
  const qc = useQueryClient();
  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });
  const [carteId, setCarteId] = useState('');
  const [compteId, setCompteId] = useState('');
  const [montant, setMontant] = useState('');
  const mut = useMutation({
    mutationFn: (d: any) => api.createTransaction(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['transactions'] }); qc.invalidateQueries({ queryKey: ['accounts'] }); onClose(); },
  });
  const selectedCarte = cartes.find((c: any) => c.id === carteId);

  return (
    <Modal open={open} onClose={onClose} title="Paiement de carte de crédit">
      <FormRow><FormGroup label="Carte à payer">
        <select value={carteId} onChange={e => { setCarteId(e.target.value); const c = cartes.find((x: any) => x.id === e.target.value); if (c) setMontant(c.paiementMinimum?.toString() || ''); }}>
          <option value="">— Choisir —</option>
          {cartes.map((c: any) => <option key={c.id} value={c.id}>{c.nom} (solde: {formatMontant(c.soldeActuel || 0)})</option>)}
        </select>
      </FormGroup></FormRow>
      <FormRow>
        <FormGroup label="Montant ($)"><input type="number" step="0.01" value={montant} onChange={e => setMontant(e.target.value)} /></FormGroup>
        <FormGroup label="Compte source">
          <select value={compteId} onChange={e => setCompteId(e.target.value)}>
            <option value="">— Choisir —</option>
            {accounts.filter((a: any) => ['BANCAIRE', 'EPARGNE'].includes(a.type)).map((a: any) => <option key={a.id} value={a.id}>{a.nom}</option>)}
          </select>
        </FormGroup>
      </FormRow>
      {selectedCarte && montant && (
        <div style={{ background: 'var(--amber-bg)', border: '1px solid #fcd34d', borderRadius: 6, padding: '8px 12px', fontSize: 12, color: 'var(--amber)', marginBottom: 14 }}>
          Paiement minimum: {formatMontant(selectedCarte.paiementMinimum || 0)} · Solde complet: {formatMontant(selectedCarte.soldeActuel || 0)}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
        <Btn variant="primary" onClick={() => {
          if (!carteId || !montant || !compteId) return;
          mut.mutate({ titre: `Paiement ${selectedCarte?.nom}`, type: 'PAIEMENT_CARTE', montant: parseFloat(montant), datePrevue: new Date().toISOString().slice(0, 10), statut: 'PREVU', compteSourceId: compteId, compteDestId: carteId });
        }} loading={mut.isPending}>Enregistrer</Btn>
      </div>
    </Modal>
  );
}

// ─── ALERTES ──────────────────────────────────────────────────────────────────
export function AlertesPage() {
  const qc = useQueryClient();
  const { data: alerts = [], isLoading } = useQuery({ queryKey: ['alerts'], queryFn: api.getAlerts });

  const markRead = useMutation({
    mutationFn: (id: string) => api.markAlertRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
  const markAll = useMutation({
    mutationFn: api.markAllAlertsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });

  const urgentes = alerts.filter((a: any) => !a.lue && ['SOLDE_NEGATIF_PROJETE', 'CARTE_ECHEANCE_PROCHE'].includes(a.type));
  const importantes = alerts.filter((a: any) => !a.lue && ['BUDGET_DEPASSE', 'PAIEMENT_EN_RETARD', 'COMPTE_SOUS_SEUIL'].includes(a.type));
  const lues = alerts.filter((a: any) => a.lue);

  const alertColor = (type: string) => {
    if (['SOLDE_NEGATIF_PROJETE', 'CARTE_ECHEANCE_PROCHE'].includes(type)) return 'red';
    if (['BUDGET_DEPASSE', 'PAIEMENT_EN_RETARD'].includes(type)) return 'amber';
    return 'blue';
  };

  const AlertItem = ({ a }: { a: any }) => (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', marginBottom: 8, opacity: a.lue ? 0.6 : 1, background: a.lue ? 'var(--surface2)' : 'var(--surface)' }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 5, flexShrink: 0, background: alertColor(a.type) === 'red' ? 'var(--red)' : alertColor(a.type) === 'amber' ? 'var(--amber)' : 'var(--accent)' }} />
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 2 }}>{a.message}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{formatDate(a.createdAt, 'd MMM yyyy')}</div>
      </div>
      {!a.lue && <Btn variant="ghost" size="sm" onClick={() => markRead.mutate(a.id)}>Marquer lu</Btn>}
    </div>
  );

  if (isLoading) return <Loading />;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 900 }}>
      <PageHeader title="Alertes" subtitle="Notifications financières actives"
        actions={<Btn variant="outline" size="sm" onClick={() => markAll.mutate()} loading={markAll.isPending}>Tout marquer comme lu</Btn>}
      />
      {urgentes.length > 0 && <><h2 style={{ marginBottom: 10, color: 'var(--red)', fontSize: 15 }}>Urgentes</h2>{urgentes.map((a: any) => <AlertItem key={a.id} a={a} />)}<div style={{ marginBottom: 20 }} /></>}
      {importantes.length > 0 && <><h2 style={{ marginBottom: 10, color: 'var(--amber)', fontSize: 15 }}>Importantes</h2>{importantes.map((a: any) => <AlertItem key={a.id} a={a} />)}<div style={{ marginBottom: 20 }} /></>}
      {lues.length > 0 && <><h2 style={{ marginBottom: 10, fontSize: 15 }}>Lues</h2>{lues.map((a: any) => <AlertItem key={a.id} a={a} />)}</>}
      {alerts.length === 0 && <EmptyState icon="✅" title="Aucune alerte" description="Tout semble en ordre. Vos finances sont sous contrôle." />}
    </div>
  );
}

// ─── SIMULATION ───────────────────────────────────────────────────────────────
export function SimulationPage() {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const scenarios = [
    { type: 'REPORTER_TRANSACTION', label: 'Reporter une facture de 2 jours', desc: 'Reporter le loyer pour éviter un déficit', icon: '📅', params: { jours: 2, montant: 2400 } },
    { type: 'AVANCER_REVENU', label: 'Avancer un revenu', desc: "Recevoir la pige 10 jours plus tôt", icon: '💼', params: { montant: 1000 } },
    { type: 'TRANSFERT_EPARGNE', label: 'Transfert depuis l\'épargne', desc: '500 $ pour couvrir un déficit', icon: '🏦', params: { montant: 500 } },
  ];

  const run = async (s: any) => {
    setLoading(true);
    try {
      const res = await api.runSimulation(s.type, s.params);
      setResult({ ...res, label: s.label });
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1000 }}>
      <PageHeader title="Simulation" subtitle="Testez des scénarios et voyez l'impact sur votre trésorerie" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div>
          <h2 style={{ marginBottom: 14, fontSize: 15 }}>Choisir un scénario</h2>
          {scenarios.map(s => (
            <div key={s.type} onClick={() => run(s)} style={{ display: 'flex', gap: 12, padding: '12px 14px', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 10, cursor: 'pointer', transition: 'all .15s' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
              <span style={{ fontSize: 22 }}>{s.icon}</span>
              <div><div style={{ fontWeight: 500, fontSize: 13 }}>{s.label}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.desc}</div></div>
            </div>
          ))}
        </div>
        <div>
          <h2 style={{ marginBottom: 14, fontSize: 15 }}>Résultat</h2>
          <Card>
            {loading ? <Loading text="Calcul en cours…" /> : !result ? (
              <EmptyState icon="🧪" title="Choisissez un scénario" description="Le résultat s'affichera ici" />
            ) : (
              <>
                <div style={{ fontWeight: 600, marginBottom: 14 }}>{result.label}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                  <MetricCard label="Jours à risque avant" value={`${result.impact.joursARisqueAvant} j`} color={result.impact.joursARisqueAvant > 0 ? 'red' : undefined} />
                  <MetricCard label="Jours à risque après" value={`${result.impact.joursARisqueApres} j`} color={result.impact.joursARisqueApres > 0 ? 'amber' : 'green'} />
                  <MetricCard label="Solde min avant" value={formatMontant(result.impact.soldeMinAvant)} color={result.impact.soldeMinAvant < 0 ? 'red' : undefined} />
                  <MetricCard label="Solde min après" value={formatMontant(result.impact.soldeMinApres)} color={result.impact.soldeMinApres < 0 ? 'amber' : 'green'} />
                </div>
                <div style={{ padding: '10px 12px', background: result.impact.joursARisqueApres === 0 ? 'var(--green-bg)' : 'var(--amber-bg)', borderRadius: 8, fontSize: 12, fontWeight: 500, color: result.impact.joursARisqueApres === 0 ? 'var(--green)' : 'var(--amber)' }}>
                  {result.impact.joursARisqueApres === 0 ? '✅ Ce scénario élimine tous les jours à risque' : `⚠ ${result.impact.joursARisqueApres} jour(s) à risque subsistent`}
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── RAPPORTS ─────────────────────────────────────────────────────────────────
export function RapportsPage() {
  const [periode, setPeriode] = useState(periodeActuelle());
  const { data: txs = [] } = useQuery({
    queryKey: ['transactions', periode],
    queryFn: () => api.getTransactions({ mois: periode }),
  });
  const { data: accounts = [] } = useQuery({ queryKey: ['accounts'], queryFn: api.getAccounts });

  const revenus = txs.filter((t: any) => t.type === 'REVENU' && t.statut === 'PAYE').reduce((s: number, t: any) => s + t.montant, 0);
  const depenses = txs.filter((t: any) => ['DEPENSE','ACHAT_CARTE','FRAIS'].includes(t.type) && t.statut === 'PAYE').reduce((s: number, t: any) => s + t.montant, 0);

  const byCat: Record<string, { nom: string; icone: string; total: number }> = {};
  txs.filter((t: any) => ['DEPENSE','ACHAT_CARTE','FRAIS'].includes(t.type)).forEach((t: any) => {
    if (t.category) {
      if (!byCat[t.category.id]) byCat[t.category.id] = { nom: t.category.nom, icone: t.category.icone || '', total: 0 };
      byCat[t.category.id].total += t.montant;
    }
  });
  const catList = Object.values(byCat).sort((a, b) => b.total - a.total);
  const maxCat = catList[0]?.total || 1;

  const dettes = accounts.filter((a: any) => ['CARTE_CREDIT','PRET','DETTE_PERSONNELLE'].includes(a.type));

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100 }}>
      <PageHeader title="Rapports" subtitle="Analyse de vos finances"
        actions={<input type="month" value={periode} onChange={e => setPeriode(e.target.value)} style={{ width: 'auto', fontSize: 12, padding: '5px 10px' }} />}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
        <MetricCard label="Revenus" value={formatMontant(revenus)} color="green" />
        <MetricCard label="Dépenses" value={formatMontant(depenses)} color="red" />
        <MetricCard label="Net" value={formatMontant(revenus - depenses)} color={(revenus - depenses) >= 0 ? 'green' : 'red'} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card>
          <SectionHeader title="Dépenses par catégorie" />
          {catList.length === 0 ? <EmptyState icon="📊" title="Aucune dépense" description="Aucune dépense pour cette période." /> : catList.map(c => (
            <div key={c.nom} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 16 }}>{c.icone}</span>
              <span style={{ width: 110, fontSize: 12, fontWeight: 500, flexShrink: 0 }}>{c.nom}</span>
              <div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${c.total / maxCat * 100}%`, background: 'var(--accent)', borderRadius: 3 }} />
              </div>
              <span style={{ fontSize: 12, fontFamily: 'var(--mono)', width: 80, textAlign: 'right' }}>{formatMontant(c.total)}</span>
            </div>
          ))}
        </Card>

        <Card>
          <SectionHeader title="Situation des dettes" />
          {dettes.length === 0 ? <EmptyState icon="✅" title="Aucune dette" /> : dettes.map((a: any) => {
            const interet = a.tauxInteret && a.soldeActuel > 0 ? Math.round(a.soldeActuel * a.tauxInteret / 12 * 100) / 100 : 0;
            return (
              <div key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontWeight: 500, fontSize: 13 }}>{a.nom}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--red)' }}>{formatMontant(a.soldeActuel || 0)}</span>
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--muted)' }}>
                  {a.tauxInteret && <span>Taux: {(a.tauxInteret * 100).toFixed(2)}%</span>}
                  {interet > 0 && <span style={{ color: 'var(--amber)' }}>~{formatMontant(interet)}/mois en intérêts</span>}
                  {a.paiementMinimum && <span>Pmt min: {formatMontant(a.paiementMinimum)}</span>}
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

// ─── PARAMÈTRES ───────────────────────────────────────────────────────────────
export function ParametresPage() {
  const qc = useQueryClient();
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: api.getCategories });
  const { user } = useAuthStore();
  const [newCat, setNewCat] = useState('');

  const addCat = useMutation({
    mutationFn: () => api.createCategory({ nom: newCat }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); setNewCat(''); },
  });

  return (
    <div style={{ padding: '28px 32px', maxWidth: 900 }}>
      <PageHeader title="Paramètres" subtitle="Profil, catégories et préférences" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card>
          <SectionHeader title="Profil" />
          <div style={{ fontSize: 13, marginBottom: 8 }}><strong>Nom :</strong> {user?.nom}</div>
          <div style={{ fontSize: 13 }}><strong>Courriel :</strong> {user?.email}</div>
        </Card>
        <Card>
          <SectionHeader title="Catégories" />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {categories.map((c: any) => <Badge key={c.id} color="blue">{c.icone} {c.nom}</Badge>)}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="Nouvelle catégorie…" style={{ flex: 1 }} onKeyDown={e => e.key === 'Enter' && newCat && addCat.mutate()} />
            <Btn variant="primary" size="sm" onClick={() => newCat && addCat.mutate()} loading={addCat.isPending}>+</Btn>
          </div>
        </Card>
        <Card style={{ gridColumn: '1 / -1' }}>
          <SectionHeader title="Import / Export" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
            {['📂 Importer CSV', '📊 Importer Excel', '⬇ Exporter CSV', '⬇ Rapport PDF'].map(l => (
              <Btn key={l} variant="outline" style={{ justifyContent: 'center' }}>{l}</Btn>
            ))}
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 12, lineHeight: 1.7 }}>
            Le module d'import supporte les colonnes : date, montant, description, catégorie, compte. Un écran de mapping vous permettra d'associer vos colonnes.
          </div>
        </Card>
      </div>
    </div>
  );
}
