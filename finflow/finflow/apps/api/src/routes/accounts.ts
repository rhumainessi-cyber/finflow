import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { calculerSoldeActuel, projeterTresorerie } from '../services/projection';

const router = Router();
const prisma = new PrismaClient();

const accountSchema = z.object({
  nom: z.string().min(1),
  type: z.enum(['BANCAIRE', 'EPARGNE', 'CARTE_CREDIT', 'PRET', 'DETTE_PERSONNELLE', 'AUTRE']),
  institution: z.string().optional(),
  devise: z.string().default('CAD'),
  soldeInitial: z.number(),
  actif: z.boolean().default(true),
  limiteCredit: z.number().optional(),
  tauxInteret: z.number().optional(),
  dateReleve: z.number().min(1).max(31).optional(),
  dateEcheance: z.number().min(1).max(31).optional(),
  paiementMinimum: z.number().optional(),
  notes: z.string().optional(),
});

router.get('/', authMiddleware, async (req: AuthRequest, res) => {
  const accounts = await prisma.account.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: 'asc' },
  });

  const result = await Promise.all(
    accounts.map(async (acc) => ({
      ...acc,
      soldeInitial: Number(acc.soldeInitial),
      limiteCredit: acc.limiteCredit ? Number(acc.limiteCredit) : undefined,
      tauxInteret: acc.tauxInteret ? Number(acc.tauxInteret) : undefined,
      paiementMinimum: acc.paiementMinimum ? Number(acc.paiementMinimum) : undefined,
      soldeActuel: await calculerSoldeActuel(acc.id),
    }))
  );

  res.json(result);
});

router.post('/', authMiddleware, async (req: AuthRequest, res) => {
  const parsed = accountSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Données invalides', details: parsed.error.issues }); return; }

  const account = await prisma.account.create({
    data: { userId: req.userId!, ...parsed.data },
  });
  res.status(201).json({ ...account, soldeInitial: Number(account.soldeInitial) });
});

router.patch('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const exists = await prisma.account.findFirst({ where: { id, userId: req.userId! } });
  if (!exists) { res.status(404).json({ error: 'Compte non trouvé' }); return; }

  const account = await prisma.account.update({
    where: { id },
    data: req.body,
  });
  res.json({ ...account, soldeInitial: Number(account.soldeInitial) });
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const exists = await prisma.account.findFirst({ where: { id, userId: req.userId! } });
  if (!exists) { res.status(404).json({ error: 'Compte non trouvé' }); return; }
  await prisma.account.update({ where: { id }, data: { actif: false } });
  res.json({ message: 'Compte archivé' });
});

router.get('/:id/projection', authMiddleware, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const horizon = parseInt(req.query.horizon as string || '90');
  const exists = await prisma.account.findFirst({ where: { id, userId: req.userId! } });
  if (!exists) { res.status(404).json({ error: 'Compte non trouvé' }); return; }

  const result = await projeterTresorerie(req.userId!, id, horizon);
  res.json(result);
});

export { router as accountsRouter };
