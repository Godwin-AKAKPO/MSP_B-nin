import { describe, expect, it } from 'vitest';
import { genererCandidatesDemo } from '../lib/demo';
import { calculerClassement } from '../lib/scoring';
import { construireSequence } from './sequence';

const liste = calculerClassement(genererCandidatesDemo()).candidates;

describe('séquence de révélation', () => {
  it('du dernier au premier : 11 candidates, duel, couronnement, palmarès', () => {
    const s = construireSequence(liste, 'dernier');
    expect(s[0].type).toBe('titre');
    const cands = s.filter((e) => e.type === 'candidate');
    expect(cands).toHaveLength(11);
    expect(s.at(-3)!.type).toBe('duel');
    expect(s.at(-2)).toMatchObject({ type: 'couronnement', gagnante: liste[0].passage, dauphine: liste[1].passage });
    expect(s.at(-1)!.type).toBe('palmares');
  });
  it('du premier au dernier : la 1re est couronnée en premier', () => {
    const s = construireSequence(liste, 'premier');
    expect(s[1]).toMatchObject({ type: 'candidate', passage: liste[0].passage, couronne: true });
    expect(s).toHaveLength(15);
  });
  it('exclut les candidates en attente', () => {
    const avec = liste.map((r, i) => (i === 12 ? { ...r, rang: null } : r));
    expect(construireSequence(avec, 'premier').filter((e) => e.type === 'candidate')).toHaveLength(12);
  });
});
