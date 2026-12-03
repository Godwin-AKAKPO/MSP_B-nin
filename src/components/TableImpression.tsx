/** Version imprimable du classement (visible uniquement à l'impression). */
import { useApp } from '../etat';
import { EPREUVES } from '../lib/bareme';
import { fmt2, fmtEcart, fmtNote } from '../lib/format';

export function TableImpression() {
  const { classement, jeu } = useApp();
  return (
    <div className="impression-seule">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8pt' }}>
        <div>
          <div style={{ fontSize: '8pt', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#6f6265' }}>Grande finale · Classement</div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: '20pt', fontWeight: 700, color: '#8c0223' }}>Miss Politique Bénin 3</div>
        </div>
        <div style={{ fontSize: '8pt', color: '#6f6265', textAlign: 'right' }}>
          {jeu.source === 'demo' ? 'DÉMO — données fictives' : jeu.libelle}
          <br />
          Imprimé le {new Date().toLocaleString('fr-FR')}
        </div>
      </div>
      <div className="filet-or" style={{ marginBottom: '8pt', background: '#e0a100' }} />
      <table>
        <thead>
          <tr>
            <th>Rang</th>
            <th>N°</th>
            <th className="g">Nom & Prénoms</th>
            <th className="g">Distinction</th>
            <th>Comité /76</th>
            {EPREUVES.map((e) => (
              <th key={e.cle}>
                {e.court} /{e.max}
              </th>
            ))}
            <th>Jurés</th>
            <th>Total /1000</th>
            <th>Moyenne /200</th>
            <th>Écart 1re</th>
          </tr>
        </thead>
        <tbody>
          {classement.candidates.map((r) => (
            <tr key={r.passage}>
              <td>
                {r.rang ?? '—'}
                {r.exAequo ? ' ex-aequo' : ''}
              </td>
              <td>{r.passage}</td>
              <td className="g">{r.nom}</td>
              <td className="g">{r.distinction ?? (r.rang === null ? 'En attente' : '')}</td>
              <td>{fmtNote(r.comite)}</td>
              {EPREUVES.map((e) => (
                <td key={e.cle}>{fmt2(r.moyennesEpreuves[e.cle])}</td>
              ))}
              <td>{r.juresActifs}/5</td>
              <td>{fmt2(r.total)}</td>
              <td style={{ fontWeight: 700 }}>{fmt2(r.moyenne)}</td>
              <td>{r.rang === 1 ? '—' : fmtEcart(r.ecartPremiere)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ fontSize: '7.5pt', color: '#6f6265', marginTop: '8pt' }}>
        Moyenne /200 = moyenne des totaux des jurés actifs (Comité + 4 épreuves). Épreuves : moyenne des jurés actifs. À égalité, départage par N° de passage.
      </p>
    </div>
  );
}
