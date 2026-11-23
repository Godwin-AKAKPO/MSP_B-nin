import { describe, expect, it } from 'vitest';
import { calculerClassement, calculerComite } from './scoring';
import type { CandidateBrute, NotesJure } from './types';

const jure = (danse: number | null, debat: number | null, face: number | null, conference: number | null): NotesJure => ({ danse, debat, face, conference });
const vide = () => jure(null, null, null, null);

/** Candidate de test : comité complet (20+20+4+6 = 50) et 5 jurés identiques (10+20+20+20 = 70 → 120 /200). */
function candidate(passage: number, surcharge: Partial<CandidateBrute> = {}): CandidateBrute {
  return {
    passage,
    nom: `Candidate ${passage}`,
    comite: { vote: 20, tickets: 20, challenge: 4, discipline: 6 },
    jures: Array.from({ length: 5 }, () => jure(10, 20, 20, 20)),
    ...surcharge,
  };
}

describe('comité', () => {
  it('somme les postes saisis', () => {
    expect(calculerComite({ vote: 20, tickets: null, challenge: 4, discipline: null })).toBe(24);
  });
  it('est vide si aucun poste saisi', () => {
    expect(calculerComite({ vote: null, tickets: null, challenge: null, discipline: null })).toBeNull();
  });
  it('accepte 0 comme valeur saisie', () => {
    expect(calculerComite({ vote: 0, tickets: null, challenge: null, discipline: null })).toBe(0);
  });
});

describe('classement', () => {
  it('cas nominal : 5 jurés actifs, total /1000 et moyenne /200', () => {
    const [r] = calculerClassement([candidate(1)]).candidates;
    expect(r.comite).toBe(50);
    expect(r.juresActifs).toBe(5);
    expect(r.jures.every((j) => j.total === 120)).toBe(true);
    expect(r.total).toBe(600);
    expect(r.moyenne).toBe(120);
    expect(r.rang).toBe(1);
    expect(r.distinction).toBe('Miss Politique Bénin');
  });

  it('juré absent : exclu du total et de la moyenne', () => {
    const jures = Array.from({ length: 5 }, () => jure(10, 20, 20, 20));
    jures[2] = vide();
    const [r] = calculerClassement([candidate(1, { jures })]).candidates;
    expect(r.jures[2].statut).toBe('absent');
    expect(r.juresActifs).toBe(4);
    expect(r.total).toBe(480);
    expect(r.moyenne).toBe(120);
  });

  it('juré incomplet (3 notes sur 4) : inactif', () => {
    const jures = Array.from({ length: 5 }, () => jure(10, 20, 20, 20));
    jures[0] = jure(20, 35, 35, null);
    const [r] = calculerClassement([candidate(1, { jures })]).candidates;
    expect(r.jures[0].statut).toBe('incomplet');
    expect(r.jures[0].total).toBeNull();
    expect(r.juresActifs).toBe(4);
    expect(r.moyenne).toBe(120);
  });

  it('comité manquant : aucun juré actif → « En attente », non classée, en fin de liste', () => {
    const c = calculerClassement([
      candidate(1, { comite: { vote: null, tickets: null, challenge: null, discipline: null } }),
      candidate(2),
    ]);
    const attente = c.candidates[1];
    expect(attente.passage).toBe(1);
    expect(attente.jures.every((j) => j.statut === 'comite-manquant')).toBe(true);
    expect(attente.moyenne).toBeNull();
    expect(attente.rang).toBeNull();
    expect(attente.distinction).toBeNull();
    expect(c.candidates[0].rang).toBe(1);
  });

  it('aucun juré actif → En attente', () => {
    const [r] = calculerClassement([candidate(1, { jures: Array.from({ length: 5 }, vide) })]).candidates;
    expect(r.rang).toBeNull();
    expect(r.total).toBeNull();
  });

  it('égalité : départage par N° de passage croissant, mention ex-aequo', () => {
    const c = calculerClassement([candidate(7), candidate(3), candidate(5, { comite: { vote: 10, tickets: 10, challenge: 0, discipline: 0 } })]);
    expect(c.candidates.map((r) => r.passage)).toEqual([3, 7, 5]);
    expect(c.candidates.map((r) => r.rang)).toEqual([1, 2, 3]);
    expect(c.candidates.map((r) => r.exAequo)).toEqual([true, true, false]);
    expect(c.candidates.map((r) => r.distinction)).toEqual(['Miss Politique Bénin', '1ère Dauphine', '2ème Dauphine']);
    expect(c.candidates[2].ecartPremiere).toBe(-30);
  });

  it('égalité malgré les décimales (pas d’erreur de virgule flottante)', () => {
    const a = candidate(1, { comite: { vote: 0.1, tickets: 0.2, challenge: null, discipline: null } });
    const b = candidate(2, { comite: { vote: 0.3, tickets: null, challenge: null, discipline: null } });
    const c = calculerClassement([b, a]).candidates;
    expect(c[0].exAequo && c[1].exAequo).toBe(true);
    expect(c[0].passage).toBe(1);
  });

  it('moyennes par épreuve sur les jurés actifs uniquement', () => {
    const jures = [jure(20, 30, 30, 30), jure(10, 20, 20, 20), vide(), jure(5, 5, 5, null), jure(15, 25, 25, 25)];
    const [r] = calculerClassement([candidate(1, { jures })]).candidates;
    expect(r.moyennesEpreuves.danse).toBe(15);
    expect(r.moyennesEpreuves.debat).toBe(25);
  });

  it('signale une note hors barème', () => {
    const jures = Array.from({ length: 5 }, () => jure(10, 20, 20, 20));
    jures[1] = jure(25, 20, 20, 20);
    const c = calculerClassement([candidate(1, { jures })]);
    expect(c.anomalies.some((a) => a.niveau === 'erreur' && a.message.includes('Danse'))).toBe(true);
  });

  it('contrôle : écart signalé entre valeurs du fichier et recalcul, égalité Excel acceptée', () => {
    const c = calculerClassement([
      candidate(1, { fichier: { total: 600, moyenne: 120, rang: 1 } }),
      candidate(2, { fichier: { total: 600, moyenne: 120, rang: 1 } }), // RANG Excel : 1 pour les deux ex-aequo
      candidate(3, { comite: { vote: 0, tickets: 0, challenge: 0, discipline: 0 }, fichier: { total: 999, moyenne: 110, rang: 3 } }),
    ]);
    const ecarts = c.anomalies.filter((a) => a.niveau === 'avertissement');
    expect(ecarts.map((a) => a.passage)).toEqual([3, 3]);
    expect(ecarts[0].message).toContain('Moyenne');
  });
});
