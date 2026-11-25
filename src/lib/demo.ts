/**
 * Données FICTIVES pour la démo et le mode répétition.
 * Aucune vraie candidate : « Candidate 01 » à « Candidate 13 ».
 * Les notes sont générées de façon déterministe (même résultat à chaque chargement)
 * et respectent les barèmes. Cas particuliers volontaires :
 *  - Candidate 05 : Jury 3 absent (aucune note) ;
 *  - Candidate 08 : Jury 2 incomplet (Débat non saisi) ;
 *  - Candidates 06 et 11 : notes identiques → égalité (ex-aequo, départage par N° de passage) ;
 *  - Candidate 13 : libellé très long pour éprouver la mise en page.
 */
import { EPREUVES, NB_JURES, POSTES_COMITE } from './bareme';
import type { CandidateBrute, JeuDeDonnees, NotesComite, NotesJure } from './types';

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function prng(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Note au demi-point, bornée au barème. */
const noter = (max: number, niveau: number, alea: () => number) => {
  const brut = max * Math.min(0.98, Math.max(0.35, niveau + (alea() - 0.5) * 0.18));
  return Math.round(brut * 2) / 2;
};

/** « Niveau » de chaque candidate (0..1), choisi pour un classement lisible. */
const NIVEAUX = [0.71, 0.84, 0.62, 0.77, 0.9, 0.68, 0.58, 0.8, 0.66, 0.74, 0.68, 0.87, 0.7];

export function genererCandidatesDemo(): CandidateBrute[] {
  const alea = prng(2026);
  const liste: CandidateBrute[] = NIVEAUX.map((niveau, i) => {
    const passage = i + 1;
    const comite = Object.fromEntries(POSTES_COMITE.map((p) => [p.cle, noter(p.max, niveau, alea)])) as unknown as NotesComite;
    const jures = Array.from({ length: NB_JURES }, () =>
      Object.fromEntries(EPREUVES.map((e) => [e.cle, noter(e.max, niveau, alea)])) as unknown as NotesJure,
    );
    const nom =
      passage === 13
        ? 'Candidate 13 | Nom très long pour tester la mise en page'
        : `Candidate ${String(passage).padStart(2, '0')}`;
    return { passage, nom, comite, jures };
  });

  // Égalité : la candidate 11 reçoit exactement les notes de la candidate 06.
  const c6 = liste[5];
  liste[10] = { ...liste[10], comite: { ...c6.comite }, jures: c6.jures.map((j) => ({ ...j })) };

  // Juré absent : Jury 3 n'a rien saisi pour la candidate 05.
  liste[4].jures[2] = { danse: null, debat: null, face: null, conference: null };

  // Juré incomplet : Jury 2 n'a pas saisi le Débat de la candidate 08.
  liste[7].jures[1] = { ...liste[7].jures[1], debat: null };

  return liste;
}

export function jeuDemo(): JeuDeDonnees {
  return {
    source: 'demo',
    libelle: 'Données fictives',
    luLe: Date.now(),
    candidates: genererCandidatesDemo(),
    anomaliesLecture: [],
  };
}
