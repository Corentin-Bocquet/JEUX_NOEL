import { ArrowRight, Check, Crosshair, Eye, Skull, UsersThree } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ajuster, trouver } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Annonce, Etat } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Confettis, Entree, Neige } from '../ui/base'
import { Boule, Viseur } from '../ui/Boule'
import { Pepin } from '../ui/Pepin'
import { Accueil } from './Lobby'
import { EnTete } from './Tv'

export function KillerTv({ e }: { e: Etat }) {
  const k = e.killer
  if (!k) return <Accueil jeu="killer" />
  if (k.statut === 'fini' && k.recap) return <Recap e={e} />
  const vivants = k.joueurs.filter((j) => j.vivant).length
  const n = k.joueurs.length
  const rangees = n <= 6 ? 1 : n <= 16 ? 2 : 3
  const par = Math.ceil(n / rangees)
  return (
    <div className="absolute inset-0">
      <Neige n={26} />
      <EnTete e={e}><span className="flex items-center gap-4 text-[52px] font-black text-rouge-t tabular-nums"><Crosshair weight="bold" />{vivants} en jeu</span><Rappel /></EnTete>
      {Array.from({ length: rangees }, (_, r) => <Guirlande key={r} e={e} l={k.joueurs.slice(r * par, (r + 1) * par)} haut={190 + (r * 880) / rangees} h={880 / rangees} rang={r * par} />)}
    </div>
  )
}

const RAPPELS = [
  { I: Eye, t: 'Onglet Killer : garde le doigt sur ta carte' },
  { I: UsersThree, t: "Fais faire la mission à ta cible, l'air de rien" },
  { I: Check, t: "C'est fait ? Appuie sur Mission réussie" },
]

/** La partie dure toute la soirée : les règles restent à l'écran, une à la fois. */
function Rappel() {
  const calme = useReducedMotion()
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % RAPPELS.length), 6000); return () => clearInterval(t) }, [])
  const { I, t } = RAPPELS[i]
  return (
    <span className="ml-auto flex min-h-[116px] w-[840px] shrink-0 items-center overflow-hidden rounded-[30px] bg-rouge-c px-9 text-rouge-t">
      <motion.span key={i} className="flex items-center gap-7" initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(24px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
        <I size={62} weight="bold" className="shrink-0" /><span className="text-[40px] leading-[1.1] font-black" style={{ textWrap: 'balance' }}>{t}</span>
      </motion.span>
    </span>
  )
}

const LAMPES = ['#FF4B4B', '#FFC800', '#1CB0F6', '#58CC02', '#CE82FF']

/** Les joueurs sont accrochés à une guirlande : une boule intacte vit encore, une boule brisée est sortie. */
function Guirlande({ e, l, haut, h, rang }: { e: Etat; l: { id: string; vivant: boolean }[]; haut: number; h: number; rang: number }) {
  const L = 1920
  const large = (L - 200) / l.length
  const creux = Math.min(70, h * 0.16)
  const y = (x: number) => 14 + creux * 4 * (x / L) * (1 - x / L)
  const nom = h > 500 ? 46 : h > 350 ? 34 : 27
  const t = Math.min(large * 0.72, 340, (h - creux - 14 - nom - 78) / 1.2)
  return (
    <div className="absolute inset-x-0" style={{ top: haut, height: h }}>
      <svg className="absolute inset-0 overflow-visible" width={L} height={h} aria-hidden>
        <path d={`M-300 -22L0 14Q${L / 2} ${14 + creux * 2} ${L} 14L${L + 300} -22`} stroke="#2F6B02" strokeWidth="7" fill="none" />
        {Array.from({ length: 24 }, (_, i) => { const x = 40 + i * 80; return <circle key={i} className="lampe" style={{ animationDelay: `${(i % 5) * -0.5}s` }} cx={x} cy={y(x) + 9} r="10" fill={LAMPES[i % 5]} /> })}
      </svg>
      {l.map(({ id, vivant }, i) => {
        const j = trouver(e.joueurs, id)
        const x = 100 + large * (i + 0.5)
        return j && (
          <div key={id} className="absolute grid justify-items-center" style={{ left: x - large / 2, width: large, top: y(x) }}>
            <Entree i={(rang + i) % 12} y={-60} className="grid">
              <span className={`grid justify-items-center ${vivant ? 'balance' : ''}`} style={{ animationDelay: `${i * -0.7}s` }}>
              <span className="block h-[34px] w-[5px] rounded-full bg-[#C9B06A]" />
              <span className="-mt-[2px]"><Boule a={j.avatar} taille={t} cassee={!vivant} /></span>
              </span>
            </Entree>
            <span className={`leading-none font-black whitespace-nowrap ${vivant ? '' : 'text-gris line-through decoration-4'}`} style={{ marginTop: t * 0.07 + 16, fontSize: ajuster(j.prenom, large - 18, nom) }}>{j.prenom}</span>
          </div>
        )
      })}
    </div>
  )
}

