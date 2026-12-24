import { GameController, GearSix, ListChecks, LockSimple, UsersThree, WifiSlash } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { appeler, demarrer, useMagasin } from '../lib/etat'
import { useEveil } from '../lib/outils'
import { Bouton } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Joueurs } from './Joueurs'
import { Questions } from './Questions'
import { Reglages } from './Reglages'
import { Secrets } from './Secrets'
import { Telecommande } from './Telecommande'
import { Bulle } from './agir'

const ONGLETS = [
  { id: 'jeu', nom: 'Jeu', I: GameController },
  { id: 'joueurs', nom: 'Joueurs', I: UsersThree },
  { id: 'questions', nom: 'Questions', I: ListChecks },
  { id: 'secrets', nom: 'Secrets', I: LockSimple },
  { id: 'reglages', nom: 'Réglages', I: GearSix },
] as const

function Porte() {
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [att, setAtt] = useState(false)
  return (
    <form className="mx-auto grid min-h-dvh max-w-sm content-center justify-items-center gap-6 p-6" onSubmit={async (ev) => {
      ev.preventDefault()
      if (att || code.length < 6) return
      setAtt(true)
      const r = await appeler('jn_admin_entrer', { p_code: code })
      setAtt(false)
      if (!r.ok) { setErreur(r.erreur ?? ''); setCode('') }
    }}>
      <Pepin humeur={erreur ? 'surpris' : 'malin'} taille={150} />
      <h1 className="text-3xl font-black">Télécommande</h1>
      <input className="champ text-center text-3xl! tracking-[0.3em]" aria-label="Code de l'hôte" placeholder="Code" inputMode="numeric" autoComplete="off" type="password" maxLength={12} autoFocus value={code}
        onChange={(e) => { setErreur(''); setCode(e.target.value.replace(/\D/g, '')) }} />
      <p role="alert" className="min-h-6 font-extrabold text-rouge-t">{erreur}</p>
      <Bouton type="submit" disabled={code.length < 6 || att}>Entrer</Bouton>
    </form>
  )
}

export default function Admin() {
  const { etat: e, enLigne } = useMagasin()
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]['id']>(location.hash.endsWith('/missions') ? 'questions' : 'jeu')
  useEffect(() => demarrer('admin'), [])
  useEveil()
  if (!e) return <div className="grid min-h-dvh place-items-center"><Pepin humeur="dort" taille={150} /></div>
  if (!e.est_admin || !e.admin) return <Porte />
  const a = e.admin
  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col overflow-hidden bg-white">
      {!enLigne && <div className="flex shrink-0 items-center justify-center gap-2 bg-rouge-t py-2 text-sm font-extrabold text-white" style={{ paddingTop: 'calc(8px + env(safe-area-inset-top, 0px))' }}><WifiSlash weight="bold" /> Reconnexion</div>}
      <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-4" style={{ paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))' }}>
        {onglet === 'jeu' ? <Telecommande e={e} a={a} /> : onglet === 'joueurs' ? <Joueurs e={e} a={a} /> : onglet === 'questions' ? <Questions e={e} a={a} /> : onglet === 'secrets' ? <Secrets a={a} /> : <Reglages e={e} />}
      </main>
      <Bulle />
      <nav className="flex shrink-0 gap-1 border-t-2 border-trait px-2 pt-2" style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))' }}>
        {ONGLETS.map(({ id, nom, I }) => (
          <button key={id} onClick={() => setOnglet(id)} aria-current={onglet === id ? 'page' : undefined} className={`relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-2xl border-2 text-[12px] font-extrabold ${onglet === id ? 'border-[#84D8FF] bg-bleu-c text-bleu-t' : 'border-transparent text-gris'}`}>
            <I size={25} weight={onglet === id ? 'fill' : 'bold'} />{nom}
            {id === 'jeu' && a.demandes.length > 0 && onglet !== 'jeu' && <span className="absolute top-1 right-3 size-3 rounded-full border-2 border-white bg-rouge" />}
          </button>
        ))}
      </nav>
    </div>
  )
}
