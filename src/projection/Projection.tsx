/**
 * Mode Projection : plein écran 16:9, fond bordeaux profond vers le noir (comme l'affiche).
 * La scène est composée en 1920×1080 puis mise à l'échelle (transform) pour remplir l'écran,
 * en 1080p comme en 4K.
 *
 * Touches : Entrée générique · Espace / → / PageDown suivant · ← / PageUp précédent ·
 * S (maintenue) suspense · R recommencer · F plein écran · Échap quitter.
 * Écran régie : commandes et état synchronisés par BroadcastChannel.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../etat';
import { genererCandidatesDemo } from '../lib/demo';
import { calculerClassement } from '../lib/scoring';
import { appliquerOrdrePerso } from '../lib/sorting';
import { ouvrirCanal, type Commande, type EtatProjection } from '../lib/canal';
import { prechargerImage, prechargerPolicesProjection } from '../lib/polices';
import { son } from '../lib/son';
import type { ResultatCandidate } from '../lib/types';
import { Ambiance, ambiance, Faisceaux } from './Ambiance';
import { EcranCandidate } from './EcranCandidate';
import { EcranPalmares } from './EcranFinale';
import { Generique } from './Generique';
import { construireSequence, resumerEtape, type Etape } from './sequence';

const L = 1920;
const H = 1080;

/** Signature d'un classement, pour détecter une mise à jour du fichier pendant la projection. */
const signature = (c: ResultatCandidate[]) => c.map((r) => `${r.passage}:${r.moyenne}`).join('|');

