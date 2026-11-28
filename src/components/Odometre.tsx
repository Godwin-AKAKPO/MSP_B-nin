/**
 * Compteur « rouleaux » : chaque chiffre est une bande 0-9 translatée verticalement (transform seul).
 * La valeur affichée est TOUJOURS la valeur exacte : seule la transition est animée.
 * Les colonnes sont indexées depuis la droite pour que la virgule reste alignée quand le nombre change de longueur.
 */
import { memo } from 'react';
import { fmt2 } from '../lib/format';

interface Props {
  valeur: number | null;
  /** Durée du roulement en ms (0 = instantané). */
  duree?: number;
  /** Décalage entre colonnes (ms) : les unités s'arrêtent en dernier, comme un compteur mécanique. */
  decalage?: number;
  format?: (v: number) => string;
  vide?: string;
  className?: string;
}

const CHIFFRES = '0123456789';

export const Odometre = memo(function Odometre({ valeur, duree = 900, decalage = 70, format = (v) => fmt2(v), vide = '—', className = '' }: Props) {
  if (valeur === null) return <span className={className}>{vide}</span>;
  const texte = format(valeur);
  const caracteres = [...texte];
  const n = caracteres.length;
  return (
    <span className={`odo ${className}`} aria-label={texte} role="text">
      {caracteres.map((ch, i) => {
        const depuisDroite = n - 1 - i;
        if (!CHIFFRES.includes(ch)) {
          return (
            <span key={`s${depuisDroite}`} aria-hidden className="odo-col" style={{ width: ch === ',' ? '0.28em' : ch === '\u202f' || ch === ' ' ? '0.2em' : undefined }}>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        return (
          <span key={`d${depuisDroite}`} aria-hidden className="odo-col" style={{ width: '0.62em' }}>
            <span
              className="odo-bande"
              style={{
                transform: `translateY(${-d * 10}%)`,
                transitionDuration: `${duree}ms`,
                transitionDelay: duree ? `${(decalage * i) / 2}ms` : '0ms',
              }}
            >
              {[...CHIFFRES].map((c) => (
                <span key={c}>{c}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
});
