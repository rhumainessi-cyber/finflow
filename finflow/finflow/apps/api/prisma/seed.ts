import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding FinFlow...');

  // Clean
  await prisma.transactionStatusHistory.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.recurringRule.deleteMany();
  await prisma.budgetLine.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.simulation.deleteMany();
  await prisma.account.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // User
  const user = await prisma.user.create({
    data: {
      email: 'demo@finflow.ca',
      passwordHash: await bcrypt.hash('demo1234', 10),
      nom: 'Marie Tremblay',
    },
  });
  console.log('✅ Utilisateur créé:', user.email);

  // Categories
  const cats = await prisma.category.createManyAndReturn({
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
      { userId: user.id, nom: 'Épargne', couleur: '#16a34a', icone: '💚' },
    ],
  });

  const catMap = Object.fromEntries(cats.map((c) => [c.nom, c.id]));
  console.log('✅ Catégories créées');

  // Accounts
  const now = new Date();
  const cheques = await prisma.account.create({
    data: {
      userId: user.id,
      nom: 'Compte chèques',
      type: 'BANCAIRE',
      institution: 'Desjardins',
      devise: 'CAD',
      soldeInitial: 12840,
    },
  });
  const epargne = await prisma.account.create({
    data: {
      userId: user.id,
      nom: 'Épargne CELI',
      type: 'EPARGNE',
      institution: 'Tangerine',
      devise: 'CAD',
      soldeInitial: 2400,
      tauxInteret: 0.021,
    },
  });
  const visaDesj = await prisma.account.create({
    data: {
      userId: user.id,
      nom: 'Visa Desjardins',
      type: 'CARTE_CREDIT',
      institution: 'Desjardins',
      devise: 'CAD',
      soldeInitial: 0,
      limiteCredit: 5000,
      tauxInteret: 0.1999,
      dateReleve: 6,
      dateEcheance: 14,
      paiementMinimum: 65,
    },
  });
  const mcCapital = await prisma.account.create({
    data: {
      userId: user.id,
      nom: 'Mastercard Capital One',
      type: 'CARTE_CREDIT',
      institution: 'Capital One',
      devise: 'CAD',
      soldeInitial: 0,
      limiteCredit: 3000,
      tauxInteret: 0.2299,
      dateReleve: 21,
      dateEcheance: 28,
      paiementMinimum: 25,
    },
  });
  const pretAuto = await prisma.account.create({
    data: {
      userId: user.id,
      nom: 'Prêt auto',
      type: 'PRET',
      institution: 'BMO',
      devise: 'CAD',
      soldeInitial: 9200,
      tauxInteret: 0.0599,
      dateEcheance: 15,
      paiementMinimum: 385,
    },
  });
  console.log('✅ Comptes créés');

  // Transactions (current month - avril 2025 + some past)
  const y = 2025;
  const m = 3; // April (0-indexed)

  const transactions = [
    // Payées
    { titre: 'Salaire principal', type: 'REVENU' as const, montant: 3200, datePrevue: new Date(y,m,1), dateReelle: new Date(y,m,1), statut: 'PAYE' as const, compteSourceId: cheques.id, categoryId: catMap['Revenu'] },
    { titre: 'Loyer avril', type: 'DEPENSE' as const, montant: 2400, datePrevue: new Date(y,m,1), dateReelle: new Date(y,m,1), statut: 'PAYE' as const, compteSourceId: cheques.id, categoryId: catMap['Logement'] },
    { titre: 'Épicerie IGA', type: 'ACHAT_CARTE' as const, montant: 128, datePrevue: new Date(y,m,4), dateReelle: new Date(y,m,4), statut: 'PAYE' as const, compteSourceId: visaDesj.id, categoryId: catMap['Alimentation'] },
    { titre: 'Essence', type: 'ACHAT_CARTE' as const, montant: 68, datePrevue: new Date(y,m,3), statut: 'EN_RETARD' as const, compteSourceId: visaDesj.id, categoryId: catMap['Transport'] },
    { titre: 'Netflix', type: 'ACHAT_CARTE' as const, montant: 17, datePrevue: new Date(y,m,5), dateReelle: new Date(y,m,5), statut: 'PAYE' as const, compteSourceId: mcCapital.id, categoryId: catMap['Abonnements'] },
    { titre: 'Spotify', type: 'ACHAT_CARTE' as const, montant: 11, datePrevue: new Date(y,m,2), dateReelle: new Date(y,m,2), statut: 'PAYE' as const, compteSourceId: mcCapital.id, categoryId: catMap['Abonnements'] },
    { titre: 'Restaurant L\'Avenue', type: 'ACHAT_CARTE' as const, montant: 54, datePrevue: new Date(y,m,1), dateReelle: new Date(y,m,1), statut: 'PAYE' as const, compteSourceId: visaDesj.id, categoryId: catMap['Loisirs'] },
    { titre: 'Amazon', type: 'ACHAT_CARTE' as const, montant: 87, datePrevue: new Date(y,m-1,31), dateReelle: new Date(y,m-1,31), statut: 'PAYE' as const, compteSourceId: mcCapital.id, categoryId: catMap['Loisirs'] },
    // À venir
    { titre: 'Téléphone Vidéotron', type: 'DEPENSE' as const, montant: 85, datePrevue: new Date(y,m,10), statut: 'PREVU' as const, compteSourceId: cheques.id, categoryId: catMap['Services'], recurrente: true },
    { titre: 'Épicerie hebdo', type: 'ACHAT_CARTE' as const, montant: 130, datePrevue: new Date(y,m,11), statut: 'PREVU' as const, compteSourceId: visaDesj.id, categoryId: catMap['Alimentation'], recurrente: true },
    { titre: 'Paiement Visa Desjardins', type: 'PAIEMENT_CARTE' as const, montant: 65, datePrevue: new Date(y,m,14), statut: 'PREVU' as const, compteSourceId: cheques.id, compteDestId: visaDesj.id, categoryId: catMap['Paiement carte'] },
    { titre: 'Prêt auto BMO', type: 'REMBOURSEMENT_PRET' as const, montant: 385, datePrevue: new Date(y,m,15), statut: 'PREVU' as const, compteSourceId: cheques.id, compteDestId: pretAuto.id, categoryId: catMap['Remboursement prêt'], recurrente: true },
    { titre: 'Pige freelance — ABC Inc.', type: 'REVENU' as const, montant: 1000, datePrevue: new Date(y,m,15), statut: 'PREVU' as const, compteSourceId: cheques.id, categoryId: catMap['Revenu'] },
    { titre: 'Internet Vidéotron', type: 'DEPENSE' as const, montant: 35, datePrevue: new Date(y,m,21), statut: 'PREVU' as const, compteSourceId: cheques.id, categoryId: catMap['Services'], recurrente: true },
    { titre: 'Loyer mai', type: 'DEPENSE' as const, montant: 2400, datePrevue: new Date(y,m,23), statut: 'PREVU' as const, compteSourceId: cheques.id, categoryId: catMap['Logement'], recurrente: true },
    { titre: 'Salaire principal', type: 'REVENU' as const, montant: 3200, datePrevue: new Date(y,m,25), statut: 'PREVU' as const, compteSourceId: cheques.id, categoryId: catMap['Revenu'], recurrente: true },
    { titre: 'Paiement MC Capital One', type: 'PAIEMENT_CARTE' as const, montant: 410, datePrevue: new Date(y,m,28), statut: 'PREVU' as const, compteSourceId: cheques.id, compteDestId: mcCapital.id, categoryId: catMap['Paiement carte'] },
    { titre: 'Épicerie hebdo', type: 'ACHAT_CARTE' as const, montant: 130, datePrevue: new Date(y,m,26), statut: 'PREVU' as const, compteSourceId: visaDesj.id, categoryId: catMap['Alimentation'], recurrente: true },
  ];

  for (const t of transactions) {
    await prisma.transaction.create({ data: { userId: user.id, ...t } });
  }
  console.log('✅ Transactions créées');

  // Budget avril
  const budget = await prisma.budget.create({
    data: { userId: user.id, periode: '2025-04' },
  });
  const budgetLines = [
    { categoryId: catMap['Logement'], montantPrevu: 2400 },
    { categoryId: catMap['Alimentation'], montantPrevu: 600 },
    { categoryId: catMap['Transport'], montantPrevu: 400 },
    { categoryId: catMap['Loisirs'], montantPrevu: 250 },
    { categoryId: catMap['Abonnements'], montantPrevu: 120 },
    { categoryId: catMap['Services'], montantPrevu: 200 },
    { categoryId: catMap['Santé'], montantPrevu: 100 },
    { categoryId: catMap['Remboursement prêt'], montantPrevu: 450 },
  ];
  for (const bl of budgetLines) {
    await prisma.budgetLine.create({ data: { budgetId: budget.id, ...bl } });
  }
  console.log('✅ Budget créé');

  // Alerts
  await prisma.alert.createMany({
    data: [
      {
        userId: user.id,
        type: 'SOLDE_NEGATIF_PROJETE',
        message: 'Solde projeté négatif (−420 $) le 23 avril. Le loyer arrive avant le salaire du 25.',
        dateAlerte: new Date(y,m,6),
        refId: cheques.id,
        refType: 'account',
      },
      {
        userId: user.id,
        type: 'CARTE_ECHEANCE_PROCHE',
        message: 'Visa Desjardins — échéance dans 8 jours. Paiement minimum : 65 $.',
        dateAlerte: new Date(y,m,6),
        refId: visaDesj.id,
        refType: 'account',
      },
      {
        userId: user.id,
        type: 'BUDGET_DEPASSE',
        message: 'Budget Alimentation atteint à 88% (528 $ / 600 $). Il reste 24 jours.',
        dateAlerte: new Date(y,m,6),
        refId: budget.id,
        refType: 'budget',
      },
    ],
  });
  console.log('✅ Alertes créées');

  console.log('\n🎉 Seed terminé!');
  console.log('📧 Courriel : demo@finflow.ca');
  console.log('🔑 Mot de passe : demo1234');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
