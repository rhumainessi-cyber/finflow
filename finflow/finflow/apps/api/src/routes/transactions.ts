import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

const txSchema = z.object({
  titre: z.string().min(1),
  description: z.string().optional(),
  type: z.enum(['REVENU','DEPENSE','TRANSFERT','ACHAT_CARTE','PAIEMENT_CARTE','REMBOURSEMENT_PRET','FRAIS','INTERET']),
  montant: z.number().positive(),
  datePrevue: z.string(),
  dateReelle: z.string().optional(),
  statut: z.enum(['PREVU','PAYE','REPORTE','ANNULE','EN_RETARD']).default('PREVU'),
  categoryId: z.string().optional(),
  compteSourceId: z.string().optional(),
  compteDestId: z.string().optional(),
  recurrente: z.boolean().default(false),
  commentaire: z.string().optional(),
});

function serializeTx(tx: any) {
  return {
    ...tx,
    montant: Number(tx.montant),
    datePrevue: tx.datePrevue instanceof Date ? tx.datePrevue.toISOString() : tx.datePrevue,
    dateReelle: tx.dateReelle instanceof Date ? tx.dateReelle.toISOString() : tx.dateReelle,
  };
}

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const { mois, type, statut, compteId } = req.query;
  const where: any = { userId: req.userId! };
  if (type) where.type = type;
  if (statut) where.statut = statut;
  if (compteId) where.OR = [{ compteSourceId: compteId }, { compteDestId: compteId }];
  if (mois) {
    const [y, m] = (mois as string).split('-').map(Number);
    where.datePrevue = {
      gte: new Date(y, m - 1, 1),
      lte: new Date(y, m, 0),
    };
  }

  const txs = await prisma.transaction.findMany({
    where,
    include: { category: true, compteSource: true, compteDest: true },
    orderBy: { datePrevue: 'desc' },
  });
  res.json(txs.map(serializeTx));
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  const parsed = txSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Données invalides', details: parsed.error.issues }); return; }

  const { datePrevue, dateReelle, ...rest } = parsed.data;
  const tx = await prisma.transaction.create({
    data: {
      userId: req.userId!,
      ...rest,
      datePrevue: new Date(datePrevue),
      dateReelle: dateReelle ? new Date(dateReelle) : undefined,
    },
    include: { category: true, compteSource: true, compteDest: true },
  });
  res.status(201).json(serializeTx(tx));
});

router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const tx = await prisma.transaction.findFirst({ where: { id, userId: req.userId! } });
  if (!tx) { res.status(404).json({ error: 'Transaction non trouvée' }); return; }

  const ancienStatut = tx.statut;
  const { datePrevue, dateReelle, montant, ...rest } = req.body;
  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      ...rest,
      ...(montant && { montant }),
      ...(datePrevue && { datePrevue: new Date(datePrevue) }),
      ...(dateReelle && { dateReelle: new Date(dateReelle) }),
    },
    include: { category: true, compteSource: true, compteDest: true },
  });

  // Log status change
  if (rest.statut && rest.statut !== ancienStatut) {
    await prisma.transactionStatusHistory.create({
      data: { transactionId: id, ancienStatut, nouveauStatut: rest.statut },
    });
  }

  res.json(serializeTx(updated));
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const tx = await prisma.transaction.findFirst({ where: { id, userId: req.userId! } });
  if (!tx) { res.status(404).json({ error: 'Transaction non trouvée' }); return; }
  await prisma.transaction.update({ where: { id }, data: { statut: 'ANNULE' } });
  res.json({ message: 'Transaction annulée' });
});

export { router as transactionsRouter };
