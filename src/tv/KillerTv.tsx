import { ArrowRight, Check, Crosshair, Eye, Skull, UsersThree } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ajuster, ajusterMots, trouver, mission } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Annonce, AvatarT, Etat } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Confettis, Congere, Entree, Neige } from '../ui/base'
import { Boule, Viseur } from '../ui/Boule'
import { Pepin } from '../ui/Pepin'
import { Accueil } from './Lobby'
import { EnTete } from './Tv'
import { Ampoule, Sapin } from './Sapin'

export function KillerTv({ e }: { e: Etat }) {
  const k = e.killer
  if (!k) return <Accueil jeu="killer" />
  if (k.statut === 'fini' && k.recap) return <Recap e={e} />
  const vivants = k.joueurs.filter((j) => j.vivant).length
  return (
    <div className="absolute inset-0">
      <Neige n={26} />
      <EnTete e={e}><span className="flex items-center gap-4 text-[52px] font-black text-rouge-t tabular-nums"><Crosshair weight="bold" />{vivants} en jeu</span><Rappel /></EnTete>
      <Decor e={e} l={k.joueurs} />
    </div>
  )
}

const RAPPELS = [
  { I: Eye, t: 'Onglet Killer : garde le doigt sur ta carte' },
  { I: UsersThree, t: "Accomplis ta mission sur elle, l'air de rien" },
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


/** Combien de boules par étage du sapin, du haut vers le bas. */
const ETAGES: Record<number, number[]> = { 1: [1], 2: [2], 3: [1, 2], 4: [1, 3], 5: [2, 3], 6: [1, 2, 3], 7: [1, 2, 4], 8: [1, 3, 4], 9: [2, 3, 4], 10: [1, 2, 3, 4], 11: [2, 2, 3, 4], 12: [1, 3, 4, 4], 13: [2, 3, 4, 4], 14: [2, 3, 4, 5] }
/** Et combien sur la guirlande : autant de chaque côté de l'étoile, jamais plus de cinq. */
const surGuirlande = (n: number) => n <= 6 ? 0 : n <= 8 ? 2 : n <= 11 ? 4 : n <= 16 ? 6 : n <= 18 ? 8 : 10

const HAUT = 262, BAS = 968
/** Demi-largeur utile du sapin à une hauteur donnée. */
const demi = (y: number) => 118 + ((y - HAUT) / (BAS - HAUT)) * 372

type Place = { id: string; vivant: boolean; x: number; y: number; t: number; large: number; fil: number; sapin: boolean }

/** Les joueurs sont les boules du sapin et de sa guirlande : intacte, la boule vit encore ; brisée, elle est sortie. */
function Decor({ e, l }: { e: Etat; l: { id: string; vivant: boolean }[] }) {
  const g = Math.max(surGuirlande(l.length), l.length - 14)
  const cote = Math.ceil(g / 2)
  const etages = ETAGES[l.length - g] ?? [l.length - g]
  const h = (BAS - HAUT) / etages.length
  // Une seule taille de boule sur tout le sapin : la plus grande qui tienne partout.
  const t = Math.min(168, (h - 58) / 1.13, ...etages.map((n, r) => ((2 * demi(HAUT + (r + 0.5) * h) - 30) / n) * 0.7))
  // La guirlande part des bords, plonge, et remonte s'accrocher à l'étoile.
  const fil = (u: number) => 196 + 4 * 78 * u * (1 - u) + 24 * u
  const places: Place[] = []
  let k = 0
  etages.forEach((n, r) => {
    const y = HAUT + r * h + (h - t * 1.13 - 46) / 2
    const large = Math.min(250, (2 * demi(HAUT + (r + 0.5) * h) - 20) / n)
    for (let i = 0; i < n; i++) places.push({ ...l[k++], x: 960 + (i - (n - 1) / 2) * large, y, t, large, fil: 0, sapin: true })
  })
  const larg = 640 / Math.max(3, cote)
  for (let i = 0; k < l.length; i++) {
    const gauche = i < cote
    const c = gauche ? cote : g - cote
    const x = 26 + larg * ((gauche ? i : i - cote) + 0.5) + (640 - larg * c) / 2
    places.push({ ...l[k++], x: gauche ? x : 1920 - x, y: fil(x / 960), t: Math.min(168, larg * 0.74), large: larg, fil: 26, sapin: false })
  }
  const ampoules = Array.from({ length: 24 }, (_, i) => (i + 0.5) / 24)
  return (
    <div className="absolute inset-0">
      <Congere hauteur={70} bords="gd" />
      <svg className="absolute inset-0 overflow-visible" width={1920} height={1080} aria-hidden>
        {[-1, 1].map((s) => (
          <g key={s} transform={s > 0 ? 'translate(1920 0) scale(-1 1)' : undefined}>
            <path d={`M-300 ${fil(0) - 60}L0 ${fil(0)}${ampoules.map((u) => `L${u * 960} ${fil(u)}`).join('')}L960 ${fil(1)}`} stroke="#2F6B02" strokeWidth="7" strokeLinejoin="round" fill="none" />
            {ampoules.map((u, i) => <Ampoule key={i} x={u * 960} y={fil(u)} i={i} />)}
          </g>
        ))}
        <Sapin />
      </svg>
      {places.map(({ id, vivant, x, y, t, large, fil: ficelle, sapin }, i) => {
        const j = trouver(e.joueurs, id)
        if (!j) return null
        // Étages serrés : le prénom tient sur une ligne, sinon il recouvre la boule du dessous.
        const ligne = sapin && h < 250
        const corps = ligne ? ajuster(j.prenom, large - 40, 30) : ajusterMots(j.prenom, large - 34, 30)
        return (
          <div key={id} className="absolute grid justify-items-center" style={{ left: x - large / 2, width: large, top: y }}>
            <Entree i={i % 12} y={-60} className="grid">
              <span className={`grid justify-items-center ${vivant ? 'balance' : ''}`} style={{ animationDelay: `${i * -0.7}s` }}>
                {ficelle > 0 && <span className="block w-[5px] rounded-full bg-[#C9B06A]" style={{ height: ficelle }} />}
                <span className="-mt-[2px]"><Boule a={j.avatar} taille={t} cassee={!vivant} /></span>
              </span>
            </Entree>
            <span className={`relative mt-2.5 rounded-xl px-3 py-2 text-center leading-[1.02] font-black ${ligne ? 'whitespace-nowrap' : ''} ${sapin ? 'bg-white' : ''} ${vivant ? '' : 'text-gris line-through decoration-4'}`} style={{ fontSize: corps, maxWidth: large - 8 }}>{j.prenom}</span>
          </div>
        )
      })}
    </div>
  )
}

function Recap({ e }: { e: Etat }) {
  const k = e.killer!
  const g = trouver(e.joueurs, k.gagnant)
  const r = k.recap!.slice(-7)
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
              {c ? <><Avatar a={c.avatar} taille={t} /><span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(c.prenom, 170, 34) }}>{c.prenom}</span><ArrowRight size={36} weight="bold" className="shrink-0 text-rouge" /></> : null}
              {v && <><Avatar a={v.avatar} taille={t} gris /><span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(v.prenom, 170, 34) }}>{v.prenom}</span></>}
              <span className="ml-auto max-w-[510px] min-w-0 text-right leading-[1.15] font-bold text-gris" style={{ fontSize: (x.mission?.length ?? 0) > 100 ? 22 : 27 }}>{x.mission ? mission(x.mission, trouver(e.joueurs, x.joueur)?.prenom) : 'a quitté la partie'}</span>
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
    else {
      if (a.type === 'elimine') sons.mission()
      setTimeout(sons.elimination, 550)
      setTimeout(sons.corde, 1500)
      setTimeout(sons.casse, 1880)
    }
    // S'il y a la queue, on accélère : la télé ne doit pas rester bloquée sur les annonces.
    const t = setTimeout(() => setA(null), a.type === 'victoire' ? 9000 : file.current.length ? 3500 : 6500)
    return () => clearTimeout(t)
  }, [a])
  return a
}

