import { describe, expect, it } from 'vitest';
import { genererCandidatesDemo } from '../lib/demo';
import { calculerClassement } from '../lib/scoring';
import { construireSequence } from './sequence';

const liste = calculerClassement(genererCandidatesDemo()).candidates;

describe('séquence de révélation', () => {
  it('du dernier au premier : les 13 une par une, la 1re couronnée en dernier, puis le podium', () => {
    const s = construireSequence(liste, 'dernier');
    expect(s[0].type).toBe('titre');
    const cands = s.filter((e) => e.type === 'candidate');
    expect(cands).toHaveLength(13);
    expect(s[1]).toMatchObject({ type: 'candidate', passage: liste[12].passage, couronne: false });
    expect(s.at(-2)).toMatchObject({ type: 'candidate', passage: liste[0].passage, couronne: true });
    expect(s.at(-1)!.type).toBe('palmares');
    expect(s.some((e) => (e.type as string) === 'duel')).toBe(false);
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
