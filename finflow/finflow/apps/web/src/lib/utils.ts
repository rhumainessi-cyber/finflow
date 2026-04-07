import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

export function formatMontant(val: number, devise = 'CAD'): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency: devise,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function formatDate(dateStr: string, fmt = 'd MMM yyyy'): string {
  try {
    return format(parseISO(dateStr), fmt, { locale: fr });
  } catch {
    return dateStr;
  }
}

export function formatPeriode(periode: string): string {
  const [y, m] = periode.split('-');
  const date = new Date(parseInt(y), parseInt(m) - 1, 1);
  return format(date, 'MMMM yyyy', { locale: fr });
}

export function periodeActuelle(): string {
  return format(new Date(), 'yyyy-MM');
}

export const TYPE_LABELS: Record<string, string> = {
  REVENU: 'Revenu',
  DEPENSE: 'Dépense',
  TRANSFERT: 'Transfert',
  ACHAT_CARTE: 'Achat carte',
  PAIEMENT_CARTE: 'Paiement carte',
  REMBOURSEMENT_PRET: 'Remb. prêt',
  FRAIS: 'Frais',
  INTERET: 'Intérêts',
};

export const STATUT_LABELS: Record<string, string> = {
  PREVU: 'Prévu',
  PAYE: 'Payé',
  REPORTE: 'Reporté',
  ANNULE: 'Annulé',
  EN_RETARD: 'En retard',
};

export const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  BANCAIRE: 'Bancaire',
  EPARGNE: 'Épargne',
  CARTE_CREDIT: 'Carte de crédit',
  PRET: 'Prêt',
  DETTE_PERSONNELLE: 'Dette personnelle',
  AUTRE: 'Autre',
};

export const FREQUENCE_LABELS: Record<string, string> = {
  UNIQUE: 'Unique',
  HEBDOMADAIRE: 'Hebdomadaire',
  AUX_DEUX_SEMAINES: 'Aux 2 semaines',
  BIMENSUELLE: 'Bimensuelle',
  MENSUELLE: 'Mensuelle',
  ANNUELLE: 'Annuelle',
  PERSONNALISEE: 'Personnalisée',
};

export function isRevenu(type: string): boolean {
  return type === 'REVENU';
}

export function isDepense(type: string): boolean {
  return ['DEPENSE', 'ACHAT_CARTE', 'FRAIS', 'INTERET', 'PAIEMENT_CARTE', 'REMBOURSEMENT_PRET'].includes(type);
}

export function statutColor(statut: string): string {
  switch (statut) {
    case 'PAYE': return 'green';
    case 'PREVU': return 'gray';
    case 'EN_RETARD': return 'red';
    case 'REPORTE': return 'amber';
    case 'ANNULE': return 'gray';
    default: return 'gray';
  }
}

export function accountTypeIcon(type: string): string {
  switch (type) {
    case 'BANCAIRE': return '🏦';
    case 'EPARGNE': return '💰';
    case 'CARTE_CREDIT': return '💳';
    case 'PRET': return '🏛️';
    case 'DETTE_PERSONNELLE': return '📋';
    default: return '📁';
  }
}
