/**
 * État global de l'application (contexte React).
 * Les notes ne quittent jamais la mémoire du navigateur : seuls l'ordre personnalisé (N° de passage)
 * et les réglages sont gardés dans localStorage.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { jeuDemo } from './lib/demo';
import { capturerFlip } from './lib/flip';
import { ErreurClasseur, lireClasseur } from './lib/parseWorkbook';
import { calculerClassement } from './lib/scoring';
import { trier, type CleTri } from './lib/sorting';
import { son } from './lib/son';
import { ecrire, effacer, lire } from './lib/stockage';
import type { Classement, JeuDeDonnees, ResultatCandidate } from './lib/types';
import type { OrdreRevelation } from './projection/sequence';

export interface ErreurAffichee {
  message: string;
  details: string[];
}

export interface Reglages {
  sobre: boolean;
  muet: boolean;
  volume: number;
}

export interface EtatProjectionLocale {
  repetition: boolean;
  ordre: OrdreRevelation;
}

/** File System Access API (Chrome) : poignée vers le fichier suivi. */
type Poignee = FileSystemFileHandle;

interface Contexte {
  jeu: JeuDeDonnees;
  classement: Classement;
  liste: ResultatCandidate[]; // triée selon le tri courant
  erreur: ErreurAffichee | null;
  fermerErreur: () => void;
  chargerFichier: (f: File, poignee?: Poignee | null) => Promise<void>;
  revenirDemo: () => void;
  tri: CleTri;
  inverse: boolean;
  changerTri: (c: CleTri) => void;
  inverserTri: () => void;
  ordrePerso: number[];
  definirOrdrePerso: (o: number[]) => void;
  reinitialiserOrdrePerso: () => void;
  reglages: Reglages;
  changerReglages: (r: Partial<Reglages>) => void;
  selection: number | null;
  selectionner: (p: number | null) => void;
  projection: EtatProjectionLocale | null;
  ouvrirProjection: (p: EtatProjectionLocale) => void;
  fermerProjection: () => void;
  suivi: { actif: boolean; nom: string | null; erreur: string | null; poignee: Poignee | null };
  suivreFichier: () => Promise<void>;
  arreterSuivi: () => void;
  /** Incrémenté à chaque nouveau classeur chargé : déclenche l'effet « lecture cinématique ». */
  jetonLecture: number;
  /** Vrai si le navigateur supporte le suivi de fichier (Chrome / Edge). */
  suiviPossible: boolean;
}

const Ctx = createContext<Contexte | null>(null);

export const useApp = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp hors du fournisseur');
  return c;
};

const reduitParDefaut = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const cleOrdre = (source: string) => `mpb3:ordre-perso:${source}`;

