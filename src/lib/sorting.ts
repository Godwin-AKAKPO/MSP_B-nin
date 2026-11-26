/**
 * Tri du classement selon un critère choisi (menu « Classer dans l'ordre voulu »).
 * Les candidates sans valeur pour le critère (ex. « En attente ») restent toujours en bas.
 */
import { EPREUVES, NB_JURES, POSTES_COMITE } from './bareme';
import type { ResultatCandidate } from './types';

export type CleTri =
  | 'rang'
  | 'moyenne'
  | 'total'
  | 'passage'
  | 'nom'
  | `epreuve:${string}`
  | `comite:${string}`
  | `jure:${number}`
  | 'perso';

export interface OptionTri {
  cle: CleTri;
  libelle: string;
  groupe: string;
  /** Sens naturel : vrai = décroissant (scores), faux = croissant (rang, N°, nom). */
  decroissant: boolean;
}

export const OPTIONS_TRI: OptionTri[] = [
  { cle: 'rang', libelle: 'Rang', groupe: 'Classement', decroissant: false },
  { cle: 'moyenne', libelle: 'Moyenne /200', groupe: 'Classement', decroissant: true },
  { cle: 'total', libelle: 'Total /1000', groupe: 'Classement', decroissant: true },
  { cle: 'passage', libelle: 'N° de passage', groupe: 'Classement', decroissant: false },
  { cle: 'nom', libelle: 'Nom (A → Z)', groupe: 'Classement', decroissant: false },
  ...EPREUVES.map((e) => ({ cle: `epreuve:${e.cle}` as CleTri, libelle: `${e.libelle} /${e.max}`, groupe: 'Épreuves (moyenne des jurés)', decroissant: true })),
  { cle: 'comite:total', libelle: 'Comité /76', groupe: "Comité d'organisation", decroissant: true },
  ...POSTES_COMITE.map((p) => ({ cle: `comite:${p.cle}` as CleTri, libelle: `${p.libelle} /${p.max}`, groupe: "Comité d'organisation", decroissant: true })),
  ...Array.from({ length: NB_JURES }, (_, i) => ({ cle: `jure:${i}` as CleTri, libelle: `Total Jury ${i + 1} /200`, groupe: 'Par juré', decroissant: true })),
  { cle: 'perso', libelle: 'Ordre personnalisé', groupe: 'Manuel', decroissant: false },
];

/** Valeur d'une candidate pour un critère (null = pas de valeur). */
export function valeurTri(r: ResultatCandidate, cle: CleTri): number | string | null {
  if (cle === 'rang') return r.rang;
  if (cle === 'moyenne') return r.moyenne;
  if (cle === 'total') return r.total;
  if (cle === 'passage') return r.passage;
  if (cle === 'nom') return r.nom;
  const [type, sous] = cle.split(':');
  if (type === 'epreuve') return r.moyennesEpreuves[sous as keyof typeof r.moyennesEpreuves] ?? null;
  if (type === 'comite') return sous === 'total' ? r.comite : (r.brute.comite[sous as keyof typeof r.brute.comite] ?? null);
  if (type === 'jure') return r.jures[Number(sous)]?.total ?? null;
  return null;
}

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });

/**
 * Trie une copie de la liste. `inverse` inverse le sens naturel du critère.
 * Départage stable : rang puis N° de passage.
 */
export function trier(liste: ResultatCandidate[], cle: CleTri, inverse: boolean, ordrePerso: number[] = []): ResultatCandidate[] {
  if (cle === 'perso') return appliquerOrdrePerso(liste, ordrePerso);
  const opt = OPTIONS_TRI.find((o) => o.cle === cle);
  const desc = (opt?.decroissant ?? false) !== inverse;
  return [...liste].sort((a, b) => {
    const va = valeurTri(a, cle);
    const vb = valeurTri(b, cle);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    let d = 0;
    if (typeof va === 'string' && typeof vb === 'string') d = collator.compare(va, vb);
    else if (typeof va === 'number' && typeof vb === 'number') d = Math.abs(va - vb) < 1e-9 ? 0 : va - vb;
    if (d !== 0) return desc ? -d : d;
    return (a.rang ?? 999) - (b.rang ?? 999) || a.passage - b.passage;
  });
}

/** Applique un ordre manuel (liste de N° de passage) ; les nouvelles candidates sont ajoutées à la fin, par rang. */
export function appliquerOrdrePerso(liste: ResultatCandidate[], ordre: number[]): ResultatCandidate[] {
  const parPassage = new Map(liste.map((r) => [r.passage, r]));
  const out: ResultatCandidate[] = [];
  for (const p of ordre) {
    const r = parPassage.get(p);
    if (r) {
      out.push(r);
      parPassage.delete(p);
    }
  }
  return out.concat([...parPassage.values()]);
}
