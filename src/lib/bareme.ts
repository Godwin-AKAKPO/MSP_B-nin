import type { CleComite, CleEpreuve } from './types';

/**
 * Barème officiel de la grande finale.
 * Parade d'entrée : barème 0, aucune colonne dans le classeur (donc absente ici).
 */
export const NB_JURES = 5;

export const POSTES_COMITE: { cle: CleComite; libelle: string; court: string; max: number }[] = [
  { cle: 'vote', libelle: 'Vote payant', court: 'Vote', max: 32 },
  { cle: 'tickets', libelle: 'Tickets', court: 'Tickets', max: 32 },
  { cle: 'challenge', libelle: 'Challenge en ligne', court: 'Challenge', max: 5 },
  { cle: 'discipline', libelle: 'Discipline et comportements', court: 'Discipline', max: 7 },
];

export const EPREUVES: { cle: CleEpreuve; libelle: string; court: string; max: number }[] = [
  { cle: 'danse', libelle: 'Danse culturelle', court: 'Danse', max: 20 },
  { cle: 'debat', libelle: 'Débat parlementaire', court: 'Débat', max: 35 },
  { cle: 'face', libelle: 'Face à la Nation', court: 'Face à la Nation', max: 35 },
  { cle: 'conference', libelle: 'Conférence de réponse gouvernementale', court: 'Conférence', max: 34 },
];

export const MAX_COMITE = 76;
export const MAX_JURE = 200;
export const MAX_TOTAL = MAX_JURE * NB_JURES; // 1000

export const DISTINCTIONS = ['Miss Politique Bénin', '1ère Dauphine', '2ème Dauphine'] as const;
