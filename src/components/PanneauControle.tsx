/**
 * Panneau « Contrôle » : écarts entre les valeurs calculées par Excel (AL, AM, AN) et le recalcul,
 * notes hors barème, valeurs illisibles, jurés incomplets.
 */
import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../etat';
import type { Anomalie } from '../lib/types';

export function PanneauControle() {
  const { jeu, classement } = useApp();
  const [ouvert, setOuvert] = useState(true);
  const anomalies: Anomalie[] = [...jeu.anomaliesLecture, ...classement.anomalies];
  const avecCache = jeu.candidates.some((c) => c.fichier);
  const incomplets = classement.candidates.flatMap((r) =>
    r.jures.filter((j) => j.statut === 'incomplet').map((j) => ({ niveau: 'info' as const, passage: r.passage, message: `Jury ${j.index + 1} incomplet : non compté.` })),
  );
  const tout = [...anomalies, ...incomplets];
  const nbAlertes = anomalies.filter((a) => a.niveau !== 'info').length;
  const nom = (p?: number) => classement.candidates.find((r) => r.passage === p)?.nom;

  return (
    <section className="pas-impression rounded-2xl border border-filet bg-papier">
      <button className="flex w-full items-center gap-3 px-5 py-3.5 text-left" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}>
        <ShieldCheck size={17} className={nbAlertes ? 'text-bordeaux' : 'text-or'} />
        <span className="font-semibold">Contrôle</span>
        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold tabulaire ${nbAlertes ? 'bg-bordeaux text-white' : 'bg-or-doux text-encre'}`}>
          {nbAlertes ? `${nbAlertes} écart${nbAlertes > 1 ? 's' : ''}` : 'RAS'}
        </span>
      </button>
      {ouvert && (
        <div className="border-t border-filet px-5 pb-4 pt-3 text-[0.8rem]">
          <p className="mb-3 text-encre-douce">
            {jeu.source === 'demo'
              ? 'Données fictives : aucune valeur Excel à comparer.'
              : avecCache
                ? 'Moyennes, totaux et rangs du fichier comparés au recalcul de l’appli.'
                : 'Le fichier ne contient pas de valeurs calculées en cache (formules non recalculées) : seul le recalcul de l’appli fait foi.'}
          </p>
          {tout.length === 0 ? (
            <p className="flex items-center gap-2 text-encre">
              <CheckCircle2 size={15} className="text-or" /> Aucun écart, aucune note hors barème.
            </p>
          ) : (
            <ul className="defilement-fin max-h-64 space-y-2 overflow-y-auto pr-1">
              {tout.map((a, i) => (
                <li key={i} className="flex gap-2">
                  {a.niveau === 'info' ? (
                    <Info size={14} className="mt-0.5 shrink-0 text-encre-douce" />
                  ) : (
                    <AlertTriangle size={14} className={`mt-0.5 shrink-0 ${a.niveau === 'erreur' ? 'text-bordeaux' : 'text-or'}`} />
                  )}
                  <span>
                    {a.passage !== undefined && (
                      <b className="font-semibold">
                        N° {a.passage}
                        {nom(a.passage) ? ` · ${nom(a.passage)}` : ''} —{' '}
                      </b>
                    )}
                    {a.message}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
