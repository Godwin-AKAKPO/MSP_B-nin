/**
 * Calcul du classement — module PUR (aucun effet de bord, aucun accès au DOM).
 *
 * Règles (on ne se fie jamais aux formules Excel, on recalcule depuis les notes saisies) :
 *  - comité = somme des 4 postes si au moins un est saisi, sinon vide ;
 *  - un juré est actif pour une candidate si ses 4 notes sont saisies ET si le comité n'est pas vide ;
 *    son total /200 = comité + ses 4 notes ;
 *  - total /1000 = somme des totaux actifs ; moyenne /200 = moyenne des totaux actifs ;
 *  - aucun juré actif → « En attente », non classée ;
 *  - rang par moyenne décroissante ; à égalité, départage par N° de passage croissant + mention ex-aequo ;
 *  - 1re « Miss Politique Bénin », 2e « 1ère Dauphine », 3e « 2ème Dauphine ».
 */
import { DISTINCTIONS, EPREUVES, POSTES_COMITE } from './bareme';
import { fmt2 } from './format';
import type {
  Anomalie,
  CandidateBrute,
  CleEpreuve,
  Classement,
  Distinction,
  Note,
  ResultatCandidate,
  ResultatJure,
} from './types';

/** Arrondi technique pour neutraliser les erreurs de virgule flottante (0,1 + 0,2…). */
export const arrondi = (x: number, decimales = 6): number => {
  const f = 10 ** decimales;
  return Math.round(x * f) / f;
};

const saisie = (n: Note): n is number => typeof n === 'number' && Number.isFinite(n);

/** Comité /76 : somme des postes saisis, ou null si aucun poste n'est saisi. */
export function calculerComite(c: CandidateBrute['comite']): number | null {
  const valeurs = POSTES_COMITE.map((p) => c[p.cle]).filter(saisie);
  if (valeurs.length === 0) return null;
  return arrondi(valeurs.reduce((a, b) => a + b, 0));
}

/** Résultat d'un juré pour une candidate. */
export function calculerJure(index: number, notes: CandidateBrute['jures'][number], comite: number | null): ResultatJure {
  const valeurs = EPREUVES.map((e) => notes[e.cle]);
  const nbSaisies = valeurs.filter(saisie).length;
  if (nbSaisies === 0) return { index, statut: 'absent', total: null, notes };
  if (nbSaisies < EPREUVES.length) return { index, statut: 'incomplet', total: null, notes };
  if (comite === null) return { index, statut: 'comite-manquant', total: null, notes };
  const somme = (valeurs as number[]).reduce((a, b) => a + b, 0);
  return { index, statut: 'actif', total: arrondi(comite + somme), notes };
}

/** Calcule une candidate, sans le rang (qui dépend des autres). */
export function calculerCandidate(b: CandidateBrute): ResultatCandidate {
  const comite = calculerComite(b.comite);
  const jures = b.jures.map((j, i) => calculerJure(i, j, comite));
  const actifs = jures.filter((j) => j.statut === 'actif');
  const total = actifs.length ? arrondi(actifs.reduce((a, j) => a + (j.total as number), 0)) : null;
  const moyenne = total !== null ? arrondi(total / actifs.length) : null;

  const moyennesEpreuves = {} as Record<CleEpreuve, number | null>;
  for (const e of EPREUVES) {
    moyennesEpreuves[e.cle] = actifs.length
      ? arrondi(actifs.reduce((a, j) => a + (j.notes[e.cle] as number), 0) / actifs.length)
      : null;
  }

  return {
    passage: b.passage,
    nom: b.nom,
    brute: b,
    comite,
    jures,
    juresActifs: actifs.length,
    total,
    moyenne,
    rang: null,
    exAequo: false,
    distinction: null,
    ecartPremiere: null,
    moyennesEpreuves,
  };
}

/** Comparaison des moyennes avec tolérance (deux moyennes « égales » à 1e-6 près sont ex-aequo). */
const egales = (a: number, b: number) => Math.abs(a - b) < 1e-6;

