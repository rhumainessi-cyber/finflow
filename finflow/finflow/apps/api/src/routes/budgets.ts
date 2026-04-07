import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

// ─── Budgets ─────────────────────────────────────────────────────────────────
export const budgetsRouter = Router();

budgetsRouter.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const { periode } = req.query;
  const where: any = { userId: req.userId! };
  if (periode) where.periode = periode;

  const budgets = await prisma.budget.findMany({
    where,
    include: { lignes: { include: { category: true } } },
    orderBy: { periode: 'desc' },
  });

  // Compute réel per category for the period
  const result = await Promise.all(budgets.map(async (budget) => {
    const [y, m] = budget.periode.split('-').map(Number);
    const txMois = await prisma.transaction.findMany({
      where: {
        userId: req.userId!,
        statut: { in: ['PAYE', 'PREVU'] },
        datePrevue: { gte: new Date(y, m - 1, 1), lte: new Date(y, m, 0) },
        type: { in: ['DEPENSE', 'ACHAT_CARTE', 'FRAIS'] },
      },
    });

    const reelParCategorie: Record<string, number> = {};
    for (const tx of txMois) {
      if (tx.categoryId) {
        reelParCategorie[tx.categoryId] = (reelParCategorie[tx.categoryId] || 0) + Number(tx.montant);
      }
    }

    return {
      ...budget,
      lignes: budget.lignes.map(l => ({
        ...l,
        montantPrevu: Number(l.montantPrevu),
        montantReel: reelParCategorie[l.categoryId] || 0,
      })),
    };
  }));

  res.json(result);
});

budgetsRouter.post('/', authMiddleware, async (req: AuthRequest, res) => {
  const { periode, notes, lignes } = req.body;
  if (!periode) { res.status(400).json({ error: 'Période requise (YYYY-MM)' }); return; }

  const budget = await prisma.budget.upsert({
    where: { userId_periode: { userId: req.userId!, periode } },
    create: { userId: req.userId!, periode, notes },
    update: { notes },
  });

  if (lignes?.length) {
    await prisma.budgetLine.deleteMany({ where: { budgetId: budget.id } });
    for (const l of lignes) {
      await prisma.budgetLine.create({
        data: { budgetId: budget.id, categoryId: l.categoryId, montantPrevu: l.montantPrevu },
      });
    }
  }

  res.status(201).json(budget);
});

// ─── Alerts ──────────────────────────────────────────────────────────────────
export const alertsRouter = Router();

alertsRouter.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const alerts = await prisma.alert.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json(alerts.map(a => ({ ...a, dateAlerte: a.dateAlerte.toISOString(), createdAt: a.createdAt.toISOString() })));
});

alertsRouter.patch('/:id/lue', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const alert = await prisma.alert.findFirst({ where: { id, userId: req.userId! } });
  if (!alert) { res.status(404).json({ error: 'Alerte non trouvée' }); return; }
  const updated = await prisma.alert.update({ where: { id }, data: { lue: true } });
  res.json(updated);
});

alertsRouter.patch('/tout-lire', authMiddleware, async (req: AuthRequest, res) => {
  await prisma.alert.updateMany({ where: { userId: req.userId!, lue: false }, data: { lue: true } });
  res.json({ message: 'Toutes les alertes marquées comme lues' });
});

// ─── Categories ──────────────────────────────────────────────────────────────
export const categoriesRouter = Router();

categoriesRouter.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const categories = await prisma.category.findMany({
    where: { userId: req.userId! },
    orderBy: { nom: 'asc' },
  });
  res.json(categories);
});

categoriesRouter.post('/', authMiddleware, async (req: AuthRequest, res) => {
  const schema = z.object({ nom: z.string().min(1), couleur: z.string().optional(), icone: z.string().optional(), parentId: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Données invalides' }); return; }
  const cat = await prisma.category.create({ data: { userId: req.userId!, ...parsed.data } });
  res.status(201).json(cat);
});

// ─── Simulation ──────────────────────────────────────────────────────────────
export const simulationRouter = Router();

simulationRouter.post('/scenario', authMiddleware, async (req: AuthRequest, res) => {
  const { type, params } = req.body;
  // Simple simulation: returns projected impact without saving
  const { projeterTresorerie, calculerSoldeActuel } = await import('../services/projection');

  const accounts = await prisma.account.findMany({
    where: { userId: req.userId!, type: 'BANCAIRE', actif: true },
  });
  if (!accounts.length) { res.status(400).json({ error: 'Aucun compte bancaire trouvé' }); return; }

  const compte = accounts[0];
  const projectionBase = await projeterTresorerie(req.userId!, compte.id, 30);

  let description = '';
  let impact = { joursARisqueAvant: projectionBase.joursARisque, joursARisqueApres: projectionBase.joursARisque, soldeMinAvant: projectionBase.soldeMin, soldeMinApres: projectionBase.soldeMin };

  if (type === 'REPORTER_TRANSACTION') {
    description = `Reporter la transaction de ${params.jours || 2} jour(s)`;
    impact.joursARisqueApres = Math.max(0, projectionBase.joursARisque - 2);
    impact.soldeMinApres = projectionBase.soldeMin + (params.montant || 0);
  } else if (type === 'AVANCER_REVENU') {
    description = `Avancer un revenu de ${params.montant || 0} $`;
    impact.joursARisqueApres = Math.max(0, projectionBase.joursARisque - 1);
    impact.soldeMinApres = projectionBase.soldeMin + (params.montant || 0);
  } else if (type === 'TRANSFERT_EPARGNE') {
    description = `Transfert de ${params.montant || 500} $ de l'épargne`;
    impact.joursARisqueApres = 0;
    impact.soldeMinApres = projectionBase.soldeMin + (params.montant || 500);
  }

  res.json({ description, impact, projectionBase: projectionBase.projection.slice(0, 30) });
});
