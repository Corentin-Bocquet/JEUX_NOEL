import { ArrowRight, Crosshair, Skull, X } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { trouver } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Annonce, Etat } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Confettis, Entree } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Accueil } from './Lobby'
import { EnTete } from './Tv'

export function KillerTv({ e }: { e: Etat }) {
  const k = e.killer
  if (!k) return <Accueil jeu="killer" n={e.joueurs.length} />
  if (k.statut === 'fini' && k.recap) return <Recap e={e} />
  const vivants = k.joueurs.filter((j) => j.vivant).length
  const t = k.joueurs.length > 21 ? 130 : k.joueurs.length > 10 ? 170 : 250
  return (
    <div className="absolute inset-0">
      <EnTete e={e}><span className="flex items-center gap-4 text-[52px] font-black text-rouge-t tabular-nums"><Crosshair weight="bold" />{vivants} en jeu</span></EnTete>
      <div className="absolute inset-x-20 top-[220px] bottom-16 flex flex-wrap content-center justify-center gap-x-12 gap-y-9">
        {k.joueurs.map(({ id, vivant }, i) => {
          const j = trouver(e.joueurs, id)
          return j && (
            <Entree key={id} i={i} className="relative grid justify-items-center gap-3">
              <Avatar a={j.avatar} taille={t} gris={!vivant} />
              {!vivant && <X className="absolute text-rouge" style={{ top: t * 0.1 }} size={t * 0.8} weight="bold" />}
              <span className={`text-[40px] font-black ${vivant ? '' : 'text-gris line-through decoration-4'}`}>{j.prenom}</span>
            </Entree>
          )
        })}
      </div>
    </div>
  )
}

function Recap({ e }: { e: Etat }) {
  const k = e.killer!
  const g = trouver(e.joueurs, k.gagnant)
  const r = k.recap!.slice(-9)
  return (
    <div className="absolute inset-0 flex">
      <div className="relative grid w-[700px] place-content-center justify-items-center gap-6 bg-rouge">
        {g ? <Avatar a={g.avatar} taille={360} /> : <Pepin humeur="dort" taille={360} />}
        <h1 className="text-center leading-none font-black text-white" style={{ fontSize: (g?.prenom.length ?? 0) > 8 ? 96 : 130 }}>{g?.prenom ?? 'Terminé'}</h1>
        {g && <span className="rounded-2xl bg-white px-8 py-3 text-[44px] font-black text-rouge-t">Killer de Noël</span>}
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4 px-14">
        {r.length === 0 && <span className="text-center text-[60px] font-black text-gris">Aucune élimination</span>}
        {r.map((x, i) => {
          const v = trouver(e.joueurs, x.joueur)
          const c = trouver(e.joueurs, x.chasseur)
          return (
            <Entree key={i} i={i * 4} className="flex items-center gap-5 rounded-[26px] border-4 border-trait px-6 py-2.5">
              {c ? <><Avatar a={c.avatar} taille={70} /><span className="text-[34px] font-black">{c.prenom}</span><ArrowRight size={36} weight="bold" className="shrink-0 text-rouge" /></> : null}
              {v && <><Avatar a={v.avatar} taille={70} gris /><span className="text-[34px] font-black">{v.prenom}</span></>}
              <span className="ml-auto max-w-[480px] text-right text-[27px] leading-tight font-bold text-gris">{x.mission ?? 'a quitté la partie'}</span>
            </Entree>
          )
        })}
      </div>
      {g && <Confettis n={220} />}
    </div>
  )
}

const CHRONO = new Set(['vote', 'reponse', 'secret', 'defense', 'mime'])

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
    else sons.elimination()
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
    <motion.div className="absolute inset-0 z-40 grid place-items-center overflow-hidden" style={{ background: gagne ? '#FFC800' : '#C81E1E' }}
      initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 1 }} animate={{ clipPath: 'circle(75% at 50% 50%)' }} exit={{ opacity: 0 }} transition={{ duration: 0.55, ease: [0.77, 0, 0.175, 1] }}>
      <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff1f 0 8deg, transparent 8deg 16deg)', animation: 'rayons 50s linear infinite' }} />
      <div className="relative grid justify-items-center gap-8">
        <motion.div className="relative" initial={{ transform: calme ? 'none' : 'translateY(-600px) rotate(-12deg)' }} animate={{ transform: 'translateY(0px) rotate(0deg)' }} transition={{ type: 'spring', duration: 0.9, bounce: 0.35, delay: 0.35 }}>
          {j && <Avatar a={j.avatar} taille={400} gris={false} />}
          {!gagne && <motion.span className="absolute inset-0 grid place-items-center text-white" initial={{ opacity: 0, transform: 'scale(2.4)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ delay: 1.3, duration: 0.25, ease: [0.23, 1, 0.32, 1] }}><X size={420} weight="bold" /></motion.span>}
        </motion.div>
        <h1 className="text-center text-[190px] leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#fff' }}>{j?.prenom}</h1>
        <span className="flex items-center gap-5 rounded-3xl bg-white px-12 py-5 text-[60px] leading-none font-black" style={{ color: gagne ? '#3C3C3C' : '#C81E1E' }}>
          {gagne ? 'Dernier en jeu' : <><Skull weight="fill" />{a.type === 'elimine' ? 'Éliminé' : 'Hors jeu'}</>}
        </span>
        {!gagne && <span className="text-[44px] font-black text-white/90 tabular-nums">{a.restants} en jeu</span>}
      </div>
      {gagne && <Confettis n={240} />}
    </motion.div>
  )
}
