import { Monitor, Trash } from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { useState } from 'react'
import { adressePlay, JEUX } from '../lib/outils'
import type { Etat, Jeu } from '../lib/types'
import { Bouton, Feuille } from '../ui/base'
import { agir } from './agir'
import { Tri } from './Tri'

export function Reglages({ e }: { e: Etat }) {
  const [code, setCode] = useState('')
  const [fait, setFait] = useState(false)
  const [etape, setEtape] = useState<null | 'choix' | 'scores' | 'soiree' | 'tout'>(null)
  const effacer = async () => { if ((await (etape === 'soiree' ? agir('soiree.nouvelle', { confirmation: 'EFFACER' }) : agir('reset', { confirmation: 'EFFACER', tout: etape === 'tout' }))).ok) setEtape(null) }
  return (
    <div className="grid gap-7">
      <h1 className="text-3xl font-black">Réglages</h1>
      <section className="grid gap-3"><h2 className="text-xl font-black">Ordre des jeux</h2>
        <Tri<Jeu> items={e.ordre} cle={(j) => j} enregistrer={(ordre) => agir('ordre_jeux', { ordre })} rendre={(j) => <div className="flex min-h-14 flex-1 items-center gap-3 text-lg font-black"><span className="size-5 rounded-md" style={{ background: JEUX[j].couleur }} />{JEUX[j].nom}</div>} />
      </section>
      <section className="grid justify-items-center gap-3 rounded-3xl border-2 border-trait p-5">
        <QRCodeSVG value={adressePlay()} size={190} level="M" />
        <a className="inline-flex min-h-11 items-center gap-2 font-extrabold text-bleu-t" href="#/tv" target="_blank" rel="noreferrer"><Monitor size={24} weight="bold" />Ouvrir l'écran télé</a>
      </section>
      <form className="grid gap-2" onSubmit={async (x) => { x.preventDefault(); if ((await agir('code', { code })).ok) { setCode(''); setFait(true) } }}>
        <h2 className="text-xl font-black">Code de l'hôte</h2>
        <div className="flex gap-2"><input className="champ min-w-0 flex-1" inputMode="numeric" autoComplete="off" aria-label="Nouveau code de l'hôte" placeholder={fait ? 'Code changé' : '6 à 12 chiffres'} maxLength={12} value={code} onChange={(x) => { setFait(false); setCode(x.target.value.replace(/\D/g, '')) }} /><Bouton petit plein={false} type="submit" disabled={code.length < 6}>Changer</Bouton></div>
      </form>
      <Bouton ton="blanc" className="text-rouge-t!" style={{ color: '#C81E1E' }} onClick={() => setEtape('choix')}><Trash weight="bold" />Tout remettre à zéro</Bouton>
      <Feuille ouverte={!!etape} fermer={() => setEtape(null)} titre={etape === 'choix' ? 'Effacer quoi ?' : 'Vraiment sûr ?'}>
        {etape === 'choix' ? (
          <div className="grid gap-2">
            <Bouton ton="blanc" onClick={() => setEtape('scores')}>Votes, scores et Killer</Bouton>
            <Bouton ton="blanc" onClick={() => setEtape('soiree')}>Nouvelle soirée, secrets gardés</Bouton>
            <Bouton ton="blanc" onClick={() => setEtape('tout')}>Tout, joueurs et secrets compris</Bouton>
          </div>
        ) : (
          <div className="grid gap-2">
            <Bouton ton="rouge" onClick={effacer}>{etape === 'tout' ? 'Effacer joueurs et secrets' : etape === 'soiree' ? 'Effacer les joueurs' : 'Effacer les parties'}</Bouton>
            <Bouton ton="blanc" onClick={() => setEtape(null)}>Annuler</Bouton>
          </div>
        )}
      </Feuille>
    </div>
  )
}
