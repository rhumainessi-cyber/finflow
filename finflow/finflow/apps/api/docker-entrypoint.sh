#!/bin/sh
set -e

echo "🔄 Running database migrations..."
npx prisma migrate deploy

# Seed only if the users table is empty (first launch)
USER_COUNT=$(node -e "
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.user.count().then(n => { console.log(n); p.\$disconnect(); });
" 2>/dev/null || echo "0")

if [ "$USER_COUNT" = "0" ]; then
  echo "🌱 First launch — seeding demo data..."
  node -e "
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function seed() {
  const user = await prisma.user.create({
    data: { email: 'demo@finflow.ca', passwordHash: await bcrypt.hash('demo1234', 10), nom: 'Marie Tremblay' }
  });

  const cats = await prisma.category.createManyAndReturn({ data: [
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
  ]});
  const catMap = Object.fromEntries(cats.map(c => [c.nom, c.id]));

  const cheques = await prisma.account.create({ data: { userId: user.id, nom: 'Compte chèques', type: 'BANCAIRE', institution: 'Desjardins', devise: 'CAD', soldeInitial: 12840 }});
  const epargne = await prisma.account.create({ data: { userId: user.id, nom: 'Épargne CELI', type: 'EPARGNE', institution: 'Tangerine', devise: 'CAD', soldeInitial: 2400, tauxInteret: 0.021 }});
  const visaDesj = await prisma.account.create({ data: { userId: user.id, nom: 'Visa Desjardins', type: 'CARTE_CREDIT', institution: 'Desjardins', devise: 'CAD', soldeInitial: 0, limiteCredit: 5000, tauxInteret: 0.1999, dateReleve: 6, dateEcheance: 14, paiementMinimum: 65 }});
  const mcCapital = await prisma.account.create({ data: { userId: user.id, nom: 'Mastercard Capital One', type: 'CARTE_CREDIT', institution: 'Capital One', devise: 'CAD', soldeInitial: 0, limiteCredit: 3000, tauxInteret: 0.2299, dateReleve: 21, dateEcheance: 28, paiementMinimum: 25 }});
  const pretAuto = await prisma.account.create({ data: { userId: user.id, nom: 'Prêt auto', type: 'PRET', institution: 'BMO', devise: 'CAD', soldeInitial: 9200, tauxInteret: 0.0599, dateEcheance: 15, paiementMinimum: 385 }});

  const now = new Date(); const y = now.getFullYear(); const m = now.getMonth();
  const txs = [
    { titre: 'Salaire principal', type: 'REVENU', montant: 3200, datePrevue: new Date(y,m,1), dateReelle: new Date(y,m,1), statut: 'PAYE', compteSourceId: cheques.id, categoryId: catMap['Revenu'] },
    { titre: 'Loyer', type: 'DEPENSE', montant: 2400, datePrevue: new Date(y,m,1), dateReelle: new Date(y,m,1), statut: 'PAYE', compteSourceId: cheques.id, categoryId: catMap['Logement'] },
    { titre: 'Épicerie IGA', type: 'ACHAT_CARTE', montant: 128, datePrevue: new Date(y,m,4), dateReelle: new Date(y,m,4), statut: 'PAYE', compteSourceId: visaDesj.id, categoryId: catMap['Alimentation'] },
    { titre: 'Netflix', type: 'ACHAT_CARTE', montant: 17, datePrevue: new Date(y,m,5), dateReelle: new Date(y,m,5), statut: 'PAYE', compteSourceId: mcCapital.id, categoryId: catMap['Abonnements'] },
    { titre: 'Essence', type: 'ACHAT_CARTE', montant: 68, datePrevue: new Date(y,m,3), statut: 'EN_RETARD', compteSourceId: visaDesj.id, categoryId: catMap['Transport'] },
    { titre: 'Téléphone Vidéotron', type: 'DEPENSE', montant: 85, datePrevue: new Date(y,m,10), statut: 'PREVU', compteSourceId: cheques.id, categoryId: catMap['Services'] },
    { titre: 'Prêt auto BMO', type: 'REMBOURSEMENT_PRET', montant: 385, datePrevue: new Date(y,m,15), statut: 'PREVU', compteSourceId: cheques.id, compteDestId: pretAuto.id, categoryId: catMap['Remboursement prêt'] },
    { titre: 'Pige freelance', type: 'REVENU', montant: 1000, datePrevue: new Date(y,m,15), statut: 'PREVU', compteSourceId: cheques.id, categoryId: catMap['Revenu'] },
    { titre: 'Paiement Visa Desjardins', type: 'PAIEMENT_CARTE', montant: 65, datePrevue: new Date(y,m,14), statut: 'PREVU', compteSourceId: cheques.id, compteDestId: visaDesj.id, categoryId: catMap['Paiement carte'] },
    { titre: 'Loyer', type: 'DEPENSE', montant: 2400, datePrevue: new Date(y,m,23), statut: 'PREVU', compteSourceId: cheques.id, categoryId: catMap['Logement'] },
    { titre: 'Salaire principal', type: 'REVENU', montant: 3200, datePrevue: new Date(y,m,25), statut: 'PREVU', compteSourceId: cheques.id, categoryId: catMap['Revenu'] },
  ];
  for (const t of txs) await prisma.transaction.create({ data: { userId: user.id, ...t } });

  const budget = await prisma.budget.create({ data: { userId: user.id, periode: now.toISOString().slice(0,7) }});
  const budgetLines = [
    { categoryId: catMap['Logement'], montantPrevu: 2400 }, { categoryId: catMap['Alimentation'], montantPrevu: 600 },
    { categoryId: catMap['Transport'], montantPrevu: 400 }, { categoryId: catMap['Loisirs'], montantPrevu: 250 },
    { categoryId: catMap['Abonnements'], montantPrevu: 120 }, { categoryId: catMap['Services'], montantPrevu: 200 },
    { categoryId: catMap['Remboursement prêt'], montantPrevu: 450 },
  ];
  for (const bl of budgetLines) await prisma.budgetLine.create({ data: { budgetId: budget.id, ...bl }});

  await prisma.alert.createMany({ data: [
    { userId: user.id, type: 'SOLDE_NEGATIF_PROJETE', message: 'Solde projeté négatif ce mois. Le loyer arrive avant le prochain salaire.', dateAlerte: new Date(), refId: cheques.id, refType: 'account' },
    { userId: user.id, type: 'CARTE_ECHEANCE_PROCHE', message: 'Visa Desjardins — échéance dans 8 jours. Paiement minimum : 65 $.', dateAlerte: new Date(), refId: visaDesj.id, refType: 'account' },
  ]});

  console.log('✅ Données de démonstration créées');
  console.log('📧 demo@finflow.ca / demo1234');
}
seed().catch(console.error).finally(() => prisma.\$disconnect());
"
fi

echo "🚀 Starting FinFlow API..."
exec node dist/index.js
