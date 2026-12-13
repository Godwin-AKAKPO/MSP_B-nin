/**
 * Synchronisation écran public ⇄ écran régie (BroadcastChannel, même navigateur, même origine).
 * Rien ne sort de l'ordinateur.
 */
export type Commande = 'suivant' | 'precedent' | 'suspense-debut' | 'suspense-fin' | 'recommencer' | 'generique' | 'quitter';

export interface EtapeResume {
  libelle: string;
  detail: string;
}

export interface EtatProjection {
  ouverte: boolean;
  repetition: boolean;
  ordre: string;
  index: number;
  etapes: EtapeResume[];
  suspense: boolean;
  donneesModifiees: boolean;
  horodatage: number;
}

export type Message =
  | { type: 'etat'; etat: EtatProjection }
  | { type: 'commande'; commande: Commande }
  | { type: 'ping' };

export const NOM_CANAL = 'mpb3-regie';

export function ouvrirCanal(surMessage: (m: Message) => void) {
  if (typeof BroadcastChannel === 'undefined') return { envoyer: () => {}, fermer: () => {} };
  const c = new BroadcastChannel(NOM_CANAL);
  c.onmessage = (e) => surMessage(e.data as Message);
  return { envoyer: (m: Message) => c.postMessage(m), fermer: () => c.close() };
}