export function FournisseurApp({ children }: { children: ReactNode }) {
  const [jeu, setJeu] = useState<JeuDeDonnees>(jeuDemo);
  const [erreur, setErreur] = useState<ErreurAffichee | null>(null);
  const [tri, setTri] = useState<CleTri>(() => lire<CleTri>('mpb3:tri', 'rang'));
  const [inverse, setInverse] = useState(false);
  const [ordrePerso, setOrdrePerso] = useState<number[]>(() => lire(cleOrdre('demo'), []));
  const [reglages, setReglages] = useState<Reglages>(() => ({ sobre: reduitParDefaut(), muet: true, volume: 0.8, ...lire('mpb3:reglages', {}), }));
  const [selection, setSelection] = useState<number | null>(null);
  const [projection, setProjection] = useState<EtatProjectionLocale | null>(null);
  const [suivi, setSuivi] = useState<Contexte['suivi']>({ actif: false, nom: null, erreur: null, poignee: null });
  const [jetonLecture, setJetonLecture] = useState(0);
  const derniereDate = useRef<number>(0);

  const classement = useMemo(() => calculerClassement(jeu.candidates), [jeu]);
  const liste = useMemo(() => trier(classement.candidates, tri, inverse, ordrePerso), [classement, tri, inverse, ordrePerso]);

  // Son : réglages appliqués en direct ; muet au démarrage, jamais de son avant interaction.
  useEffect(() => {
    son.reglerMuet(reglages.muet);
    son.reglerVolume(reglages.volume);
    ecrire('mpb3:reglages', { sobre: reglages.sobre, volume: reglages.volume }); // « muet » n'est pas mémorisé : coupé à chaque ouverture
  }, [reglages]);
  useEffect(() => {
    const debloquer = () => son.debloquer();
    window.addEventListener('pointerdown', debloquer, { once: true });
    window.addEventListener('keydown', debloquer, { once: true });
    return () => {
      window.removeEventListener('pointerdown', debloquer);
      window.removeEventListener('keydown', debloquer);
    };
  }, []);
  useEffect(() => ecrire('mpb3:tri', tri), [tri]);

  /** Remplace le jeu de données. Même fichier qu'avant → transition Flip ; nouveau → lecture cinématique. */
  const installerJeu = useCallback((nouveau: JeuDeDonnees, memeSource: boolean) => {
    capturerFlip();
    setJeu(nouveau);
    setOrdrePerso(lire(cleOrdre(nouveau.source), []));
    setErreur(null);
    if (!memeSource) setJetonLecture((j) => j + 1);
  }, []);

  const lireFichier = useCallback(
    async (f: File, memeSource: boolean) => {
      if (!/\.xlsx$/i.test(f.name)) {
        throw new ErreurClasseur(`« ${f.name} » n'est pas un classeur .xlsx.`, ['Déposez le fichier de notation enregistré au format Excel (.xlsx).']);
      }
      const donnees = await f.arrayBuffer();
      installerJeu(lireClasseur(donnees, f.name), memeSource);
      derniereDate.current = f.lastModified;
    },
    [installerJeu],
  );

  const signalerErreur = (e: unknown) => {
    if (e instanceof ErreurClasseur) setErreur({ message: e.message, details: e.details });
    else setErreur({ message: 'Lecture impossible du fichier.', details: [String((e as Error)?.message ?? e)] });
  };

  const chargerFichier = useCallback(
    async (f: File, poignee?: Poignee | null) => {
      try {
        await lireFichier(f, jeu.source === 'fichier' && jeu.libelle === f.name);
        if (poignee) setSuivi((s) => ({ ...s, poignee, nom: f.name, erreur: null }));
      } catch (e) {
        signalerErreur(e);
      }
    },
    [lireFichier, jeu],
  );

  // Suivi du fichier (Chrome) : relecture toutes les 5 s si la date de modification a changé. Lecture seule.
  useEffect(() => {
    if (!suivi.actif || !suivi.poignee) return;
    let annule = false;
    const tic = async () => {
      try {
        const f = await suivi.poignee!.getFile();
        if (annule || f.lastModified === derniereDate.current) return;
        await lireFichier(f, true);
        setSuivi((s) => ({ ...s, erreur: null }));
      } catch (e) {
        // Fichier en cours d'enregistrement par Excel, ou structure cassée : on garde le dernier classement valide.
        if (!annule) setSuivi((s) => ({ ...s, erreur: e instanceof ErreurClasseur ? e.message : 'Fichier momentanément illisible — nouvel essai dans 5 s.' }));
      }
    };
    const id = window.setInterval(tic, 5000);
    return () => {
      annule = true;
      window.clearInterval(id);
    };
  }, [suivi.actif, suivi.poignee, lireFichier]);

  const suiviPossible = typeof window !== 'undefined' && 'showOpenFilePicker' in window;

  const suivreFichier = useCallback(async () => {
    try {
      let poignee = suivi.poignee;
      if (!poignee) {
        const [h] = await (window as unknown as { showOpenFilePicker: (o: unknown) => Promise<FileSystemFileHandle[]> }).showOpenFilePicker({
          types: [{ description: 'Classeur Excel', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] } }],
          multiple: false,
        });
        poignee = h;
        await lireFichier(await h.getFile(), jeu.source === 'fichier' && jeu.libelle === h.name);
      }
      setSuivi({ actif: true, poignee, nom: poignee.name, erreur: null });
    } catch (e) {
      if ((e as DOMException)?.name !== 'AbortError') signalerErreur(e);
    }
  }, [suivi.poignee, lireFichier, jeu]);

  const valeur: Contexte = {
    jeu,
    classement,
    liste,
    erreur,
    fermerErreur: () => setErreur(null),
    chargerFichier,
    revenirDemo: () => {
      installerJeu(jeuDemo(), false);
      setSuivi({ actif: false, nom: null, erreur: null, poignee: null });
    },
    tri,
    inverse,
    changerTri: (c) => {
      capturerFlip();
      setTri(c);
      setInverse(false);
    },
    inverserTri: () => {
      capturerFlip();
      setInverse((v) => !v);
    },
    ordrePerso: ordrePerso.length ? ordrePerso : classement.candidates.map((r) => r.passage),
    definirOrdrePerso: (o) => {
      setOrdrePerso(o);
      ecrire(cleOrdre(jeu.source), o);
    },
    reinitialiserOrdrePerso: () => {
      capturerFlip();
      setOrdrePerso([]);
      effacer(cleOrdre(jeu.source));
    },
    reglages,
    changerReglages: (r) => setReglages((v) => ({ ...v, ...r })),
    selection,
    selectionner: setSelection,
    projection,
    ouvrirProjection: setProjection,
    fermerProjection: () => setProjection(null),
    suivi,
    suivreFichier,
    arreterSuivi: () => setSuivi((s) => ({ ...s, actif: false })),
    jetonLecture,
    suiviPossible,
  };

  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}