function Recap({ e }: { e: Etat }) {
  const k = e.killer!
  const g = trouver(e.joueurs, k.gagnant)
  const r = k.recap!.slice(-9)
  const t = Math.min(76, 1000 / r.length - 42)
  return (
    <div className="absolute inset-0 flex">
      <div className="relative grid w-[700px] place-content-center justify-items-center gap-10 bg-rouge-f">
        {g ? <Avatar a={g.avatar} taille={360} /> : <Pepin humeur="dort" taille={360} />}
        <h1 className="text-center leading-none font-black text-white" style={{ fontSize: ajuster(g?.prenom ?? 'Terminé', 620, 130) }}>{g?.prenom ?? 'Terminé'}</h1>
        {g && <span className="rounded-2xl bg-white px-8 py-3 text-[44px] font-black text-rouge-t">Killer de Noël</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4 px-14">
        {r.length === 0 && <span className="text-center text-[60px] font-black text-gris">Aucune élimination</span>}
        {r.map((x, i) => {
          const v = trouver(e.joueurs, x.joueur)
          const c = trouver(e.joueurs, x.chasseur)
          return (
            <Entree key={i} i={i * 4} className="flex items-center gap-5 rounded-[26px] border-4 border-trait px-6 py-2.5">
              {c ? <><Avatar a={c.avatar} taille={t} /><span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(c.prenom, 215, 36) }}>{c.prenom}</span><ArrowRight size={36} weight="bold" className="shrink-0 text-rouge" /></> : null}
              {v && <><Avatar a={v.avatar} taille={t} gris /><span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(v.prenom, 215, 36) }}>{v.prenom}</span></>}
              <span className="ml-auto max-w-[400px] min-w-0 text-right text-[27px] leading-tight font-bold text-gris">{x.mission ?? 'a quitté la partie'}</span>
            </Entree>
          )
        })}
      </div>
      {g && <Confettis n={220} />}
    </div>
  )
}

const CHRONO = new Set(['vote', 'reponse', 'secret', 'defense', 'mime', 'depart', 'question'])

/** File d'annonces : jamais pendant un chrono, jamais rejouées après un rechargement. */
export function useAnnonces(e: Etat | null) {
  const vues = useRef(new Set<number>())
  const file = useRef<Annonce[]>([])
  const premier = useRef(true)
  const montree = useRef(0)
  const [a, setA] = useState<Annonce | null>(null)
  useEffect(() => {
    if (!e?.killer) return
    for (const x of e.killer.annonces) {
      if (vues.current.has(x.id)) continue
      vues.current.add(x.id)
      if (x.age < (premier.current ? 6 : 25)) file.current.push(x)
    }
    premier.current = false
    if (a && CHRONO.has(e.phase)) {
      // Un chrono démarre : l'annonce s'efface, et revient plus tard si personne n'a eu le temps de la lire.
      if (Date.now() - montree.current < 2000) file.current.unshift(a)
      setA(null)
    } else if (!a && file.current.length && !CHRONO.has(e.phase)) {
      montree.current = Date.now()
      setA(file.current.shift()!)
    }
  }, [e, a])
  useEffect(() => {
    if (!a) return
    if (a.type === 'victoire') sons.fanfare()
    else { sons.elimination(); setTimeout(sons.casse, 1650) }
    // S'il y a la queue, on accélère : la télé ne doit pas rester bloquée sur les annonces.
    const t = setTimeout(() => setA(null), a.type === 'victoire' ? 9000 : file.current.length ? 3500 : 6500)
    return () => clearTimeout(t)
  }, [a])
  return a
}

