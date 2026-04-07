import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { signToken } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

const loginSchema = z.object({
  email: z.string().email(),
  motDePasse: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  motDePasse: z.string().min(6),
  nom: z.string().min(1),
});

router.post('/connexion', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Données invalides', details: parsed.error.issues }); return; }

  const { email, motDePasse } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(motDePasse, user.passwordHash))) {
    res.status(401).json({ error: 'Courriel ou mot de passe incorrect' });
    return;
  }
  res.json({ token: signToken(user.id), user: { id: user.id, email: user.email, nom: user.nom } });
});

router.post('/inscription', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Données invalides', details: parsed.error.issues }); return; }

  const { email, motDePasse, nom } = parsed.data;
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) { res.status(409).json({ error: 'Courriel déjà utilisé' }); return; }

  const passwordHash = await bcrypt.hash(motDePasse, 10);
  const user = await prisma.user.create({ data: { email, passwordHash, nom } });

  // Create default categories for new user
  await prisma.category.createMany({
    data: [
      { userId: user.id, nom: 'Revenu', couleur: '#0d9488', icone: '💰' },
      { userId: user.id, nom: 'Logement', couleur: '#7c3aed', icone: '🏠' },
      { userId: user.id, nom: 'Alimentation', couleur: '#d97706', icone: '🛒' },
      { userId: user.id, nom: 'Transport', couleur: '#2563eb', icone: '🚗' },
      { userId: user.id, nom: 'Loisirs', couleur: '#16a34a', icone: '🎭' },
      { userId: user.id, nom: 'Abonnements', couleur: '#2563eb', icone: '📱' },
      { userId: user.id, nom: 'Services', couleur: '#0d9488', icone: '💡' },
      { userId: user.id, nom: 'Santé', couleur: '#16a34a', icone: '❤️' },
      { userId: user.id, nom: 'Paiement carte', couleur: '#7c3aed', icone: '💳' },
      { userId: user.id, nom: 'Remboursement prêt', couleur: '#dc2626', icone: '🏦' },
    ],
  });

  res.status(201).json({ token: signToken(user.id), user: { id: user.id, email: user.email, nom: user.nom } });
});

export { router as authRouter };
