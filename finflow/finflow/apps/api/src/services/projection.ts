import { PrismaClient, Transaction, Account } from '@prisma/client';
import { ProjectionDay } from '@finflow/shared';

const prisma = new PrismaClient();

export interface ProjectionResult {
  projection: ProjectionDay[];
  joursARisque: number;
  soldeMin: number;
}

/**
 * Calcule le solde réel d'un compte.
 * Seules les transactions PAYÉES avec dateReelle renseignée comptent.
 */
export async function calculerSoldeActuel(accountId: string): Promise<number> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) return 0;

  const transactions = await prisma.transaction.findMany({
    where: {
      OR: [{ compteSourceId: accountId }, { compteDestId: accountId }],
      statut: 'PAYE',
      dateReelle: { not: null },
    },
  });

  let solde = Number(account.soldeInitial);

  for (const t of transactions) {
    const montant = Number(t.montant);
    const isSource = t.compteSourceId === accountId;

    if (t.type === 'REVENU' && isSource) solde += montant;
    else if (['DEPENSE', 'FRAIS', 'INTERET', 'ACHAT_CARTE'].includes(t.type) && isSource) solde -= montant;
    else if (t.type === 'TRANSFERT') {
      if (isSource) solde -= montant;
      else solde += montant;
    } else if (t.type === 'PAIEMENT_CARTE') {
      if (isSource) solde -= montant;
      else solde -= montant; // reduces card balance
    } else if (t.type === 'REMBOURSEMENT_PRET' && isSource) solde -= montant;
  }

  return solde;
}

/**
 * Moteur de projection de trésorerie jour par jour.
 * Part du solde actuel et intègre toutes les transactions futures prévues.
 */
export async function projeterTresorerie(
  userId: string,
  accountId: string,
  horizonJours: number = 90
): Promise<ProjectionResult> {
  const account = await prisma.account.findUnique({ where: { id: accountId } });
  if (!account) return { projection: [], joursARisque: 0, soldeMin: 0 };

  const soldeDepart = await calculerSoldeActuel(accountId);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const fin = new Date(today);
  fin.setDate(fin.getDate() + horizonJours);

  // Transactions futures (PREVU, EN_RETARD) sur la période
  const futureTx = await prisma.transaction.findMany({
    where: {
      userId,
      OR: [{ compteSourceId: accountId }, { compteDestId: accountId }],
      statut: { in: ['PREVU', 'EN_RETARD', 'REPORTE'] },
      datePrevue: { gte: today, lte: fin },
    },
    include: { category: true, compteSource: true, compteDest: true },
    orderBy: { datePrevue: 'asc' },
  });

  // Group by date
  const txByDay = new Map<string, typeof futureTx>();
  for (const tx of futureTx) {
    const d = tx.datePrevue.toISOString().slice(0, 10);
    if (!txByDay.has(d)) txByDay.set(d, []);
    txByDay.get(d)!.push(tx);
  }

  const projection: ProjectionDay[] = [];
  let solde = soldeDepart;
  let joursARisque = 0;
  let soldeMin = solde;

  for (let i = 0; i <= horizonJours; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().slice(0, 10);
    const dayTx = txByDay.get(dateStr) || [];

    for (const tx of dayTx) {
      const montant = Number(tx.montant);
      const isSource = tx.compteSourceId === accountId;

      if (tx.type === 'REVENU' && isSource) solde += montant;
      else if (['DEPENSE', 'FRAIS', 'INTERET', 'ACHAT_CARTE'].includes(tx.type) && isSource) solde -= montant;
      else if (tx.type === 'TRANSFERT') { if (isSource) solde -= montant; else solde += montant; }
      else if (tx.type === 'PAIEMENT_CARTE' && isSource) solde -= montant;
      else if (tx.type === 'REMBOURSEMENT_PRET' && isSource) solde -= montant;
    }

    const isRisk = solde < 0;
    if (isRisk) joursARisque++;
    if (solde < soldeMin) soldeMin = solde;

    projection.push({
      date: dateStr,
      solde: Math.round(solde * 100) / 100,
      transactions: dayTx.map(tx => ({
        id: tx.id,
        userId: tx.userId,
        titre: tx.titre,
        description: tx.description || undefined,
        type: tx.type as any,
        montant: Number(tx.montant),
        datePrevue: tx.datePrevue.toISOString(),
        dateReelle: tx.dateReelle?.toISOString(),
        statut: tx.statut as any,
        categoryId: tx.categoryId || undefined,
        category: tx.category ? { id: tx.category.id, userId: tx.category.userId, nom: tx.category.nom, couleur: tx.category.couleur || undefined, icone: tx.category.icone || undefined } : undefined,
        compteSourceId: tx.compteSourceId || undefined,
        compteDestId: tx.compteDestId || undefined,
        recurrente: tx.recurrente,
        recurringRuleId: tx.recurringRuleId || undefined,
        commentaire: tx.commentaire || undefined,
        createdAt: tx.createdAt.toISOString(),
        updatedAt: tx.updatedAt.toISOString(),
      })),
      isRisk,
    });
  }

  return { projection, joursARisque, soldeMin };
}

/**
 * Génère les alertes automatiques pour un utilisateur.
 */
export async function genererAlertes(userId: string): Promise<void> {
  const today = new Date();
  const dans30j = new Date(today);
  dans30j.setDate(dans30j.getDate() + 30);

  // Check carte de crédit echéances
  const cartes = await prisma.account.findMany({
    where: { userId, type: 'CARTE_CREDIT', actif: true },
  });

  for (const carte of cartes) {
    if (!carte.dateEcheance) continue;
    const echeance = new Date(today.getFullYear(), today.getMonth(), carte.dateEcheance);
    if (echeance < today) echeance.setMonth(echeance.getMonth() + 1);
    const diff = Math.ceil((echeance.getTime() - today.getTime()) / 86400000);
    if (diff <= 7) {
      const exists = await prisma.alert.findFirst({
        where: { userId, type: 'CARTE_ECHEANCE_PROCHE', refId: carte.id, lue: false },
      });
      if (!exists) {
        await prisma.alert.create({
          data: {
            userId,
            type: 'CARTE_ECHEANCE_PROCHE',
            message: `${carte.nom} — échéance dans ${diff} jour(s). Paiement minimum : ${carte.paiementMinimum} $.`,
            dateAlerte: today,
            refId: carte.id,
            refType: 'account',
          },
        });
      }
    }
  }

  // Check transactions EN_RETARD
  const enRetard = await prisma.transaction.findMany({
    where: { userId, statut: 'EN_RETARD' },
  });
  for (const tx of enRetard) {
    const exists = await prisma.alert.findFirst({
      where: { userId, type: 'PAIEMENT_EN_RETARD', refId: tx.id, lue: false },
    });
    if (!exists) {
      await prisma.alert.create({
        data: {
          userId,
          type: 'PAIEMENT_EN_RETARD',
          message: `Paiement en retard : ${tx.titre} — ${tx.montant} $ prévu le ${tx.datePrevue.toLocaleDateString('fr-CA')}.`,
          dateAlerte: today,
          refId: tx.id,
          refType: 'transaction',
        },
      });
    }
  }
}