export default function Projection() {
  const app = useApp();
  const { projection, reglages, fermerProjection } = app;
  const sobre = reglages.sobre;
  const repetition = projection!.repetition;
  const ordre = projection!.ordre;

  // Instantané des données au lancement : un classeur mis à jour pendant le spectacle ne bouscule
  // pas l'écran public ; la régie signale la mise à jour (R pour recommencer avec les nouvelles données).
  const prendreInstantane = useCallback(() => {
    const candidates = repetition ? calculerClassement(genererCandidatesDemo()).candidates : app.classement.candidates;
    const perso = repetition ? candidates : appliquerOrdrePerso(candidates, app.ordrePerso);
    return { candidates, perso };
  }, [repetition, app.classement, app.ordrePerso]);
  const [instantane, setInstantane] = useState(prendreInstantane);
  const etapes = useMemo(() => construireSequence(instantane.candidates, ordre, instantane.perso), [instantane, ordre]);
  const parPassage = useMemo(() => new Map(instantane.candidates.map((r) => [r.passage, r])), [instantane]);
  const donneesModifiees = !repetition && signature(app.classement.candidates) !== signature(instantane.candidates);

  const [index, setIndex] = useState(0);
  const [suspense, setSuspense] = useState(false);
  const [generique, setGenerique] = useState<'veille' | 'joue' | 'fini'>('veille');
  const [aide, setAide] = useState(true);
  const [echelle, setEchelle] = useState(1);
  const scene = useRef<HTMLDivElement>(null);

  // Mise à l'échelle de la scène 16:9 (d'après la taille réelle du conteneur) + coordonnées pour les particules.
  const conteneur = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = conteneur.current!;
    const ajuster = () => {
      const l = el.clientWidth;
      const h = el.clientHeight;
      const e = Math.min(l / L, h / H);
      setEchelle(e);
      ambiance.scene = { x: (l - L * e) / 2, y: (h - H * e) / 2, l: L * e, h: H * e };
    };
    ajuster();
    const ro = new ResizeObserver(ajuster);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Préchargement des polices et images de la projection.
  useEffect(() => {
    prechargerPolicesProjection();
    prechargerImage('brand/logo.png');
    prechargerImage('brand/affiche.jpg');
  }, []);

  const etape: Etape = etapes[Math.min(index, etapes.length - 1)];
  const suivante: Etape | undefined = etapes[index + 1];

  // --- Commandes ---
  const suivant = useCallback(() => {
    setAide(false);
    setSuspense(false);
    setIndex((i) => Math.min(i + 1, etapes.length - 1));
  }, [etapes.length]);
  const precedent = useCallback(() => {
    setSuspense(false);
    ambiance.reglerPluie(0);
    son.toutArreter();
    setIndex((i) => {
      if (i - 1 === 0) setGenerique('fini');
      return Math.max(0, i - 1);
    });
  }, []);
  const recommencer = useCallback(() => {
    son.toutArreter();
    ambiance.vider();
    setInstantane(prendreInstantane());
    setSuspense(false);
    setIndex(0);
    setGenerique('veille');
  }, [prendreInstantane]);
  const quitter = useCallback(() => {
    son.toutArreter();
    ambiance.vider();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    fermerProjection();
  }, [fermerProjection]);
  const lancerGenerique = useCallback(() => {
    setAide(false);
    setSuspense(false);
    setIndex(0);
    setGenerique('joue');
  }, []);
  const suspenseRef = useRef(false);
  /** Suspense : sur la candidate suivante (prévisualisation floue). */
  const debutSuspense = useCallback(() => {
    setAide(false);
    suspenseRef.current = true;
    setSuspense(true);
  }, []);
  const finSuspense = useCallback(() => {
    if (!suspenseRef.current) return;
    suspenseRef.current = false;
    setSuspense(false);
    // Relâcher S révèle la candidate.
    setIndex((i) => Math.min(i + 1, etapes.length - 1));
  }, [etapes.length]);

  const executer = useCallback(
    (c: Commande) => {
      ({
        suivant,
        precedent,
        recommencer,
        quitter,
        generique: lancerGenerique,
        'suspense-debut': debutSuspense,
        'suspense-fin': finSuspense,
      })[c]();
    },
    [suivant, precedent, recommencer, quitter, lancerGenerique, debutSuspense, finSuspense],
  );

  // Plein écran imposé, façon site d'examen : demandé à l'ouverture, et redemandé à chaque touche
  // ou clic tant que la projection n'est pas en plein écran. Un navigateur interdit d'y entrer sans
  // geste de l'utilisateur : d'où l'avertissement affiché tant que ce n'est pas le cas.
  // Échap fait sortir du plein écran (le navigateur le garantit), un second Échap quitte la projection.
  const [pleinEcran, setPleinEcran] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const entrer = () => {
      if (document.fullscreenElement || !document.fullscreenEnabled) return;
      document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
    };
    const surChangement = () => setPleinEcran(!!document.fullscreenElement);
    const surTouche = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') entrer();
    };
    entrer();
    document.addEventListener('fullscreenchange', surChangement);
    window.addEventListener('keydown', surTouche, true);
    window.addEventListener('pointerdown', entrer, true);
    return () => {
      document.removeEventListener('fullscreenchange', surChangement);
      window.removeEventListener('keydown', surTouche, true);
      window.removeEventListener('pointerdown', entrer, true);
    };
  }, []);

  // Clavier (télécommande de présentation : PageDown / PageUp).
  useEffect(() => {
    const bas = (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 's' || k === 'S') {
        e.preventDefault();
        if (!e.repeat) executer('suspense-debut');
        return;
      }
      if (e.repeat) return;
      if (k === ' ' || k === 'ArrowRight' || k === 'PageDown') executer('suivant');
      else if (k === 'ArrowLeft' || k === 'PageUp') executer('precedent');
      else if (k === 'Enter') executer('generique');
      else if (k === 'r' || k === 'R') executer('recommencer');
      else if (k === 'f' || k === 'F') {
        // Le plein écran est imposé : F sert seulement à y revenir (déjà géré par l'écouteur ci-dessus).
      } else if (k === 'Escape') executer('quitter');
      else return;
      e.preventDefault();
    };
    const haut = (e: KeyboardEvent) => {
      if (e.key === 's' || e.key === 'S') executer('suspense-fin');
    };
    window.addEventListener('keydown', bas);
    window.addEventListener('keyup', haut);
    return () => {
      window.removeEventListener('keydown', bas);
      window.removeEventListener('keyup', haut);
    };
  }, [executer]);

  // Synchronisation avec l'écran régie.
  const canal = useRef<ReturnType<typeof ouvrirCanal> | null>(null);
  const executerRef = useRef(executer);
  executerRef.current = executer;
  const etatRef = useRef<EtatProjection | null>(null);
  etatRef.current = {
    ouverte: true,
    repetition,
    ordre,
    index,
    etapes: etapes.map((e) => resumerEtape(e, parPassage)),
    suspense,
    donneesModifiees,
    horodatage: Date.now(),
  };
  useEffect(() => {
    canal.current = ouvrirCanal((m) => {
      if (m.type === 'commande') executerRef.current(m.commande);
      if (m.type === 'ping' && etatRef.current) canal.current?.envoyer({ type: 'etat', etat: { ...etatRef.current, horodatage: Date.now() } });
    });
    // Battement régulier : la régie sait que la projection est ouverte.
    const id = window.setInterval(() => etatRef.current && canal.current?.envoyer({ type: 'etat', etat: { ...etatRef.current, horodatage: Date.now() } }), 1500);
    return () => {
      window.clearInterval(id);
      canal.current?.envoyer({ type: 'etat', etat: { ...etatRef.current!, ouverte: false } });
      canal.current?.fermer();
    };
  }, []);
  useEffect(() => {
    canal.current?.envoyer({ type: 'etat', etat: etatRef.current! });
  }, [index, suspense, etapes, donneesModifiees]);

  // Arrêt des sons à la fermeture.
  useEffect(() => () => son.toutArreter(), []);

  // --- Rendu de l'étape courante ---
  const revelees = useMemo(() => {
    const out: ResultatCandidate[] = [];
    for (let i = 1; i <= index; i++) {
      const e = etapes[i];
      if (e?.type === 'candidate') out.push(parPassage.get(e.passage)!);
    }
    return out;
  }, [etapes, index, parPassage]);
  const nbCandidates = etapes.filter((e) => e.type === 'candidate').length;

  let contenu: React.ReactNode = null;
  // En suspense, on prévisualise la candidate SUIVANTE (floue).
  const enSuspenseCandidate = suspense && suivante?.type === 'candidate';
  const cible = enSuspenseCandidate ? suivante : etape;

  if (cible.type === 'titre') {
    contenu = <Generique etat={generique} sobre={sobre} onFin={() => setGenerique('fini')} />;
  } else if (cible.type === 'candidate') {
    const r = parPassage.get(cible.passage)!;
    const n = revelees.length + (enSuspenseCandidate ? 1 : 0);
    contenu = (
      <EcranCandidate
        key={`c-${r.passage}`}
        r={r}
        suspense={enSuspenseCandidate}
        couronne={cible.couronne}
        podium={cible.podium}
        revelees={enSuspenseCandidate ? revelees : revelees.filter((x) => x.passage !== r.passage).concat(r)}
        progression={`${n} / ${nbCandidates}`}
        sobre={sobre}
      />
    );
  } else if (cible.type === 'palmares') {
    const podium = instantane.candidates.filter((r) => r.rang !== null && r.rang <= 3).sort((a, b) => a.rang! - b.rang!);
    contenu = <EcranPalmares key="palmares" podium={podium} sobre={sobre} />;
  }

  const faisceaux = sobre ? 0 : cible.type === 'titre' ? (generique === 'veille' ? 0.15 : 1) : 0.55;

  return (
    <div
      ref={conteneur}
      className={`fixed inset-0 z-[80] overflow-hidden bg-black text-white ${sobre ? 'sobre' : ''}`}
      style={{ cursor: aide ? 'default' : 'none' }}
      role="application"
      aria-label="Projection du classement"
    >
      {/* Fond bordeaux profond en dégradé vers le noir, comme l'affiche */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 0%, #8c0223 0%, #5a0117 35%, #26000a 65%, #0b0003 100%), linear-gradient(#000, #000)',
        }}
      />
      <Faisceaux intensite={faisceaux} />
      <Ambiance sobre={sobre} />

      <div
        ref={scene}
        className="absolute left-1/2 top-1/2"
        style={{ width: L, height: H, marginLeft: -L / 2, marginTop: -H / 2, transform: `scale(${echelle})` }}
      >
        {contenu}
      </div>

      {/* Grain de film et vignettage */}
      {!sobre && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="grain" />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 45%, transparent 55%, rgba(0,0,0,.72) 100%)' }} />

      {!pleinEcran && document.fullscreenEnabled && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80">
          <div className="rounded-2xl border border-or/60 px-12 py-9 text-center">
            <div className="font-serif text-[34px] font-bold text-or-doux">Plein écran requis</div>
            <div className="mt-3 text-[16px] text-or-doux/75">Cliquez ou appuyez sur une touche pour revenir en plein écran.</div>
            <div className="mt-1 text-[13px] text-or-doux/50">Échap pour quitter la projection.</div>
          </div>
        </div>
      )}
      {repetition && (
        <div className="absolute right-4 top-4 rounded-full border border-or/50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.25em] text-or-doux/80">
          Répétition · données fictives
        </div>
      )}
      {aide && (
        <div className="absolute inset-x-0 bottom-5 text-center text-[12px] tracking-[0.18em] text-or-doux/45">
          ENTRÉE générique · ESPACE / → suivant · ← précédent · S maintenue suspense · R recommencer · F plein écran · ÉCHAP quitter
        </div>
      )}
    </div>
  );
}
