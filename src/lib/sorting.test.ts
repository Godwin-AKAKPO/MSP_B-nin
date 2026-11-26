import { describe, expect, it } from 'vitest';
import { genererCandidatesDemo } from './demo';
import { calculerClassement } from './scoring';
import { appliquerOrdrePerso, trier } from './sorting';

const liste = calculerClassement(genererCandidatesDemo()).candidates;

describe('tri', () => {
  it('par rang = ordre du classement, inversable', () => {
    expect(trier(liste, 'rang', false).map((r) => r.rang)).toEqual(liste.map((r) => r.rang));
    expect(trier(liste, 'rang', true)[0].rang).toBe(13);
  });
  it('par N° de passage', () => {
    expect(trier(liste, 'passage', false).map((r) => r.passage)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
  });
  it('par juré : le juré absent/incomplet est en bas dans les deux sens', () => {
    expect(trier(liste, 'jure:2', false).at(-1)!.passage).toBe(5);
    expect(trier(liste, 'jure:2', true).at(-1)!.passage).toBe(5);
  });
  it('par épreuve : décroissant par défaut', () => {
    const t = trier(liste, 'epreuve:danse', false);
    expect(t[0].moyennesEpreuves.danse!).toBeGreaterThanOrEqual(t[1].moyennesEpreuves.danse!);
  });
  it('ordre personnalisé : conserve l’ordre et ajoute les inconnues à la fin', () => {
    const t = appliquerOrdrePerso(liste, [13, 1, 99]);
    expect(t.slice(0, 2).map((r) => r.passage)).toEqual([13, 1]);
    expect(t).toHaveLength(13);
  });
});
