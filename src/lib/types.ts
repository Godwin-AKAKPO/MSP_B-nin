/**
 * Types partagés : notes brutes (telles que saisies dans le classeur) et résultats calculés.
 * Une note vaut `null` quand la cellule est vide (non saisie).
 */

export type Note = number | null;

/** Les 4 postes du Comité d'organisation (saisis une seule fois par candidate). */
export interface NotesComite {
  vote: Note; // Vote payant /32
  tickets: Note; // Tickets /32
  challenge: Note; // Challenge en ligne /5
  discipline: Note; // Discipline et comportements /7
}

/** Les 4 épreuves notées par chaque juré. */
export interface NotesJure {
  danse: Note; // Danse culturelle /20
  debat: Note; // Débat parlementaire /35
  face: Note; // Face à la Nation /35
  conference: Note; // Conférence de réponse gouvernementale /34
}

export type CleComite = keyof NotesComite;
export type CleEpreuve = keyof NotesJure;

/** Une candidate telle que lue dans le classeur (ou générée pour la démo). */
export interface CandidateBrute {
  /** N° de passage (colonne A). Sert aussi d'identifiant stable. */
  passage: number;
  /** Nom & Prénoms (colonne B). */
  nom: string;
  comite: NotesComite;
  /** Toujours 5 entrées : Jury 1 à Jury 5. */
  jures: NotesJure[];
  /** Valeurs calculées par Excel si présentes en cache (AL, AM, AN), pour le panneau « Contrôle ». */
  fichier?: { total: Note; moyenne: Note; rang: Note };
  /** Ligne Excel d'origine (pour les messages). */
  ligne?: number;
}

export type StatutJure = 'actif' | 'absent' | 'incomplet' | 'comite-manquant';

export interface ResultatJure {
  index: number; // 0..4
  statut: StatutJure;
  /** Total /200 de ce juré (comité + 4 notes), uniquement si actif. */
  total: number | null;
  notes: NotesJure;
}

export type Distinction = 'Miss Politique Bénin' | '1ère Dauphine' | '2ème Dauphine';

export interface ResultatCandidate {
  passage: number;
  nom: string;
  brute: CandidateBrute;
  /** Comité /76, ou null si aucun poste n'est saisi. */
  comite: number | null;
  jures: ResultatJure[];
  juresActifs: number;
  /** Somme des totaux des jurés actifs (/1000 avec 5 jurés). */
  total: number | null;
  /** Moyenne des totaux des jurés actifs (/200). */
  moyenne: number | null;
  /** Rang 1..n, ou null si « En attente ». */
  rang: number | null;
  /** Vrai si une autre candidate a exactement la même moyenne. */
  exAequo: boolean;
  distinction: Distinction | null;
  /** Écart de moyenne avec la 1re (0 pour la 1re), null si en attente. */
  ecartPremiere: number | null;
  /** Moyenne de chaque épreuve sur les jurés actifs. */
  moyennesEpreuves: Record<CleEpreuve, number | null>;
}

/** Anomalie détectée (écart avec Excel, note hors barème, valeur illisible…). */
export interface Anomalie {
  niveau: 'erreur' | 'avertissement' | 'info';
  passage?: number;
  message: string;
}

export interface Classement {
  candidates: ResultatCandidate[]; // triées par rang, « En attente » en fin
  anomalies: Anomalie[];
}

export interface JeuDeDonnees {
  source: 'vide' | 'demo' | 'fichier';
  /** Nom du fichier déposé (vide tant qu'aucun classeur n'est chargé). */
  libelle: string;
  /** Horodatage de lecture (ms). */
  luLe: number;
  candidates: CandidateBrute[];
  /** Anomalies de lecture (valeurs non numériques…). */
  anomaliesLecture: Anomalie[];
}
