/** Formats français : virgule décimale, espace fine pour les milliers, chiffres tabulaires côté CSS. */
const nf2 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfVar = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/** 141,70 — deux décimales fixes (moyennes, totaux). */
export const fmt2 = (x: number | null | undefined, vide = '—') => (x === null || x === undefined ? vide : nf2.format(x));
/** 12,5 / 20 — décimales seulement si nécessaires (notes saisies). */
export const fmtNote = (x: number | null | undefined, vide = '—') => (x === null || x === undefined ? vide : nfVar.format(x));
/** Écart signé : « −3,25 » (vrai signe moins typographique). */
export const fmtEcart = (x: number | null) => (x === null ? '—' : x === 0 ? '0,00' : `${x < 0 ? '−' : '+'}${nf2.format(Math.abs(x))}`);
/** « 1re », « 2e »… */
export const ordinal = (n: number) => (n === 1 ? '1re' : `${n}e`);
export const heure = (ms: number) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
