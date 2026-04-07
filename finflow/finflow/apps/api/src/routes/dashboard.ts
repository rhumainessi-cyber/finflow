import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { projeterTresorerie, calculerSoldeActuel, genererAlertes } from '../services/projection';

const router = Router();
const prisma = new PrismaClient();

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const userId = req.userId!;

  // Run alert generation
  await genererAlertes(userId);

  const today = new Date();
  const debutMois = new Date(today.getFullYear(), today.getMonth(), 1);
  const finMois = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  // Soldes de tous les comptes
  const accounts = await prisma.account.findMany({ where: { userId, actif: true } });
  let soldeTotal = 0;
  for (const acc of accounts) {
    if (['BANCAIRE', 'EPARGNE'].includes(acc.type)) {
      soldeTotal += await calculerSoldeActuel(acc.id);
    }
  }

  // Revenus et dépenses du mois
  const txMois = await prisma.transaction.findMany({
    where: {
      userId,
      statut: 'PAYE',
      dateReelle: { gte: debutMois, lte: finMois },
    },
  });

  let revenusduMois = 0;
  let depensesDuMois = 0;
  for (const tx of txMois) {
    if (tx.type === 'REVENU') revenusduMois += Number(tx.montant);
    else if (['DEPENSE', 'ACHAT_CARTE', 'FRAIS'].includes(tx.type)) depensesDuMois += Number(tx.montant);
  }

  // Alertes actives
  const alertesActives = await prisma.alert.count({ where: { userId, lue: false } });

  // Projection sur le premier compte bancaire
  const comptePrincipal = accounts.find(a => a.type === 'BANCAIRE');
  let projection: any[] = [];
  let joursARisque = 0;
  let soldeProjecte30j = soldeTotal;

  if (comptePrincipal) {
    const result = await projeterTresorerie(userId, comptePrincipal.id, 30);
    projection = result.projection;
    joursARisque = result.joursARisque;
    if (result.projection.length > 0) {
      soldeProjecte30j = result.projection[result.projection.length - 1].solde;
    }
  }

  res.json({
    soldeTotal: Math.round(soldeTotal * 100) / 100,
    revenusduMois: Math.round(revenusduMois * 100) / 100,
    depensesDuMois: Math.round(depensesDuMois * 100) / 100,
    soldeProjecte30j: Math.round(soldeProjecte30j * 100) / 100,
    joursARisque,
    alertesActives,
    projection,
  });
});

export { router as dashboardRouter };
