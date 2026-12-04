/**
 * Son de la cérémonie (Howler.js). COUPÉ PAR DÉFAUT.
 * Aucun son n'est joué avant la première interaction de l'utilisateur (règle des navigateurs,
 * et choix explicite : `debloquer()` est appelé au premier clic/touche).
 * Fichiers dans public/sounds/ : on peut les remplacer par des versions professionnelles
 * en gardant les mêmes noms (formats .mp3 prioritaire, sinon .wav).
 */
import { Howl, Howler } from 'howler';

export type NomSon = 'roulement' | 'souffle' | 'impact' | 'applaudissements' | 'coeur';
const BOUCLES: NomSon[] = ['roulement', 'coeur'];

const sons = new Map<NomSon, Howl>();
/** Format retenu par son : .mp3 s'il existe (version professionnelle déposée), sinon .wav fourni. */
const formats = new Map<NomSon, string>();

async function detecterFormat(nom: NomSon) {
  try {
    const r = await fetch(`sounds/${nom}.mp3`, { method: 'HEAD' });
    const type = r.headers.get('content-type') ?? '';
    if (r.ok && !type.includes('text/html')) return formats.set(nom, 'mp3');
  } catch {
    /* pas de mp3 */
  }
  formats.set(nom, 'wav');
}
let debloque = false;
let muet = true;

function obtenir(nom: NomSon): Howl {
  let h = sons.get(nom);
  if (!h) {
    h = new Howl({
      src: [`sounds/${nom}.${formats.get(nom) ?? 'wav'}`],
      loop: BOUCLES.includes(nom),
      preload: true,
      html5: false,
    });
    sons.set(nom, h);
  }
  return h;
}

export const son = {
  /** À appeler sur la première interaction : précharge les sons (sans rien jouer). */
  debloquer() {
    if (debloque) return;
    debloque = true;
    const noms: NomSon[] = ['roulement', 'souffle', 'impact', 'applaudissements', 'coeur'];
    Promise.all(noms.map(detecterFormat)).then(() => noms.forEach(obtenir));
  },
  reglerMuet(m: boolean) {
    muet = m;
    Howler.mute(m);
    if (m) sons.forEach((h) => h.stop());
  },
  reglerVolume(v: number) {
    Howler.volume(Math.max(0, Math.min(1, v)));
  },
  jouer(nom: NomSon, volume = 1) {
    if (!debloque || muet) return;
    const h = obtenir(nom);
    if (BOUCLES.includes(nom) && h.playing()) return;
    const id = h.play();
    h.volume(volume, id);
    if (BOUCLES.includes(nom)) h.fade(0, volume, 250, id);
  },
  arreter(nom: NomSon, fondu = 200) {
    const h = sons.get(nom);
    if (!h || !h.playing()) return;
    h.fade(h.volume() as number, 0, fondu);
    window.setTimeout(() => h.stop(), fondu + 20);
  },
  toutArreter() {
    sons.forEach((h) => h.stop());
  },
};
