import { Eye, Plus, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import type { AdminSecret, VueAdmin } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info, Plaque } from '../ui/base'
import { agir } from './agir'
import { Bascule, Tri } from './Tri'

type Brouillon = { id?: string; texte: string; auteur: string | null; prenom?: string }

export function Secrets({ a }: { a: VueAdmin }) {
  const [b, setB] = useState<Brouillon | null>(null)
  const [vus, setVus] = useState<Record<string, string>>({})
  const [sur, setSur] = useState<string | null>(null)
  const exemples = a.secrets.filter((s) => s.exemple).length
  const joues = a.secrets.filter((s) => s.joue).length
  const nom = (id: string | null) => a.joueurs.find((j) => j.id === id)?.prenom
  const voir = async (s: AdminSecret) => { const r = await agir('secret.voir', { id: s.id }); if (r.ok) setVus((v) => ({ ...v, [s.id]: String(r.texte) })) }
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-1"><h1 className="text-3xl font-black">Secrets</h1><Info texte="Prépare-les avant la soirée. L'invité retrouve son secret en tapant exactement le même prénom. Si l'auteur n'est pas là, son secret ne sort pas. Les exemples ne sortent que tant qu'il n'y a aucun vrai secret." /><span className="ml-auto"><Plaque clair="#F3E3FF" couleur="#8A3FC4">{a.secrets.filter((s) => s.actif).length}</Plaque></span></div>
      <div className="grid gap-2">
        <Bouton petit ton="violet" onClick={() => setB({ texte: '', auteur: null })}><Plus weight="bold" />Ajouter</Bouton>
        {exemples > 0 && <Bouton petit ton="blanc" onClick={() => agir('secret.exemples')}><Trash weight="bold" />Supprimer les {exemples} exemples</Bouton>}
        {joues > 0 && <Bouton petit ton="blanc" onClick={() => agir('secret.rejouer')}>{joues > 1 ? `Remettre les ${joues} déjà joués` : 'Remettre celui déjà joué'}</Bouton>}
      </div>
      <Tri<AdminSecret> items={a.secrets} cle={(s) => s.id} enregistrer={(ids) => agir('secret.ordre', { ids })} rendre={(s) => (
        <>
          <div className="min-w-0 flex-1 py-3">
            {s.texte ?? vus[s.id] ? <button className="block w-full text-left leading-snug break-words" disabled={s.envoye} onClick={() => setB({ id: s.id, texte: s.texte ?? '', auteur: s.auteur })}>{s.texte ?? vus[s.id]}</button>
              : <button className="flex min-h-11 items-center gap-2 font-extrabold text-bleu-t" onClick={() => voir(s)}><Eye weight="bold" size={22} />Masqué</button>}
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {s.exemple ? <Plaque className="text-xs!">Exemple</Plaque> : <Plaque clair="#F3E3FF" couleur="#8A3FC4" className="text-xs!">{nom(s.auteur) ?? 'Sans auteur'}</Plaque>}
              {s.joue && <Plaque className="text-xs!">Joué</Plaque>}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-center justify-center py-1 pr-1">
            <Bascule v={s.actif} nom="Activer ce secret" changer={(v) => agir('secret.actif', { id: s.id, actif: v })} />
            <button aria-label={sur === s.id ? 'Confirmer la suppression' : 'Supprimer'} className={`grid size-11 place-items-center rounded-xl ${sur === s.id ? 'bg-rouge-t text-white' : 'text-gris'}`} onBlur={() => setSur(null)} onClick={() => { if (sur === s.id) { void agir('secret.supprimer', { id: s.id }); setSur(null) } else setSur(s.id) }}><Trash size={22} weight="bold" /></button>
          </div>
        </>
      )} />
      <Feuille ouverte={!!b} fermer={() => setB(null)} titre={b?.id ? 'Modifier' : 'Nouveau secret'}>
        {b && (
          <div className="grid gap-4">
            <textarea className="champ" rows={3} maxLength={160} placeholder="J'ai déjà..." aria-label="Secret" value={b.texte} onChange={(e) => setB({ ...b, texte: e.target.value })} />
            <div className="grid grid-cols-4 gap-2">
              {a.joueurs.map((j) => (
                <button key={j.id} aria-pressed={b.auteur === j.id} onClick={() => setB({ ...b, auteur: j.id, prenom: '' })} className={`grid justify-items-center gap-1 rounded-2xl border-2 p-2 ${b.auteur === j.id ? 'border-bleu bg-bleu-c' : 'border-trait'}`}>
                  <Avatar a={j.avatar} taille={48} /><span className="w-full truncate text-center text-sm font-extrabold">{j.prenom}</span>
                </button>
              ))}
            </div>
            {!b.id && <input className="champ" placeholder="Autre prénom" aria-label="Autre prénom" maxLength={14} autoCapitalize="words" value={b.prenom ?? ''} onChange={(x) => setB({ ...b, prenom: x.target.value, auteur: null })} />}
            <Bouton ton="violet" disabled={b.texte.trim().length < 4 || !(b.auteur || b.prenom?.trim())} onClick={async () => { if ((await agir('secret.sauver', b)).ok) setB(null) }}>Enregistrer</Bouton>
          </div>
        )}
      </Feuille>
    </div>
  )
}
