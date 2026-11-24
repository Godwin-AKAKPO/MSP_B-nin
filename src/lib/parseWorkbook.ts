/**
 * Lecture du classeur Excel de notation — LECTURE SEULE.
 * Le fichier est lu en mémoire dans le navigateur ; il n'est jamais modifié, réécrit ni envoyé.
 *
 * Structure attendue (feuille « Grille de Notation ») :
 *  - ligne 4 : groupes (CANDIDATE, COMITÉ D'ORGANISATION, JURY 1..5, RÉSULTATS) ;
 *  - ligne 5 : en-têtes ; lignes 6 à 18 : les 13 candidates ;
 *  - A N°, B Nom ; C..F comité, G comité (formule) ; 5 blocs jury de 6 colonnes (H..AK) ;
 *  - AL Total /1000, AM Moyenne /200, AN Rang (formules : valeurs lues seulement pour le contrôle).
 */
import * as XLSX from 'xlsx';
import { EPREUVES, NB_JURES, POSTES_COMITE } from './bareme';
import type { Anomalie, CandidateBrute, JeuDeDonnees, Note, NotesComite, NotesJure } from './types';

export const NOM_FEUILLE = 'Grille de Notation';
export const LIGNE_GROUPES = 4;
export const LIGNE_ENTETES = 5;
export const PREMIERE_LIGNE = 6;
export const DERNIERE_LIGNE = 18;

/** Erreur de structure, avec un message en français destiné à l'utilisateur. */
export class ErreurClasseur extends Error {
  details: string[];
  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = 'ErreurClasseur';
    this.details = details;
  }
}

/** Index de colonne (0 = A) à partir de la lettre. */
const col = (lettres: string) => XLSX.utils.decode_col(lettres);
const lettre = (index: number) => XLSX.utils.encode_col(index);

/** Première colonne de chaque bloc jury (H, N, T, Z, AF). Dans un bloc : Comité, 4 épreuves, Total. */
export const DEBUT_BLOCS_JURY = ['H', 'N', 'T', 'Z', 'AF'].map(col);

/** Normalisation pour comparer des en-têtes : sans accents, minuscules, uniquement lettres/chiffres/«/». */
export const normaliser = (s: unknown) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9/]/g, '');

/** En-têtes attendus en ligne 4 (mots-clés normalisés). */
const GROUPES_ATTENDUS: [string, string, string][] = [
  ['A', 'candidate', 'CANDIDATE'],
  ['C', 'comitedorganisation', "COMITÉ D'ORGANISATION"],
  ...DEBUT_BLOCS_JURY.map((c, i): [string, string, string] => [lettre(c), `jury${i + 1}`, `JURY ${i + 1}`]),
  ['AL', 'resultats', 'RÉSULTATS'],
];

/** En-têtes attendus en ligne 5 : chaque fragment doit être présent (le barème « /xx » fait foi). */
function entetesAttendus(): [string, string[], string][] {
  const liste: [string, string[], string][] = [
    ['A', ['n'], 'N°'],
    ['B', ['nom'], 'Nom & Prénoms'],
    ['C', ['vote', '/32'], 'Vote payant /32'],
    ['D', ['ticket', '/32'], 'Tickets /32'],
    ['E', ['challenge', '/5'], 'Challenge en ligne /5'],
    ['F', ['discipline', '/7'], 'Discipline /7'],
    ['G', ['comite', '/76'], 'Comité /76'],
  ];
  DEBUT_BLOCS_JURY.forEach((debut) => {
    liste.push([lettre(debut), ['comite', '/76'], 'Comité /76']);
    EPREUVES.forEach((e, k) => {
      const motCle = { danse: 'danse', debat: 'debat', face: 'face', conference: 'conference' }[e.cle];
      liste.push([lettre(debut + 1 + k), [motCle, `/${e.max}`], `${e.court} /${e.max}`]);
    });
    liste.push([lettre(debut + 5), ['total', '/200'], 'Total /200']);
  });
  liste.push(['AL', ['total', '/1000'], 'Total /1000'], ['AM', ['moyenne', '/200'], 'Moyenne /200'], ['AN', ['rang'], 'Rang']);
  return liste;
}

const cellule = (ws: XLSX.WorkSheet, c: number, ligne: number) => ws[XLSX.utils.encode_cell({ c, r: ligne - 1 })] as XLSX.CellObject | undefined;

/** Vérifie la feuille et les en-têtes ; lève une ErreurClasseur explicite sinon. */
export function verifierStructure(wb: XLSX.WorkBook): XLSX.WorkSheet {
  const ws = wb.Sheets[NOM_FEUILLE];
  if (!ws) {
    // On tolère une différence de casse/accents, mais on le signale clairement si rien ne correspond.
    const approchant = wb.SheetNames.find((n) => normaliser(n) === normaliser(NOM_FEUILLE));
    if (approchant) return verifierEntetes(wb.Sheets[approchant]);
    throw new ErreurClasseur(`Feuille « ${NOM_FEUILLE} » introuvable dans ce classeur.`, [
      `Feuilles présentes : ${wb.SheetNames.map((n) => `« ${n} »`).join(', ') || 'aucune'}.`,
      'Vérifiez que vous avez déposé le bon fichier de notation.',
    ]);
  }
  return verifierEntetes(ws);
}