/** La branche du sapin d'où pend la boule. */
const Branche = () => (
  <svg data-dessin aria-hidden viewBox="0 0 2520 150" className="absolute inset-x-0 top-0 w-full">
    {[['#E4FAFF', 10], ['#2D8314', 0], ['#46A302', -26]].map(([c, y]) => <path key={c} transform={`translate(0 ${y})`} d={`M0-30H2520V60${Array.from({ length: 21 }, (_, i) => `Q${2520 - i * 120 - 40} ${84} ${2520 - i * 120 - 60} ${i % 2 ? 128 : 108}Q${2520 - i * 120 - 80} 84 ${2520 - (i + 1) * 120} 60`).join('')}Z`} fill={c as string} />)}
    {Array.from({ length: 12 }, (_, i) => <Ampoule key={i} x={130 + i * 206} y={62 + (i % 2) * 14} i={i} />)}
  </svg>
)

/** La boule pend, se décroche, tombe dans la neige et se brise. */
function Chute({ a }: { a: AvatarT }) {
  const calme = useReducedMotion()
  return (
    <>
      <span data-pose className="absolute top-[588px] left-1/2 -ml-[330px] block h-[44px] w-[660px] rounded-[50%] bg-white" />
      {!calme && <motion.span className="absolute top-[70px] left-1/2 -ml-[3px] block h-[52px] w-[6px] rounded-full bg-[#FFE05C]" initial={{ opacity: 1, transform: 'rotate(0deg)' }} animate={{ transform: ['rotate(0deg)', 'rotate(-14deg)', 'rotate(10deg)', 'rotate(0deg)'] }} transition={{ delay: 1.52, duration: 0.7 }} style={{ transformOrigin: '50% 0' }} />}
      <motion.div data-chute className="absolute top-[256px] left-1/2 -ml-[155px]" style={{ transformOrigin: '50% -10%' }} initial={{ transform: calme ? 'none' : 'translateY(-150px) rotate(0deg)' }}
        animate={{ transform: calme ? 'none' : ['translateY(-150px) rotate(-5deg)', 'translateY(-150px) rotate(5deg)', 'translateY(-150px) rotate(-4deg)', 'translateY(-150px) rotate(0deg)', 'translateY(0px) rotate(0deg)'] }} transition={{ duration: 1.9, times: [0, 0.27, 0.54, 0.8, 1], ease: ['easeInOut', 'easeInOut', 'easeInOut', 'easeIn'] }}>
        <Boule a={a} taille={310} cassee delai={1.9} />
      </motion.div>
    </>
  )
}

