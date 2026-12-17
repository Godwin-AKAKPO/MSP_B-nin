/**
 * Construction de la séquence de révélation (module pur, testé).
 *  - « dernier » : du dernier au premier, une par une ; la 1re est couronnée en dernier ;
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
  | { type: 'palmares' };

export function construireSequence(classees: ResultatCandidate[], ordre: OrdreRevelation, ordrePerso: ResultatCandidate[] = []): Etape[] {
  const liste = classees.filter((r) => r.rang !== null).sort((a, b) => a.rang! - b.rang!);
  const etapes: Etape[] = [{ type: 'titre' }];
  if (liste.length === 0) return etapes;

  const base = ordre === 'perso' ? ordrePerso.filter((r) => r.rang !== null) : ordre === 'premier' ? liste : [...liste].reverse();
  for (const r of base) etapes.push({ type: 'candidate', passage: r.passage, podium: r.rang! <= 3, couronne: r.rang === 1 });
  // À la fin : le podium.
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
    case 'palmares':
      return { libelle: 'Palmarès', detail: 'Podium final' };
  }
}
