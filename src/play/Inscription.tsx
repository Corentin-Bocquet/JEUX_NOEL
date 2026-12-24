import { ArrowLeft, DiceFive } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { appeler } from '../lib/etat'
import { monCode, monPrenom, noterCode } from '../lib/outils'
import { Bouton, Entree, Neige } from '../ui/base'
import { Avatar, hasard } from '../ui/Avatar'
import { useDes } from './des'
import { Pepin } from '../ui/Pepin'

function Code({ v, changer, valider, erreur }: { v: string; changer: (v: string) => void; valider?: () => void; erreur?: boolean }) {
  const r = useRef<HTMLInputElement>(null)
  return (
    <div className="relative mx-auto w-fit" onClick={() => r.current?.focus()}>
      <div className="flex gap-3" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`grid h-18 w-15 place-items-center rounded-2xl border-[3px] text-4xl font-black ${erreur ? 'border-rouge bg-rouge-c' : v.length === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-fond'}`}>{v[i] ?? ''}</span>
        ))}
      </div>
      <input ref={r} aria-label="Code" className="absolute inset-0 opacity-0" inputMode="numeric" autoComplete="off" autoFocus maxLength={4} value={v} data-pose
        onChange={(e) => changer(e.target.value.replace(/\D/g, '').slice(0, 4))} onKeyDown={(e) => e.key === 'Enter' && valider?.()} />
    </div>
  )
}

// Le code n'est jamais demandé à l'arrivée : l'appli le choisit, puis l'affiche dans « Moi ».
const tirerCode = () => String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000))

export function Inscription() {
  const calme = useReducedMotion()
  const [retour, setRetour] = useState<null | 'demande' | 'pris'>(null)
  const [prenom, setPrenom] = useState(monPrenom)
  const [auto, setAuto] = useState(() => !!monCode() && !!monPrenom())
  const [avatar, setAvatar] = useState(hasard)
  const [lancers, setLancers] = useState(0)
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [attente, setAttente] = useState(false)
  const nom = prenom.trim()

  const entrer = async () => {
    if (attente || !nom) return
    setAttente(true)
    setErreur('')
    const neuf = tirerCode()
    noterCode(neuf)
    const r = await appeler('jn_rejoindre', { p_prenom: prenom, p_avatar: { ...avatar, e: 1 }, p_code: neuf })
    setAttente(false)
    if (r.ok) return
    if (r.erreur === 'deja_pris') { noterCode(null); setCode(''); setRetour('pris') } else setErreur(r.erreur ?? 'Réessaie.')
  }
  const retrouver = async (c = code) => {
    if (attente || c.length !== 4 || !nom) return
    setAttente(true)
    setErreur('')
    const r = await appeler('jn_retrouver', { p_prenom: prenom, p_code: c })
    setAttente(false)
    if (r.ok) noterCode(c)
    else { setCode(''); setErreur(r.erreur ?? 'Réessaie.') }
  }
  // Session perdue sur le même téléphone : l'appli se reconnecte seule. Un seul essai, puis l'accueil normal.
  const tente = useRef(false)
  useEffect(() => {
    if (!auto || tente.current) return
    tente.current = true
    void appeler('jn_retrouver', { p_prenom: monPrenom(), p_code: monCode() }).then((r) => {
      if (r.ok) return
      if (r.erreur === 'Prénom ou code incorrect.') noterCode(null)
      setAuto(false)
    })
  }, [auto])
  const { montre, lancer, roule } = useDes((x) => { setAvatar(x); setLancers((v) => v + 1) })

  if (auto) return <div className="grid min-h-dvh place-items-center"><Pepin humeur="dort" taille={150} /></div>
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col bg-white px-6" style={{ paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}>
      {!retour && <Neige n={14} />}
      {retour ? (
        <Entree key="retour" className="relative flex flex-1 flex-col">
          <button aria-label="Retour" className="-ml-2 grid size-12 place-items-center text-gris" onClick={() => { setErreur(''); setRetour(null) }}><ArrowLeft size={28} weight="bold" /></button>
          <div className="grid flex-1 content-center justify-items-center gap-7 py-4">
            <Pepin humeur={erreur ? 'surpris' : 'malin'} taille={Math.min(130, Math.round(innerHeight * 0.14))} />
            <h1 className="text-center text-3xl font-black">{retour === 'pris' ? `C'est toi, ${nom} ?` : 'Retrouver mon profil'}</h1>
            {retour === 'demande' && <input className="champ text-center text-2xl!" placeholder="Ton prénom" aria-label="Ton prénom" value={prenom} maxLength={14} onChange={(e) => setPrenom(e.target.value)} />}
            <div className="grid gap-3"><span className="text-center text-xl font-black text-gris">Ton code</span>
              <Code v={code} changer={(v) => { setErreur(''); setCode(v); if (v.length === 4) void retrouver(v) }} valider={() => void retrouver()} erreur={!!erreur && !code} /></div>
            <p role="alert" className="min-h-6 text-center text-lg font-extrabold text-rouge-t">{erreur}</p>
          </div>
          <div className="grid gap-3">
            <Bouton disabled={code.length !== 4 || !nom || attente} onClick={() => void retrouver()}>{attente ? 'Un instant' : 'Me revoilà'}</Bouton>
            {retour === 'pris' && <Bouton ton="blanc" onClick={() => { setPrenom(''); setErreur(''); setRetour(null) }}>Choisir un autre prénom</Bouton>}
          </div>
        </Entree>
      ) : (
        <form className="relative flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); void entrer() }}>
          <div className="grid flex-1 content-center justify-items-center gap-8 py-4">
            <h1 className="text-center text-[38px] leading-none font-black">Les jeux de Noël</h1>
            <button type="button" aria-label="Changer d'avatar" onClick={lancer} className="relative rounded-full">
              <motion.span key={lancers} className="block" initial={lancers ? { transform: calme ? 'none' : 'scale(0.86) rotate(-10deg)' } : false} animate={{ transform: 'scale(1) rotate(0deg)' }} transition={{ type: 'spring', duration: 0.45, bounce: 0.4 }}><Avatar a={montre ?? avatar} taille={184} /></motion.span>
              <span className="absolute -right-1 bottom-1 grid size-14 place-items-center rounded-2xl border-4 border-white bg-violet-f text-white" data-pose><DiceFive size={32} weight="fill" className={roule ? 'de-roule' : ''} /></span>
            </button>
            <input className="champ py-[18px]! text-center text-[26px]!" placeholder="Ton prénom" aria-label="Ton prénom" value={prenom} maxLength={14} autoComplete="given-name" autoCapitalize="words" enterKeyHint="go" onChange={(e) => { setErreur(''); setPrenom(e.target.value) }} />
            {erreur && <p role="alert" className="text-center text-lg font-extrabold text-rouge-t">{erreur}</p>}
          </div>
          <div className="grid gap-3">
            <Bouton type="submit" className="min-h-[72px]! text-[24px]!" disabled={!nom || attente}>{attente ? 'Un instant' : 'Jouer'}</Bouton>
            <button type="button" className="min-h-12 text-[17px] font-extrabold text-bleu-t" onClick={() => { setErreur(''); setCode(''); setRetour('demande') }}>Retrouver mon profil</button>
          </div>
        </form>
      )}
    </div>
  )
}
