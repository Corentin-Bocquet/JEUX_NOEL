import { PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import type { VueAdmin } from '../lib/types'
import { Bouton, Feuille } from '../ui/base'
import { agir } from './agir'
import { Bascule } from './Tri'

/** Une partie lancée garde ses cartes : les retouches servent à la suivante. */
export function Missions({ a, enCours }: { a: VueAdmin; enCours: boolean }) {
  const [b, setB] = useState<{ id?: number; texte: string } | null>(null)
  const [sur, setSur] = useState(false)
  const fermer = () => { setSur(false); setB(null) }
  return (
    <div className="grid gap-4">
      <Bouton petit ton="rouge" onClick={() => setB({ texte: '' })}><Plus weight="bold" />Ajouter</Bouton>
      {enCours && <p className="rounded-2xl bg-orange-c px-4 py-3 font-extrabold text-[#8A4B00]">Un Killer est en cours : les changements comptent pour le prochain.</p>}
      <div className="grid gap-2">
        {(a.missions ?? []).map((m) => (
          <div key={m.id} className="flex items-center gap-2 rounded-2xl border-2 border-trait bg-white pr-2 pl-4">
            <button className={`flex min-w-0 flex-1 items-center gap-3 py-4 text-left leading-snug ${m.actif ? '' : 'text-gris'}`} onClick={() => setB({ id: m.id, texte: m.texte })}>
              <PencilSimple weight="bold" className="shrink-0 text-gris" />{m.texte}
            </button>
            <Bascule v={m.actif} nom={`Activer la mission ${m.id}`} changer={(v) => agir('mission.actif', { id: m.id, actif: v })} />
          </div>
        ))}
      </div>
      <Feuille ouverte={!!b} fermer={fermer} titre={b?.id ? 'Modifier' : 'Nouvelle mission'}>
        {b && (
          <div className="grid gap-3">
            <textarea className="champ" rows={4} maxLength={160} aria-label="Mission" placeholder="Faire ... à ta cible" value={b.texte} onChange={(x) => setB({ ...b, texte: x.target.value })} />
            <Bouton ton="rouge" disabled={b.texte.trim().length < 3} onClick={async () => { if ((await agir('mission.sauver', { ...b })).ok) fermer() }}>Enregistrer</Bouton>
            {b.id && <Bouton ton={sur ? 'rouge' : 'blanc'} onClick={async () => { if (!sur) return setSur(true); if ((await agir('mission.supprimer', { id: b.id })).ok) fermer() }}><Trash weight="bold" />{sur ? 'Confirmer' : 'Supprimer'}</Bouton>}
          </div>
        )}
      </Feuille>
    </div>
  )
}
