import { PencilSimple } from '@phosphor-icons/react'
import { useState } from 'react'
import { appeler } from '../lib/etat'
import { monCode, noterCode } from '../lib/outils'
import type { AvatarT, Etat, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info } from '../ui/base'
import { EditeurAvatar } from './EditeurAvatar'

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