export function AnnonceKiller({ a, e }: { a: Annonce; e: Etat }) {
  const calme = useReducedMotion()
  const j = trouver(e.joueurs, a.joueur)
  const gagne = a.type === 'victoire'
  return (
    <motion.div className="absolute -inset-x-[300px] inset-y-0 z-40 grid place-items-center overflow-hidden" style={{ background: gagne ? '#FFC800' : '#C81E1E' }}
      initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }} animate={{ clipPath: 'circle(75% at 50% 50%)' }} exit={{ opacity: 0 }} transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}>
      <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff1f 0 8deg, transparent 8deg 16deg)', animation: 'rayons 50s linear infinite' }} />
      {j && (
        <motion.div className="absolute top-0 left-1/2 -ml-[200px] grid w-[400px] justify-items-center" style={{ transformOrigin: '50% 0%' }}
          initial={{ transform: calme ? 'none' : 'translateY(-700px) rotate(14deg)' }} animate={{ transform: calme ? 'none' : ['translateY(-700px) rotate(14deg)', 'translateY(0px) rotate(-7deg)', 'translateY(0px) rotate(3deg)', 'translateY(0px) rotate(0deg)'] }} transition={{ duration: 1.25, delay: 0.25, times: [0, 0.45, 0.75, 1], ease: 'easeOut' }}>
          <span className="block h-[110px] w-[7px] bg-white/80" />
          <span className="-mt-[4px]"><Boule a={j.avatar} taille={400} cassee={!gagne} delai={gagne ? undefined : 1.75} /></span>
        </motion.div>
      )}
      {!gagne && !calme && <motion.span className="absolute top-[156px] left-1/2 -ml-[280px]" style={{ marginTop: -80 }} initial={{ opacity: 0, transform: 'scale(2.6) rotate(-90deg)' }} animate={{ opacity: [0, 1, 1, 0], transform: ['scale(2.6) rotate(-90deg)', 'scale(1) rotate(0deg)', 'scale(0.94) rotate(0deg)', 'scale(1.3) rotate(0deg)'] }} transition={{ delay: 0.9, duration: 1.05, times: [0, 0.55, 0.8, 1], ease: [0.23, 1, 0.32, 1] }} data-pose><Viseur taille={560} /></motion.span>}
      {!gagne && !calme && <motion.span className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.85, 0] }} transition={{ delay: 1.72, duration: 0.35 }} data-dessin />}
      <div className="absolute inset-x-0 top-[650px] grid justify-items-center gap-9">
        <h1 className="text-center leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#fff', fontSize: ajuster(j?.prenom, 1500, 160) }}>{j?.prenom}</h1>
        <motion.span className="flex items-center gap-5 rounded-3xl bg-white px-12 py-5 text-[60px] leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#C81E1E', boxShadow: `0 10px 0 ${gagne ? '#E5A800' : '#8E1111'}` }}
          initial={{ opacity: 0, transform: calme ? 'none' : 'scale(1.9) rotate(-9deg)' }} animate={{ opacity: 1, transform: `scale(1) rotate(${gagne ? 0 : -2}deg)` }} transition={{ delay: gagne ? 0.9 : 2.1, duration: 0.28, ease: [0.23, 1, 0.32, 1] }}>
          {gagne ? 'Dernier en jeu' : <><Skull weight="fill" />{a.type === 'elimine' ? 'Éliminé' : 'Hors jeu'}</>}
        </motion.span>
        {!gagne && <span className="mt-1 text-[46px] leading-none font-black text-white tabular-nums">{a.restants} en jeu</span>}
      </div>
      {gagne && <Confettis n={240} />}
    </motion.div>
  )
}
