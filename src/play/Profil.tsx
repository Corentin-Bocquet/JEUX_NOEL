import { LockSimple, PencilSimple, Trash } from '@phosphor-icons/react'
import { useState } from 'react'
import { appeler } from '../lib/etat'
import { monCode, noterCode } from '../lib/outils'
import type { AvatarT, Etat, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info } from '../ui/base'
import { EditeurAvatar } from './EditeurAvatar'

export function Secrets({ moi }: { moi: Moi }) {
  // Le brouillon reste sur le téléphone tant qu'il n'est pas envoyé : une manche peut démarrer en pleine phrase.
  const cle = `jeux-noel-brouillon-${moi.id}`
  const [t, setTexte] = useState(() => { try { return localStorage.getItem(cle) ?? '' } catch { return '' } })
  const setT = (x: string) => { setTexte(x); try { if (x) localStorage.setItem(cle, x); else localStorage.removeItem(cle) } catch { /* stockage refusé */ } }
  const [erreur, setErreur] = useState('')
  const [occupe, setOccupe] = useState(false)
  const envoyer = async () => {
    setOccupe(true)
    const r = await appeler('jn_secret_envoyer', { p_texte: t })
    setOccupe(false)
    if (r.ok) setT('')
    setErreur(r.ok ? '' : (r.erreur ?? ''))
  }
  return (
    <section className="rounded-3xl border-2 border-trait bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <LockSimple size={24} weight="fill" className="text-violet-t" />
        <h2 className="flex-1 text-xl font-black">Mes secrets</h2>
        <Info texte="Ton secret sera affiché sur la télé pendant le quiz, sans ton nom. Les autres devront deviner que c'est toi. L'hôte ne le voit pas dans sa liste." />
      </div>
      <ul className="grid gap-2">
        {moi.secrets.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-2xl bg-violet-c py-1 pr-1 pl-4">
            <span className="min-w-0 flex-1 py-2 leading-snug break-words">{s.texte}</span>
            <button aria-label="Supprimer ce secret" className="grid size-11 shrink-0 place-items-center text-violet-t" onClick={() => appeler('jn_secret_retirer', { p_id: s.id })}><Trash size={22} weight="bold" /></button>
          </li>
        ))}
      </ul>
      {moi.secrets.length < 3 && (
        <div className="mt-3 grid gap-2">
          <textarea className="champ resize-none" rows={3} maxLength={160} placeholder="Une fois, j'ai..." aria-label="Mon secret" value={t} onChange={(e) => setT(e.target.value)} />
          {erreur && <p role="alert" className="font-extrabold text-rouge-t">{erreur}</p>}
          <Bouton ton="violet" disabled={t.trim().length < 4 || occupe} onClick={envoyer}>Envoyer</Bouton>
        </div>
      )}
    </section>
  )
}

export function Profil({ moi }: { e: Etat; moi: Moi }) {
  const [edition, setEdition] = useState<AvatarT | null>(null)
  const [quitter, setQuitter] = useState(false)
  const code = monCode()
  return (
    <div className="grid gap-7 p-5 pt-8">
      <div className="grid justify-items-center gap-4">
        <button className="relative" aria-label="Modifier mon avatar" onClick={() => setEdition(moi.avatar)}>
          <Avatar a={moi.avatar} taille={140} />
          <span data-pose className="absolute right-0 bottom-0 grid size-11 place-items-center rounded-full border-4 border-white bg-bleu text-white"><PencilSimple size={20} weight="fill" /></span>
        </button>
        <h1 className="text-4xl font-black">{moi.prenom}</h1>
        {code && <div className="flex items-center gap-1 rounded-2xl bg-fond py-1 pr-1 pl-5 text-lg font-extrabold text-gris">Mon code <b className="ml-2 text-2xl font-black text-encre tabular-nums">{code}</b><Info texte="Si tu changes de téléphone ou de navigateur, ton prénom et ce code te ramènent ici." /></div>}
      </div>
      <Secrets moi={moi} />
      <button className="min-h-12 text-[17px] font-extrabold text-gris" onClick={() => setQuitter(true)}>Ce n'est pas moi</button>
      <Feuille ouverte={!!edition} fermer={() => setEdition(null)} titre="Mon avatar">
        {edition && <><EditeurAvatar a={edition} changer={setEdition} /><Bouton className="mt-5" onClick={async () => { await appeler('jn_avatar', { p_avatar: edition }); setEdition(null) }}>Enregistrer</Bouton></>}
      </Feuille>
      <Feuille ouverte={quitter} fermer={() => setQuitter(false)} titre={`Quitter le profil de ${moi.prenom} ?`}>
        <div className="grid gap-2">
          <Bouton ton="rouge" onClick={() => { setQuitter(false); noterCode(null); void appeler('jn_quitter') }}>Quitter</Bouton>
          <Bouton ton="blanc" onClick={() => setQuitter(false)}>Rester</Bouton>
        </div>
      </Feuille>
    </div>
  )
}
