/**
 * Construction de la séquence de révélation (module pur, testé).
 *  - « dernier » : du dernier au premier ; la 3e en podium, puis le duel des deux finalistes,
 *    puis le couronnement (la 2e devient 1ère Dauphine, la 1re Miss Politique Bénin) ;
 *  - « premier » : de la 1re à la dernière (la 1re est couronnée d'emblée) ;
 *  - « perso » : l'ordre personnalisé de l'interface (la 1re est couronnée quand elle arrive).
 * Les candidates « En attente » ne sont jamais révélées.
 */
import type { ResultatCandidate } from '../lib/types';
import { fmt2, ordinal } from '../lib/format';

export type OrdreRevelation = 'dernier' | 'premier' | 'perso';

export type Etape =
  | { type: 'titre' }
  | { type: 'candidate'; passage: number; podium: boolean; couronne: boolean }
  | { type: 'duel'; passages: [number, number] }
  | { type: 'couronnement'; gagnante: number; dauphine: number }
  | { type: 'palmares' };

export function construireSequence(classees: ResultatCandidate[], ordre: OrdreRevelation, ordrePerso: ResultatCandidate[] = []): Etape[] {
  const liste = classees.filter((r) => r.rang !== null).sort((a, b) => a.rang! - b.rang!);
  const etapes: Etape[] = [{ type: 'titre' }];
  if (liste.length === 0) return etapes;

  if (ordre === 'dernier' && liste.length >= 2) {
    for (const r of [...liste].reverse()) {
      if (r.rang! <= 2) continue;
      etapes.push({ type: 'candidate', passage: r.passage, podium: r.rang === 3, couronne: false });
    }
    const [g, d] = liste;
    // Côte à côte dans l'ordre de passage, pour ne rien laisser deviner.
    const duo = [g.passage, d.passage].sort((a, b) => a - b) as [number, number];
    etapes.push({ type: 'duel', passages: duo }, { type: 'couronnement', gagnante: g.passage, dauphine: d.passage });
  } else {
    const base = ordre === 'perso' ? ordrePerso.filter((r) => r.rang !== null) : ordre === 'premier' ? liste : [...liste].reverse();
    for (const r of base) etapes.push({ type: 'candidate', passage: r.passage, podium: r.rang! <= 3, couronne: r.rang === 1 });
  }
  etapes.push({ type: 'palmares' });
  return etapes;
}

/** Résumé lisible d'une étape (pour l'écran régie). */
export function resumerEtape(e: Etape, parPassage: Map<number, ResultatCandidate>) {
  const nom = (p: number) => parPassage.get(p)?.nom ?? `N° ${p}`;
  switch (e.type) {
    case 'titre':
      return { libelle: 'Générique / titre', detail: 'Entrée : lancer le générique' };
    case 'candidate': {
      const r = parPassage.get(e.passage)!;
      return {
        libelle: `${ordinal(r.rang!)} place — ${nom(e.passage)}`,
        detail: `N° ${r.passage} · ${fmt2(r.moyenne)} /200${r.distinction ? ` · ${r.distinction}` : ''}${r.exAequo ? ' · ex-aequo' : ''}`,
      };
    }
    case 'duel':
      return { libelle: 'Duel final', detail: `${nom(e.passages[0])} et ${nom(e.passages[1])}` };
    case 'couronnement': {
      const g = parPassage.get(e.gagnante)!;
      return { libelle: `Couronnement — ${nom(e.gagnante)}`, detail: `${fmt2(g.moyenne)} /200 · 1ère Dauphine : ${nom(e.dauphine)}` };
    }
    case 'palmares':
      return { libelle: 'Palmarès', detail: 'Podium final' };
  }
}
