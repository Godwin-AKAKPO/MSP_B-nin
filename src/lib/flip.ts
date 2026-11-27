/**
 * Réordonnancement animé (GSAP Flip).
 * Avant tout changement d'ordre (tri, mise à jour du fichier…), on appelle `capturerFlip()` :
 * l'état visuel des lignes est mémorisé, puis la liste rejoue la transition après le rendu React.
 */
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(Flip, CustomEase, SplitText);

/** Courbes maison : « gala » (départ vif, arrivée feutrée) et « impact » (arrêt sec). */
CustomEase.create('gala', 'M0,0 C0.16,0.84 0.3,1 1,1');
CustomEase.create('glisse', 'M0,0 C0.55,0 0.18,1 1,1');
CustomEase.create('impact', 'M0,0 C0.05,0.9 0.1,1.08 0.4,1.02 0.55,1 0.7,0.99 1,1');

export { gsap, Flip, SplitText };

let etatCapture: Flip.FlipState | null = null;
let dateCapture = 0;
let ordreCapture: number[] = [];

export const SELECTEUR_FLIP = '[data-flip-id]';

export function capturerFlip() {
  const cibles = document.querySelectorAll<HTMLElement>(SELECTEUR_FLIP);
  if (!cibles.length) return;
  etatCapture = Flip.getState(cibles);
  dateCapture = performance.now();
  ordreCapture = Array.from(cibles).map((el) => Number(el.dataset.flipId));
}

/** Récupère (et consomme) l'état capturé. */
export function consommerFlip() {
  // Une capture de plus de 600 ms est périmée (aucun rendu ne l'a suivie) : on l'ignore.
  const frais = performance.now() - dateCapture < 600;
  const e = { etat: frais ? etatCapture : null, ordre: frais ? ordreCapture : [] };
  etatCapture = null;
  ordreCapture = [];
  return e;
}
