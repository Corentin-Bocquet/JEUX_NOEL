import { Crosshair, Plus } from '@phosphor-icons/react'
import { useState } from 'react'
import type { Etat, VueAdmin } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info, Plaque } from '../ui/base'
import { agir } from './agir'
import { Bascule } from './Tri'

export function Joueurs({ e, a }: { e: Etat; a: VueAdmin }) {
  const [nom, setNom] = useState('')
  const [ouvert, setOuvert] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [sur, setSur] = useState<'killer' | 'retirer' | null>(null)
  const j = a.joueurs.find((x) => x.id === ouvert)
  const fermer = () => { setOuvert(null); setCode(''); setSur(null) }
  const vivant = e.killer?.statut === 'en_cours' && e.killer.joueurs.some((x) => x.id === ouvert && x.vivant)
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-1"><h1 className="text-3xl font-black">Joueurs</h1><Info texte="Tu peux réserver un prénom à l'avance pour lui attribuer un secret. L'invité le reprend en scannant. Un joueur marqué absent n'est plus attendu dans les votes." /><span className="ml-auto"><Plaque clair="#D7FFB8" couleur="#2F6B02">{a.joueurs.filter((x) => x.rejoint).length}</Plaque></span></div>
      <form className="flex gap-2" onSubmit={async (ev) => { ev.preventDefault(); if (nom.trim() && (await agir('joueur.ajouter', { prenom: nom })).ok) setNom('') }}>
        <input className="champ min-w-0 flex-1" placeholder="Prénom" aria-label="Prénom à réserver" maxLength={14} value={nom} onChange={(x) => setNom(x.target.value)} />
        <Bouton petit plein={false} type="submit" aria-label="Ajouter" disabled={!nom.trim()}><Plus size={24} weight="bold" /></Bouton>
      </form>
      <ul className="grid gap-2">
        {a.joueurs.map((x) => (
          <li key={x.id} className="flex items-center gap-3 rounded-2xl border-2 border-trait py-1.5 pr-1 pl-3">
            <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOuvert(x.id)}>
              <span style={{ opacity: x.absent || !x.rejoint ? 0.4 : 1 }}><Avatar a={x.avatar} taille={52} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-xl font-black">{x.prenom}</span>
                {!x.rejoint ? <Plaque className="text-xs!">Pas encore scanné</Plaque> : x.absent ? <Plaque className="text-xs!">Absent</Plaque> : x.vu != null && x.vu < 60 ? <Plaque clair="#D7FFB8" couleur="#2F6B02" className="text-xs!">En ligne</Plaque> : <Plaque clair="#FFEFD1" couleur="#8A4B00" className="text-xs!">Écran éteint</Plaque>}
              </span>
            </button>
            {x.rejoint && <Bascule v={!x.absent} nom={`${x.prenom} présent`} changer={(v) => agir('joueur.absent', { id: x.id, absent: !v })} />}
          </li>
        ))}
      </ul>
      <Feuille ouverte={!!j} fermer={fermer} titre={j?.prenom}>
        {j && (
          <div className="grid gap-3">
            {j.rejoint && <form className="flex gap-2" onSubmit={async (ev) => { ev.preventDefault(); if ((await agir('joueur.code', { id: j.id, code })).ok) fermer() }}>
              <input className="champ min-w-0 flex-1" placeholder="Nouveau code" aria-label="Nouveau code" inputMode="numeric" maxLength={4} value={code} onChange={(x) => setCode(x.target.value.replace(/\D/g, ''))} />
              <Bouton petit plein={false} type="submit" disabled={code.length !== 4}>Changer</Bouton>
            </form>}
            {vivant && <Bouton ton={sur === 'killer' ? 'rouge' : 'blanc'} onClick={async () => { if (sur !== 'killer') return setSur('killer'); if ((await agir('killer.retirer', { id: j.id })).ok) fermer() }}><Crosshair weight="bold" />{sur === 'killer' ? 'Confirmer' : 'Retirer du Killer'}</Bouton>}
            <Bouton ton={sur === 'retirer' ? 'rouge' : 'blanc'} onClick={async () => { if (sur !== 'retirer') return setSur('retirer'); if ((await agir('joueur.retirer', { id: j.id })).ok) fermer() }}>{sur === 'retirer' ? 'Confirmer' : 'Supprimer le joueur'}</Bouton>
          </div>
        )}
      </Feuille>
    </div>
  )
}
