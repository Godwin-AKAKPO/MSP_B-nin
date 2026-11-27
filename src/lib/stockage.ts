/** Petit utilitaire localStorage tolérant (navigation privée, quota…). Ne stocke jamais de notes. */
export function lire<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem(cle);
    return v === null ? defaut : (JSON.parse(v) as T);
  } catch {
    return defaut;
  }
}
export function ecrire(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible : on ignore */
  }
}
export function effacer(cle: string) {
  try {
    localStorage.removeItem(cle);
  } catch {
    /* ignore */
  }
}
