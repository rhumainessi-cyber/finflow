// ─── Enums ───────────────────────────────────────────────────────────────────

export type AccountType = 'BANCAIRE' | 'EPARGNE' | 'CARTE_CREDIT' | 'PRET' | 'DETTE_PERSONNELLE' | 'AUTRE';

export type TransactionType =
  | 'REVENU' | 'DEPENSE' | 'TRANSFERT'
  | 'ACHAT_CARTE' | 'PAIEMENT_CARTE'
  | 'REMBOURSEMENT_PRET' | 'FRAIS' | 'INTERET';

export type TransactionStatut = 'PREVU' | 'PAYE' | 'REPORTE' | 'ANNULE' | 'EN_RETARD';

export type Frequence =
  | 'UNIQUE' | 'HEBDOMADAIRE' | 'AUX_DEUX_SEMAINES'
  | 'BIMENSUELLE' | 'MENSUELLE' | 'ANNUELLE' | 'PERSONNALISEE';

export type AlertType =
  | 'ECHEANCE_PROCHE' | 'SOLDE_NEGATIF_PROJETE' | 'BUDGET_DEPASSE'
  | 'PAIEMENT_EN_RETARD' | 'COMPTE_SOUS_SEUIL' | 'CARTE_ECHEANCE_PROCHE';

// ─── Entities ────────────────────────────────────────────────────────────────

export interface Account {
  id: string;
  userId: string;
  nom: string;
  type: AccountType;
  institution?: string;
  devise: string;
  soldeInitial: number;
  soldeActuel?: number;
  actif: boolean;
  limiteCredit?: number;
  tauxInteret?: number;
  dateReleve?: number;
  dateEcheance?: number;
  paiementMinimum?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  nom: string;
  couleur?: string;
  icone?: string;
  parentId?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  titre: string;
  description?: string;
  type: TransactionType;
  montant: number;
  datePrevue: string;
  dateReelle?: string;
  statut: TransactionStatut;
  categoryId?: string;
  category?: Category;
  compteSourceId?: string;
  compteSource?: Account;
  compteDestId?: string;
  compteDest?: Account;
  recurrente: boolean;
  recurringRuleId?: string;
  commentaire?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringRule {
  id: string;
  userId: string;
  titre: string;
  type: TransactionType;
  montant: number;
  frequence: Frequence;
  dateDebut: string;
  dateFin?: string;
  jourDuMois?: number;
  compteSourceId?: string;
  compteDestId?: string;
  categoryId?: string;
  actif: boolean;
}

export interface Budget {
  id: string;
  userId: string;
  periode: string;
  notes?: string;
  lignes: BudgetLine[];
}

export interface BudgetLine {
  id: string;
  budgetId: string;
  categoryId: string;
  category?: Category;
  montantPrevu: number;
  montantReel?: number;
}

export interface Alert {
  id: string;
  userId: string;
  type: AlertType;
  message: string;
  lue: boolean;
  dateAlerte: string;
  refId?: string;
  refType?: string;
  createdAt: string;
}

// ─── Projection ──────────────────────────────────────────────────────────────

export interface ProjectionDay {
  date: string;
  solde: number;
  transactions: Transaction[];
  isRisk: boolean;
}

export interface DashboardSummary {
  soldeTotal: number;
  revenusduMois: number;
  depensesDuMois: number;
  soldeProjecte30j: number;
  joursARisque: number;
  alertesActives: number;
  projection: ProjectionDay[];
}

// ─── API helpers ─────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: string;
  details?: unknown;
}

export interface LoginDto {
  email: string;
  motDePasse: string;
}

export interface RegisterDto {
  email: string;
  motDePasse: string;
  nom: string;
}

export interface AuthResponse {
  token: string;
  user: { id: string; email: string; nom: string };
}
