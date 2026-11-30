/**
 * Liste complète du classement.
 *  - Réordonnancement animé par GSAP Flip (tri, mise à jour du fichier) avec légère traînée de flou ;
 *  - éclat doré bref sur toute candidate qui monte ;
 *  - mode « Ordre personnalisé » : glisser-déposer @dnd-kit (souris, tactile et clavier).
 */
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../etat';
import { consommerFlip, Flip, gsap, SELECTEUR_FLIP } from '../lib/flip';
import type { ResultatCandidate } from '../lib/types';
import { LigneCandidate } from './LigneCandidate';

function LigneTriable({ r, position, monte, onOuvrir, sobre }: { r: ResultatCandidate; position: number; monte: number; onOuvrir: () => void; sobre: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: r.passage });
  return (
    <li data-flip-id={r.passage} className="relative rounded-xl">
      <div key={monte} className={`relative rounded-xl ${monte ? 'eclat-or' : ''}`}>
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
        className={`rounded-xl ${isDragging ? 'bg-papier shadow-[0_14px_30px_-18px_rgba(46,35,38,.5)] ring-1 ring-or/60' : ''}`}
      >
        <LigneCandidate r={r} position={position} onOuvrir={onOuvrir} poignee={{ ...attributes, ...listeners }} sobre={sobre} />
      </div>
      </div>
    </li>
  );
}

export function ListeClassement() {
  const { liste, tri, selectionner, definirOrdrePerso, reglages, jetonLecture } = useApp();
  const conteneur = useRef<HTMLOListElement>(null);
  const [montees, setMontees] = useState<Map<number, number>>(new Map());
  const perso = tri === 'perso';
  const sobre = reglages.sobre;
  const signature = liste.map((r) => r.passage).join(',');

  // Transition Flip après chaque changement d'ordre.
  useLayoutEffect(() => {
    const { etat, ordre } = consommerFlip();
    if (!etat || !conteneur.current) return;
    const nouvelOrdre = liste.map((r) => r.passage);
    // Candidates qui montent : éclat doré.
    const ancien = new Map(ordre.map((p, i) => [p, i]));
    const montantes = nouvelOrdre.filter((p, i) => ancien.has(p) && ancien.get(p)! > i);
    if (montantes.length) {
      const t = Date.now();
      setMontees(new Map(montantes.map((p) => [p, t])));
    }
    if (sobre) return;
    const cibles = conteneur.current.querySelectorAll<HTMLElement>(SELECTEUR_FLIP);
    Flip.from(etat, {
      targets: cibles,
      duration: 0.75,
      ease: 'glisse',
      stagger: 0.018,
      onStart() {
        // Traînée de flou sur les lignes qui bougent réellement.
        const bougent = Array.from(cibles).filter((el) => ancien.get(Number(el.dataset.flipId)) !== nouvelOrdre.indexOf(Number(el.dataset.flipId)));
        gsap.fromTo(bougent, { filter: 'blur(0px)' }, { filter: 'blur(1.4px)', duration: 0.22, yoyo: true, repeat: 1, ease: 'sine.inOut', clearProps: 'filter' });
      },
      onComplete: () => gsap.set(cibles, { clearProps: 'transform' }),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, liste]);

  // Nouveau classeur : le classement se forme en cascade.
  useLayoutEffect(() => {
    if (!jetonLecture || !conteneur.current || sobre) return;
    const lignes = conteneur.current.querySelectorAll(SELECTEUR_FLIP);
    gsap.fromTo(lignes, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.5, ease: 'gala', stagger: 0.035, delay: 0.15, clearProps: 'opacity,transform' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jetonLecture]);

  const capteurs = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const finGlisse = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const ids = liste.map((r) => r.passage);
    const de = ids.indexOf(Number(e.active.id));
    const vers = ids.indexOf(Number(e.over.id));
    definirOrdrePerso(arrayMove(ids, de, vers));
    if (vers < de) setMontees(new Map([[Number(e.active.id), Date.now()]]));
  };

  const lignes = liste.map((r, i) =>
    perso ? (
      <LigneTriable key={r.passage} r={r} position={i + 1} monte={montees.get(r.passage) ?? 0} onOuvrir={() => selectionner(r.passage)} sobre={sobre} />
    ) : (
      <li key={r.passage} data-flip-id={r.passage} className="relative rounded-xl">
        {/* Le div clé force le redémarrage de l'éclat doré à chaque montée. */}
        <div key={montees.get(r.passage) ?? 0} className={`relative rounded-xl ${montees.has(r.passage) ? 'eclat-or' : ''}`}>
          <LigneCandidate r={r} position={i + 1} onOuvrir={() => selectionner(r.passage)} sobre={sobre} />
        </div>
      </li>
    ),
  );

  return perso ? (
    <DndContext
      sensors={capteurs}
      collisionDetection={closestCenter}
      onDragEnd={finGlisse}
      accessibility={{
        screenReaderInstructions: { draggable: 'Espace pour saisir la ligne, flèches pour la déplacer, Espace pour la poser, Échap pour annuler.' },
      }}
    >
      <SortableContext items={liste.map((r) => r.passage)} strategy={verticalListSortingStrategy}>
        <ol ref={conteneur} className="divide-y divide-filet/60">
          {lignes}
        </ol>
      </SortableContext>
    </DndContext>
  ) : (
    <ol ref={conteneur} className="divide-y divide-filet/60">
      {lignes}
    </ol>
  );
}