/** Contrôle des barèmes : notes négatives ou supérieures au maximum. */
function controlerBaremes(b: CandidateBrute): Anomalie[] {
  const out: Anomalie[] = [];
  for (const p of POSTES_COMITE) {
    const v = b.comite[p.cle];
    if (saisie(v) && (v < 0 || v > p.max)) {
      out.push({ niveau: 'erreur', passage: b.passage, message: `${p.libelle} = ${v} hors barème (0 à ${p.max}).` });
    }
  }
  b.jures.forEach((j, i) => {
    for (const e of EPREUVES) {
      const v = j[e.cle];
      if (saisie(v) && (v < 0 || v > e.max)) {
        out.push({ niveau: 'erreur', passage: b.passage, message: `Jury ${i + 1} · ${e.libelle} = ${v} hors barème (0 à ${e.max}).` });
      }
    }
  });
  return out;
}

/** Compare le calcul de l'appli aux valeurs en cache du fichier (AL, AM, AN) si elles existent. */
function controlerFichier(r: ResultatCandidate, groupeEgalite: number[]): Anomalie[] {
  const f = r.brute.fichier;
  if (!f) return [];
  const out: Anomalie[] = [];
  const fmt = (x: number | null) => fmt2(x, 'vide');
  // On ne compare que les valeurs effectivement présentes dans le fichier (une formule
  // non recalculée n'a pas de valeur en cache : ce n'est pas un écart).
  if (f.moyenne !== null && (r.moyenne === null || Math.abs(f.moyenne - r.moyenne) > 0.005)) {
    out.push({ niveau: 'avertissement', passage: r.passage, message: `Moyenne : fichier ${fmt(f.moyenne)}, recalcul ${fmt(r.moyenne)}.` });
  }
  if (f.total !== null && (r.total === null || Math.abs(f.total - r.total) > 0.005)) {
    out.push({ niveau: 'avertissement', passage: r.passage, message: `Total : fichier ${fmt(f.total)}, recalcul ${fmt(r.total)}.` });
  }
  // Excel (RANG) attribue le même rang aux ex-aequo : on accepte tout rang du groupe d'égalité.
  if (f.rang !== null && !groupeEgalite.includes(f.rang)) {
    out.push({ niveau: 'avertissement', passage: r.passage, message: `Rang : fichier ${f.rang}, recalcul ${r.rang ?? 'en attente'}.` });
  }
  return out;
}

/** Calcule le classement complet à partir des notes brutes. */
export function calculerClassement(brutes: CandidateBrute[]): Classement {
  const anomalies: Anomalie[] = brutes.flatMap(controlerBaremes);
  const resultats = brutes.map(calculerCandidate);

  const classees = resultats
    .filter((r) => r.moyenne !== null)
    .sort((a, b) => (egales(a.moyenne!, b.moyenne!) ? a.passage - b.passage : b.moyenne! - a.moyenne!));
  const enAttente = resultats.filter((r) => r.moyenne === null).sort((a, b) => a.passage - b.passage);

  const premiere = classees[0]?.moyenne ?? null;
  classees.forEach((r, i) => {
    r.rang = i + 1;
    r.exAequo = classees.some((o) => o !== r && egales(o.moyenne!, r.moyenne!));
    r.distinction = (DISTINCTIONS[i] as Distinction | undefined) ?? null;
    r.ecartPremiere = premiere !== null ? arrondi(r.moyenne! - premiere) : null;
  });

  for (const r of [...classees, ...enAttente]) {
    const groupe = r.rang === null ? [] : classees.filter((o) => egales(o.moyenne!, r.moyenne!)).map((o) => o.rang!);
    anomalies.push(...controlerFichier(r, groupe));
  }

  // Doublons de N° de passage : l'identifiant ne serait plus unique.
  const vus = new Set<number>();
  for (const b of brutes) {
    if (vus.has(b.passage)) anomalies.push({ niveau: 'erreur', passage: b.passage, message: `N° de passage ${b.passage} en double.` });
    vus.add(b.passage);
  }

  return { candidates: [...classees, ...enAttente], anomalies };
}
