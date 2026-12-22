import { useState } from 'react'
import { appeler } from '../lib/etat'
import { monCode, noterCode, noterPrenom } from '../lib/outils'
import type { Etat, Moi } from '../lib/types'
import { Bouton, Feuille, Info } from '../ui/base'
import { MonAvatar } from './EditeurAvatar'

export function Profil({ moi }: { e: Etat; moi: Moi }) {
  const [quitter, setQuitter] = useState(false)
  const code = monCode()
  return (
    <div className="grid gap-7 p-5 pt-8">
      <div className="grid justify-items-center gap-4">
        <MonAvatar moi={moi} taille={140} />
        <h1 className="text-4xl font-black">{moi.prenom}</h1>
        {code && <div className="flex items-center gap-1 rounded-2xl bg-fond py-1 pr-1 pl-5 text-lg font-extrabold text-gris">Code de secours <b className="ml-2 text-2xl font-black text-encre tabular-nums">{code}</b><Info texte="Rien à retenir : ce téléphone te reconnaît tout seul. Ce code ne sert que si tu changes de téléphone." /></div>}
      </div>
      <button className="min-h-12 text-[17px] font-extrabold text-gris" onClick={() => setQuitter(true)}>Ce n'est pas moi</button>
      <Feuille ouverte={quitter} fermer={() => setQuitter(false)} titre={`Quitter le profil de ${moi.prenom} ?`}>
        <div className="grid gap-2">
          <Bouton ton="rouge" onClick={() => { setQuitter(false); noterCode(null); noterPrenom(''); void appeler('jn_quitter') }}>Quitter</Bouton>
          <Bouton ton="blanc" onClick={() => setQuitter(false)}>Rester</Bouton>
        </div>
      </Feuille>
    </div>
  )
}
