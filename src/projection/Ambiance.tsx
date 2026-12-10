/**
 * Ambiance permanente de projection, dessinée dans un canvas 2D maison :
 *  - étoiles scintillantes en parallaxe (3 profondeurs) ;
 *  - poussière d'or qui tombe (après le couronnement) ;
 *  - explosions de particules d'or (révélations, couronnement).
 * Particules PLAFONNÉES (MAX_PARTICULES), sprite pré-rendu, résolution du canvas bornée
 * (≤ 2560 px de large même en 4K) pour tenir 60 i/s sur un portable moyen.
 * Le reste de l'ambiance (faisceaux, grain, vignettage) est en CSS : transform/opacity uniquement.
 */
import { useEffect, useRef } from 'react';

const MAX_PARTICULES = 650;
const LARGEUR_MAX_CANVAS = 2560;

interface Particule {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vie: number; // secondes restantes
  vieMax: number;
  taille: number;
  teinte: number; // 0..2 : index de sprite
  type: 'eclat' | 'poussiere';
  phase: number;
}

interface Etoile {
  x: number; // 0..1
  y: number; // 0..1
  profondeur: number; // 0.2..1
  taille: number;
  phase: number;
  freq: number;
}

/** Contrôleur partagé : les écrans de projection déclenchent les effets sans connaître le canvas. */
class ControleurAmbiance {
  particules: Particule[] = [];
  pluie = 0; // particules de poussière par seconde
  /** Rectangle de la scène 16:9 dans la fenêtre (px CSS), pour convertir les coordonnées. */
  scene = { x: 0, y: 0, l: 1920, h: 1080 };
  actif = true;

  /** Explosion de particules d'or au point (sx, sy) exprimé en coordonnées scène 1920×1080. */
  eclat(sx: number, sy: number, nombre = 120, puissance = 1) {
    if (!this.actif) return;
    const k = this.scene.l / 1920;
    const x = this.scene.x + sx * k;
    const y = this.scene.y + sy * k;
    const n = Math.min(nombre, MAX_PARTICULES - this.particules.length);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (180 + Math.random() * 820) * puissance * k;
      const vie = 1 + Math.random() * 1.6;
      this.particules.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 120 * k,
        vie,
        vieMax: vie,
        taille: (3 + Math.random() * 7) * k,
        teinte: Math.floor(Math.random() * 3),
        type: 'eclat',
        phase: Math.random() * 6,
      });
    }
  }

  /** Pluie de poussière d'or (0 = arrêt). */
  reglerPluie(parSeconde: number) {
    this.pluie = this.actif ? parSeconde : 0;
  }

  vider() {
    this.particules = [];
    this.pluie = 0;
  }
}

export const ambiance = new ControleurAmbiance();

/** Sprites lumineux pré-rendus (or chaud, or pâle, blanc doré). */
function creerSprites() {
  const couleurs = [
    ['255,214,102', '224,161,0'],
    ['255,241,199', '243,198,75'],
    ['255,255,255', '255,225,150'],
  ];
  return couleurs.map(([c1, c2]) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${c1},1)`);
    grad.addColorStop(0.25, `rgba(${c2},0.85)`);
    grad.addColorStop(0.6, `rgba(${c2},0.18)`);
    grad.addColorStop(1, `rgba(${c2},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  });
}

