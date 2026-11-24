/**
 * Tests du parseur. Le classeur réel (fixtures/) est seulement LU, jamais modifié.
 * Aucune assertion ni aucun message ne contient de nom de candidate.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { ErreurClasseur, lireClasseur, NOM_FEUILLE } from './parseWorkbook';
import { calculerClassement } from './scoring';

const FIXTURE = resolve(__dirname, '../../fixtures/Notation_Miss_Politique_Benin_3.xlsx');

/** Construit un classeur synthétique conforme à la grille (en-têtes + lignes de notes). */
function classeurSynthetique(lignes: (string | number | null)[][], nomFeuille = NOM_FEUILLE, entetes?: (wsRows: unknown[][]) => void) {
  const l4: unknown[] = [];
  l4[0] = 'CANDIDATE'; l4[2] = "COMITÉ D'ORGANISATION";
  ['H', 'N', 'T', 'Z', 'AF'].forEach((c, i) => (l4[XLSX.utils.decode_col(c)] = `JURY ${i + 1}`));
  l4[XLSX.utils.decode_col('AL')] = 'RÉSULTATS';
  const bloc = ['Comité\n/76', 'Danse\n/20', 'Débat\n/35', 'Face à la\nNation\n/35', 'Conférence\n/34', 'Total\n/200'];
  const l5 = ['N°', 'Nom & Prénoms', 'Vote payant\n/32', 'Tickets\n/32', 'Challenge\nen ligne\n/5', 'Discipline\n/7', 'Comité\n/76',
    ...bloc, ...bloc, ...bloc, ...bloc, ...bloc, 'Total\n/1000', 'Moyenne\n/200', 'Rang'];
  const rows: unknown[][] = [['TITRE'], [], [], l4, l5, ...lignes];
  entetes?.(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), nomFeuille);
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
}

/** Ligne de notes : comité C..F, 5 blocs (comité formule vide, 4 notes, total vide), puis AL/AM/AN. */
function ligne(passage: number, comite: (number | string | null)[], jures: (number | string | null)[][], cache: (number | null)[] = [null, null, null]) {
  const r: (string | number | null)[] = [passage, `Test ${passage}`, ...comite, null];
  for (const j of jures) r.push(null, ...j, null);
  r.push(...cache);
  return r;
}

// Le classeur réel n'est pas versionné (noms des candidates) : test ignoré s'il est absent.
describe.skipIf(!existsSync(FIXTURE))('classeur de test (fixtures)', () => {
  it('est reconnu : 13 candidates, N° 1 à 13, noms présents', () => {
    const jeu = lireClasseur(readFileSync(FIXTURE), 'fixture.xlsx');
    expect(jeu.candidates).toHaveLength(13);
    expect(jeu.candidates.map((c) => c.passage)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(jeu.candidates.every((c) => c.nom.length > 0)).toBe(true);
    expect(jeu.anomaliesLecture).toEqual([]);
    // Le classeur fourni ne contient pas encore de notes : tout est « En attente ».
    const c = calculerClassement(jeu.candidates);
    expect(c.candidates.every((x) => x.rang === null)).toBe(true);
  });
});

describe('classeur synthétique', () => {
  const plein = [10, 20, 20, 20];
  it('lit les notes, le comité et les valeurs en cache', () => {
    const buf = classeurSynthetique([
      ligne(1, [20, 20, 4, 6], [plein, plein, plein, plein, plein], [600, 120, 1]),
      ligne(2, [20, '20,5', 4, 6], [plein, plein, [null, null, null, null], plein, [10, 20, 20, null]], [0, 0, 2]),
    ]);
    const jeu = lireClasseur(buf, 'test.xlsx');
    expect(jeu.candidates[1].comite.tickets).toBe(20.5);
    expect(jeu.candidates[0].fichier).toEqual({ total: 600, moyenne: 120, rang: 1 });
    const c = calculerClassement(jeu.candidates);
    const r2 = c.candidates.find((x) => x.passage === 2)!;
    expect(r2.juresActifs).toBe(3);
    expect(r2.moyenne).toBe(120.5);
    // Écarts détectés pour la candidate 2 (moyenne, total et rang du fichier faux).
    expect(c.anomalies.filter((a) => a.passage === 2).length).toBe(3);
  });

  it('signale une valeur illisible', () => {
    const buf = classeurSynthetique([ligne(1, [20, 'abs', 4, 6], [plein, plein, plein, plein, plein])]);
    const jeu = lireClasseur(buf, 'test.xlsx');
    expect(jeu.anomaliesLecture[0].message).toContain('D6');
    expect(jeu.candidates[0].comite.tickets).toBeNull();
  });

  it('refuse une feuille mal nommée avec un message en français', () => {
    const buf = classeurSynthetique([ligne(1, [1, 1, 1, 1], [plein, plein, plein, plein, plein])], 'Feuil1');
    expect(() => lireClasseur(buf, 't.xlsx')).toThrowError(ErreurClasseur);
    expect(() => lireClasseur(buf, 't.xlsx')).toThrowError(/Grille de Notation/);
  });

  it('refuse des en-têtes décalés et indique la cellule', () => {
    const buf = classeurSynthetique([ligne(1, [1, 1, 1, 1], [plein, plein, plein, plein, plein])], NOM_FEUILLE, (rows) => {
      rows[4][2] = 'Tickets\n/32';
    });
    try {
      lireClasseur(buf, 't.xlsx');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ErreurClasseur);
      expect((e as ErreurClasseur).details.join(' ')).toContain('C5');
    }
  });

  it('refuse un fichier qui n’est pas un classeur', () => {
    expect(() => lireClasseur(new TextEncoder().encode('pas un excel'), 'x.xlsx')).toThrowError(ErreurClasseur);
  });
});
