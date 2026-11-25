import { describe, expect, it } from 'vitest';
import { EPREUVES, POSTES_COMITE } from './bareme';
import { genererCandidatesDemo } from './demo';
import { calculerClassement } from './scoring';

describe('données fictives', () => {
  const brutes = genererCandidatesDemo();
  const c = calculerClassement(brutes);

  it('13 candidates anonymes, N° 1 à 13, déterministes', () => {
    expect(brutes.map((b) => b.passage)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(brutes.every((b) => b.nom.startsWith('Candidate '))).toBe(true);
    expect(genererCandidatesDemo()).toEqual(brutes);
  });
  it('respectent les barèmes', () => {
    expect(c.anomalies).toEqual([]);
    for (const b of brutes) {
      for (const p of POSTES_COMITE) expect(b.comite[p.cle]!).toBeLessThanOrEqual(p.max);
      for (const j of b.jures) for (const e of EPREUVES) if (j[e.cle] !== null) expect(j[e.cle]!).toBeLessThanOrEqual(e.max);
    }
  });
  it('contiennent un juré absent, un juré incomplet, une égalité et un nom long', () => {
    const r = (p: number) => c.candidates.find((x) => x.passage === p)!;
    expect(r(5).jures[2].statut).toBe('absent');
    expect(r(8).jures[1].statut).toBe('incomplet');
    expect(r(6).exAequo && r(11).exAequo).toBe(true);
    expect(r(6).rang! + 1).toBe(r(11).rang);
    expect(r(13).nom.length).toBeGreaterThan(40);
    expect(c.candidates.every((x) => x.rang !== null)).toBe(true);
  });
  it('podium distinct (pas d’égalité sur les 3 premières places)', () => {
    expect(c.candidates.slice(0, 3).some((x) => x.exAequo)).toBe(false);
  });
});