export function AnnonceKiller({ a, e }: { a: Annonce; e: Etat }) {
  const calme = useReducedMotion()
  const j = trouver(e.joueurs, a.joueur)
  const gagne = a.type === 'victoire'
  return (
    <motion.div className="absolute -inset-x-[300px] inset-y-0 z-40 grid place-items-center overflow-hidden" style={{ background: gagne ? '#FFC800' : '#C81E1E' }}
      initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }} animate={{ clipPath: 'circle(75% at 50% 50%)' }} exit={{ opacity: 0 }} transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}>
      <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff1f 0 8deg, transparent 8deg 16deg)', animation: 'rayons 50s linear infinite' }} />
      {!gagne && <Branche />}
      {j && !gagne && <Chute a={j.avatar} />}
      {j && gagne && (
        <motion.div className="absolute top-0 left-1/2 -ml-[200px] grid w-[400px] justify-items-center" style={{ transformOrigin: '50% 0%' }}
          initial={{ transform: calme ? 'none' : 'translateY(-700px) rotate(14deg)' }} animate={{ transform: calme ? 'none' : ['translateY(-700px) rotate(14deg)', 'translateY(0px) rotate(-7deg)', 'translateY(0px) rotate(3deg)', 'translateY(0px) rotate(0deg)'] }} transition={{ duration: 1.25, delay: 0.25, times: [0, 0.45, 0.75, 1], ease: 'easeOut' }}>
          <span className="block h-[110px] w-[7px] bg-white/80" />
          <span className="-mt-[4px]"><Boule a={j.avatar} taille={400} /></span>
        </motion.div>
      )}
      {!gagne && !calme && <motion.span className="absolute top-[71px] left-1/2 -ml-[230px]" initial={{ opacity: 0, transform: 'scale(2.6) rotate(-90deg)' }} animate={{ opacity: [0, 1, 1, 0], transform: ['scale(2.6) rotate(-90deg)', 'scale(1) rotate(0deg)', 'scale(0.94) rotate(0deg)', 'scale(1.3) rotate(0deg)'] }} transition={{ delay: 0.75, duration: 0.95, times: [0, 0.55, 0.8, 1], ease: [0.23, 1, 0.32, 1] }} data-pose><Viseur taille={460} /></motion.span>}
      {!gagne && !calme && <motion.span className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.85, 0] }} transition={{ delay: 1.86, duration: 0.35 }} data-dessin />}
      <div className="absolute inset-x-0 top-[650px] grid justify-items-center gap-9">
        <h1 className="text-center leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#fff', fontSize: ajuster(j?.prenom, 1500, 160) }}>{j?.prenom}</h1>
        <motion.span className="flex items-center gap-5 rounded-3xl bg-white px-12 py-5 text-[60px] leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#C81E1E', boxShadow: `0 10px 0 ${gagne ? '#E5A800' : '#8E1111'}` }}
          initial={{ opacity: 0, transform: calme ? 'none' : 'scale(1.9) rotate(-9deg)' }} animate={{ opacity: 1, transform: `scale(1) rotate(${gagne ? 0 : -2}deg)` }} transition={{ delay: gagne ? 0.9 : 2.3, duration: 0.28, ease: [0.23, 1, 0.32, 1] }}>
          {gagne ? 'Dernier en jeu' : <><Skull weight="fill" />{a.type === 'elimine' ? 'Éliminé' : 'Hors jeu'}</>}
        </motion.span>
        {!gagne && <span className="mt-1 text-[46px] leading-none font-black text-white tabular-nums">{a.restants} en jeu</span>}
      </div>
      {gagne && <Confettis n={240} />}
    </motion.div>
  )
}
