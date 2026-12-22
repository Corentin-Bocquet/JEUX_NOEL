import { WifiSlash, SpeakerHigh } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { demarrer, useMagasin } from '../lib/etat'
import { adressePlay, JEUX, useEveil } from '../lib/outils'
import { activerSons, musique, sons } from '../lib/sons'
import type { Etat } from '../lib/types'
import { Congere, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Accueil, Lobby } from './Lobby'
import { Croustille } from './Croustille'
import { GrandQuiz } from './GrandQuiz'
import { Quiz } from './Quiz'
import { KillerTv, AnnonceKiller, useAnnonces } from './KillerTv'
import { MimesTv } from './MimesTv'

/** Scène fixe de 1920x1080 mise à l'échelle : même rendu quel que soit l'écran. */
function Scene({ children }: { children: ReactNode }) {
  const calc = () => Math.min(innerWidth / 1920, innerHeight / 1080)
  const [k, setK] = useState(calc)
  useEffect(() => {
    const f = () => setK(calc())
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [])
  return (
    <div className="fixed inset-0 overflow-hidden bg-white">
      <div className="absolute top-1/2 left-1/2 overflow-hidden" style={{ width: 1920, height: 1080, transform: `translate(-50%, -50%) scale(${k})` }}>{children}</div>
    </div>
  )
}

export function QrCoin({ taille = 132 }: { taille?: number }) {
  return (
    <div className="rounded-2xl border-[3px] border-trait bg-white p-2.5">
      <QRCodeSVG value={adressePlay()} size={taille} level="M" fgColor="#3C3C3C" />
    </div>
  )
}

function useSonsDePhase(e: Etat | null) {
  const avant = useRef<{ etape: string; n: number; votes: number } | null>(null)
  useEffect(() => {
    if (!e) return
    const votes = e.croustille?.votants.length ?? e.secrets?.repondu.length ?? e.quiz?.repondu.length ?? 0
    const p = avant.current
    avant.current = { etape: e.etape, n: e.joueurs.length, votes }
    if (!p) return
    if (e.joueurs.length > p.n) sons.arrivee()
    if (p.etape === e.etape) {
      if (votes > p.votes) sons.pop()
      return
    }
    const c = `${e.jeu}:${e.phase}`
    if (c === 'croustille:vote' || c === 'secrets:secret' || c === 'quiz:question') sons.question()
    else if (c === 'secrets:reponse' || c === 'quiz:reponse' || c === 'mimes:mime') sons.gong()
    else if (c === 'croustille:revelation' || c === 'secrets:classement' || c === 'quiz:classement') sons.revelation()
    else if (c === 'croustille:defense') sons.defense()
    else if (c === 'croustille:liste') sons.gong()
    else if (c === 'secrets:resultat' || c === 'quiz:resultat' || (c === 'mimes:resultat')) sons.bravo()
    else if (e.phase === 'podium' || c === 'mimes:fin' || c === 'croustille:fin') sons.fanfare()
    else if (c !== 'quiz:depart') sons.arrivee()
  }, [e])
  const attente = e?.phase === 'reponse'
  useEffect(() => { musique(attente); return () => musique(false) }, [attente])
}

export default function Tv() {
  const { etat: e, enLigne } = useMagasin()
  const [parti, setParti] = useState(false)
  const calme = useReducedMotion()
  useEffect(() => demarrer('tv'), [])
  useEveil()
  useSonsDePhase(parti ? e : null)
  const annonce = useAnnonces(parti ? e : null)

  if (!parti)
    return (
      <Scene>
        <button
          className="absolute inset-0 grid place-items-center bg-vert"
          onClick={() => {
            activerSons()
            sons.bravo()
            document.documentElement.requestFullscreen?.().catch(() => {})
            setParti(true)
          }}
        >
          <Neige n={40} />
          <span className="grid justify-items-center gap-10">
            <Pepin humeur="fete" taille={380} />
            <span className="text-[120px] leading-none font-black text-white">Les jeux de Noël</span>
            <span className="relief flex items-center gap-5 rounded-[32px] bg-white px-16 py-8 text-5xl font-black text-vert-t uppercase" style={{ ['--tranche' as string]: '#CFE8B8', ['--prof' as string]: '10px' }}>
              <SpeakerHigh weight="fill" /> Démarrer
            </span>
          </span>
          <Congere hauteur={90} />
        </button>
      </Scene>
    )

  if (!e) return <Scene><div className="grid h-full place-items-center"><Pepin humeur="dort" taille={320} /></div></Scene>

  // Une nouvelle manche ou un nouveau jeu change de décor ; les phases d'une même manche s'enchaînent sur place.
  const cle = e.jeu === 'croustille' ? `c${e.phase === 'accueil' || e.phase === 'fin' ? e.phase : e.croustille?.manche}${['liste', 'defense', 'bilan'].includes(e.phase) ? e.etape : ''}`
    : e.jeu === 'secrets' ? `s${['accueil', 'classement', 'podium'].includes(e.phase) ? e.phase : e.secrets?.manche}`
    : e.jeu === 'quiz' ? `q${['accueil', 'depart', 'classement', 'podium', 'question'].includes(e.phase) ? e.phase : e.quiz?.manche}`
    : e.jeu === 'mimes' ? `m${e.phase}${e.mimes?.tour}` : e.jeu

  return (
    <Scene>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cle} className="absolute inset-0"
          initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(40px)' }} animate={{ opacity: 1, transform: calme ? 'none' : 'translateY(0px)' }} exit={{ opacity: 0, transform: calme ? 'none' : 'translateY(-30px)' }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
          {e.jeu === 'lobby' ? <Lobby e={e} />
            : e.jeu === 'killer' ? <KillerTv e={e} />
            : e.phase === 'accueil' ? <Accueil jeu={e.jeu} />
            : e.jeu === 'croustille' ? <Croustille e={e} />
            : e.jeu === 'quiz' ? <GrandQuiz e={e} />
            : e.jeu === 'secrets' ? <Quiz e={e} />
            : <MimesTv e={e} />}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>{annonce && <AnnonceKiller key={annonce.id} a={annonce} e={e} />}</AnimatePresence>
      {!enLigne && <div className="absolute top-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-rouge px-7 py-3 text-2xl font-black text-white"><WifiSlash weight="bold" /> Reconnexion</div>}
    </Scene>
  )
}

/** En-tête commun : nom du jeu, contenu central, QR code pour les retardataires. */
export function EnTete({ e, children }: { e: Etat; children?: ReactNode }) {
  const j = e.jeu === 'lobby' ? null : JEUX[e.jeu]
  return (
    <header className="absolute inset-x-0 top-0 flex h-[190px] items-start gap-10 px-14 pt-10">
      {j && <span className="flex h-[72px] shrink-0 items-center rounded-2xl px-8 text-[34px] font-black text-white" style={{ background: j.couleur, boxShadow: `0 6px 0 ${j.tranche}` }}>{j.nom}</span>}
      <div className="flex min-w-0 flex-1 items-center gap-8 pt-1">{children}</div>
      <QrCoin taille={108} />
    </header>
  )
}