export function Ambiance({ sobre }: { sobre: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    ambiance.actif = !sobre;
    if (sobre) ambiance.vider();
  }, [sobre]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d', { alpha: true })!;
    const sprites = creerSprites();
    let echelle = 1;
    let L = 0;
    let H = 0;

    const redimensionner = () => {
      L = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      echelle = Math.min(window.devicePixelRatio || 1, 1.5, LARGEUR_MAX_CANVAS / L);
      canvas.width = Math.round(L * echelle);
      canvas.height = Math.round(H * echelle);
    };
    redimensionner();
    const ro = new ResizeObserver(redimensionner);
    ro.observe(canvas);

    // Étoiles : positions déterministes pour un ciel stable d'une séance à l'autre.
    let graine = 7;
    const alea = () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;
    const etoiles: Etoile[] = Array.from({ length: 140 }, () => ({
      x: alea(),
      y: alea(),
      profondeur: 0.2 + alea() * 0.8,
      taille: 0.6 + alea() * 1.8,
      phase: alea() * Math.PI * 2,
      freq: 0.4 + alea() * 1.4,
    }));

    let raf = 0;
    let precedent = performance.now();
    let reliquatPluie = 0;

    const image = (t: number) => {
      const dt = Math.min(0.05, (t - precedent) / 1000);
      precedent = t;
      ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
      ctx.clearRect(0, 0, L, H);
      if (!ambiance.actif) {
        raf = requestAnimationFrame(image);
        return;
      }
      ctx.globalCompositeOperation = 'lighter';

      // Étoiles en parallaxe : dérive horizontale lente proportionnelle à la profondeur.
      const temps = t / 1000;
      for (const e of etoiles) {
        const x = (((e.x + temps * 0.004 * e.profondeur) % 1) + 1) % 1;
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(temps * e.freq + e.phase)) * e.profondeur;
        const s = e.taille * (1 + e.profondeur) * 3;
        ctx.globalAlpha = a;
        ctx.drawImage(sprites[1], x * L - s / 2, e.y * H - s / 2, s, s);
      }

      // Pluie de poussière d'or.
      if (ambiance.pluie > 0) {
        reliquatPluie += ambiance.pluie * dt;
        const k = ambiance.scene.l / 1920;
        while (reliquatPluie >= 1 && ambiance.particules.length < MAX_PARTICULES) {
          reliquatPluie -= 1;
          const vie = 4 + Math.random() * 4;
          ambiance.particules.push({
            x: Math.random() * L,
            y: -10,
            vx: (Math.random() - 0.5) * 20 * k,
            vy: (40 + Math.random() * 70) * k,
            vie,
            vieMax: vie,
            taille: (2 + Math.random() * 5) * k,
            teinte: Math.floor(Math.random() * 3),
            type: 'poussiere',
            phase: Math.random() * 6,
          });
        }
        reliquatPluie = Math.min(reliquatPluie, 5);
      }

      // Mise à jour et dessin des particules (tableau compacté sur place, sans allocation).
      const ps = ambiance.particules;
      let n = 0;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        p.vie -= dt;
        if (p.vie <= 0 || p.y > H + 20) continue;
        if (p.type === 'eclat') {
          p.vx *= 1 - 1.6 * dt;
          p.vy = p.vy * (1 - 1.6 * dt) + 260 * dt;
        } else {
          p.vx += Math.sin(temps * 1.3 + p.phase) * 6 * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const vieRel = p.vie / p.vieMax;
        ctx.globalAlpha = p.type === 'eclat' ? Math.min(1, vieRel * 1.6) : Math.min(1, vieRel * 2) * (0.55 + 0.45 * Math.sin(temps * 4 + p.phase));
        const s = p.taille * (p.type === 'eclat' ? 0.6 + vieRel * 0.8 : 1);
        ctx.drawImage(sprites[p.teinte], p.x - s, p.y - s, s * 2, s * 2);
        ps[n++] = p;
      }
      ps.length = n;
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      raf = requestAnimationFrame(image);
    };
    raf = requestAnimationFrame(image);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ambiance.vider();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" style={{ display: sobre ? 'none' : undefined }} />;
}

/** Faisceaux lumineux lents, comme l'affiche (rotation CSS uniquement). */
export function Faisceaux({ intensite = 1 }: { intensite?: number }) {
  const faisceaux = [
    { gauche: '38%', angle: -18, duree: 19, largeur: 520, opacite: 0.34 },
    { gauche: '55%', angle: 12, duree: 25, largeur: 640, opacite: 0.28 },
    { gauche: '47%', angle: -4, duree: 31, largeur: 380, opacite: 0.22 },
  ];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: intensite, transition: 'opacity 1.2s' }}>
      {faisceaux.map((f, i) => (
        <div
          key={i}
          className="faisceau-anime absolute top-[-200px]"
          style={{
            left: f.gauche,
            width: f.largeur,
            height: '135vh',
            marginLeft: -f.largeur / 2,
            transformOrigin: '50% 0%',
            animation: `faisceau-lent ${f.duree}s ease-in-out ${-i * 7}s infinite`,
            rotate: `${f.angle}deg`,
          }}
        >
          <div
            className="h-full w-full"
            style={{
              clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)',
              filter: 'blur(28px)',
              background: `linear-gradient(180deg, rgba(255,214,120,${f.opacite}) 0%, rgba(224,161,0,${f.opacite * 0.45}) 40%, rgba(224,161,0,0) 85%)`,
              mixBlendMode: 'screen',
            }}
          />
        </div>
      ))}
    </div>
  );
}