function verifierEntetes(ws: XLSX.WorkSheet): XLSX.WorkSheet {
  const ecarts: string[] = [];
  for (const [l, cle, libelle] of GROUPES_ATTENDUS) {
    const v = cellule(ws, col(l), LIGNE_GROUPES)?.v;
    if (!normaliser(v).includes(cle)) {
      ecarts.push(`Cellule ${l}${LIGNE_GROUPES} : « ${libelle} » attendu, trouvé « ${String(v ?? '(vide)').replace(/\s+/g, ' ')} ».`);
    }
  }
  for (const [l, fragments, libelle] of entetesAttendus()) {
    const v = cellule(ws, col(l), LIGNE_ENTETES)?.v;
    const n = normaliser(v);
    if (!fragments.every((f) => n.includes(f))) {
      ecarts.push(`Cellule ${l}${LIGNE_ENTETES} : « ${libelle} » attendu, trouvé « ${String(v ?? '(vide)').replace(/\s+/g, ' ')} ».`);
    }
  }
  if (ecarts.length) {
    throw new ErreurClasseur(
      `La structure de la feuille « ${NOM_FEUILLE} » ne correspond pas à la grille attendue (${ecarts.length} différence${ecarts.length > 1 ? 's' : ''}).`,
      ecarts.slice(0, 12).concat(ecarts.length > 12 ? [`… et ${ecarts.length - 12} autre(s).`] : []),
    );
  }
  return ws;
}

/**
 * Lit une note saisie. Accepte un nombre, ou un texte numérique (« 12,5 »).
 * Vide → null. Texte illisible → null + anomalie.
 */
function lireNote(ws: XLSX.WorkSheet, c: number, ligne: number, anomalies: Anomalie[], passage?: number): Note {
  const cell = cellule(ws, c, ligne);
  if (!cell || cell.v === undefined || cell.v === null || cell.t === 'z') return null;
  if (cell.t === 'n' && typeof cell.v === 'number') return Number.isFinite(cell.v) ? cell.v : null;
  if (cell.t === 's') {
    const s = String(cell.v).trim().replace(/\s/g, '').replace(',', '.');
    if (s === '' || s === '-') return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
  }
  anomalies.push({
    niveau: 'avertissement',
    passage,
    message: `Cellule ${lettre(c)}${ligne} : valeur « ${String(cell.v)} » illisible, ignorée.`,
  });
  return null;
}

/** Lit une valeur calculée par Excel (formule) si elle est en cache ; sinon null, sans anomalie. */
function lireCache(ws: XLSX.WorkSheet, c: number, ligne: number): Note {
  const cell = cellule(ws, c, ligne);
  return cell && cell.t === 'n' && typeof cell.v === 'number' && Number.isFinite(cell.v) ? cell.v : null;
}

/** Extrait les candidates d'une feuille déjà vérifiée. */
export function lireCandidates(ws: XLSX.WorkSheet): { candidates: CandidateBrute[]; anomalies: Anomalie[] } {
  const anomalies: Anomalie[] = [];
  const candidates: CandidateBrute[] = [];

  for (let ligne = PREMIERE_LIGNE; ligne <= DERNIERE_LIGNE; ligne++) {
    const vA = cellule(ws, col('A'), ligne)?.v;
    const vB = cellule(ws, col('B'), ligne)?.v;
    const nom = String(vB ?? '').replace(/\s+/g, ' ').trim();
    if ((vA === undefined || vA === '') && !nom) continue; // ligne vide

    let passage = typeof vA === 'number' ? vA : parseInt(String(vA ?? ''), 10);
    if (!Number.isFinite(passage)) {
      passage = ligne - PREMIERE_LIGNE + 1;
      anomalies.push({ niveau: 'avertissement', passage, message: `Ligne ${ligne} : N° de passage absent, ${passage} utilisé.` });
    }

    const comite = {} as NotesComite;
    POSTES_COMITE.forEach((p, k) => {
      comite[p.cle] = lireNote(ws, col('C') + k, ligne, anomalies, passage);
    });

    const jures: NotesJure[] = [];
    for (let j = 0; j < NB_JURES; j++) {
      const notes = {} as NotesJure;
      EPREUVES.forEach((e, k) => {
        notes[e.cle] = lireNote(ws, DEBUT_BLOCS_JURY[j] + 1 + k, ligne, anomalies, passage);
      });
      jures.push(notes);
    }

    const total = lireCache(ws, col('AL'), ligne);
    const moyenne = lireCache(ws, col('AM'), ligne);
    const rang = lireCache(ws, col('AN'), ligne);
    const fichier = total !== null || moyenne !== null || rang !== null ? { total, moyenne, rang } : undefined;

    candidates.push({ passage, nom: nom || `Candidate n° ${passage}`, comite, jures, fichier, ligne });
  }

  if (candidates.length === 0) {
    throw new ErreurClasseur('Aucune candidate trouvée dans les lignes 6 à 18 de la feuille « Grille de Notation ».');
  }
  return { candidates, anomalies };
}

/** Point d'entrée : lit un classeur (contenu binaire) et renvoie un jeu de données. */
export function lireClasseur(donnees: ArrayBuffer | Uint8Array, libelle: string): JeuDeDonnees {
  let wb: XLSX.WorkBook;
  try {
    // cellFormula: false → on ignore les formules ; seules les valeurs saisies (et en cache) sont lues.
    wb = XLSX.read(donnees, { type: 'array', cellFormula: false, cellHTML: false, cellStyles: false });
  } catch {
    throw new ErreurClasseur("Ce fichier n'a pas pu être lu comme un classeur Excel (.xlsx).", [
      'Il est peut-être corrompu, protégé par mot de passe, ou encore ouvert en cours d’enregistrement.',
    ]);
  }
  const ws = verifierStructure(wb);
  const { candidates, anomalies } = lireCandidates(ws);
  return { source: 'fichier', libelle, luLe: Date.now(), candidates, anomaliesLecture: anomalies };
}
