import { Crown } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import { ajuster, SUSPENSE_SACRE, trouver, useApres } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Etat, Joueur } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Confettis, Congere, Entree } from '../ui/base'

const PAPIERS = [['#1CB0F6', '#1489C4', '#fff'], ['#58CC02', '#46A302', '#fff'], ['#CE82FF', '#A55BDB', '#fff'], ['#FF9600', '#D87500', '#fff'], ['#fff', '#DDE6EC', '#FF4B4B']]

function PluieDeCadeaux({ n = 26 }: { n?: number }) {
  const l = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: i % 2 ? 62 + ((i * 29) % 36) : ((i * 29) % 34), t: 62 + ((i * 37) % 50), d: 4.2 + ((i * 53) % 30) / 10, r: ((i * 71) % 60) / 10, c: PAPIERS[i % 5] })), [n])
  return (
    <div data-dessin aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {l.map((p, i) => (
        <svg key={i} viewBox="0 0 100 110" width={p.t} className="cadeau absolute" style={{ left: `${p.x}%`, top: -140, animationDuration: `${p.d}s`, animationDelay: `${p.r * 0.35}s` }}>
          <rect x="10" y="44" width="80" height="62" rx="9" fill={p.c[0]} /><path d="M66 44h24v53q0 9-9 9H66z" fill={p.c[1]} /><rect x="4" y="30" width="92" height="22" rx="7" fill={p.c[0]} />
          <rect x="42" y="30" width="16" height="76" fill={p.c[2]} /><path d="M50 30C42 6 18 4 16 16s18 15 34 14zM50 30C58 6 82 4 84 16S66 31 50 30z" fill={p.c[2]} />
        </svg>
      ))}
    </div>
  )
}

/** Le trophée de la soirée : les points de tous les quiz réunis, et toute la famille qui danse. */
export function Sacre({ e }: { e: Etat }) {
  const calme = useReducedMotion()
  const pret = useApres(e.debut, SUSPENSE_SACRE)
  const avant = useRef(pret)
  useEffect(() => { if (pret && !avant.current) sons.fanfare(); avant.current = pret }, [pret])
  const l = e.soiree ?? []
  const max = l[0]?.total ?? 0
  const rois = l.filter((x) => x.total === max).map((x) => trouver(e.joueurs, x.id)).filter((j): j is Joueur => !!j).slice(0, 4)
  const autres = e.joueurs.filter((j) => !pret || !rois.includes(j))
  const t = rois.length === 1 ? 350 : rois.length === 2 ? 290 : 220
  // La famille tient toujours sur deux rangs, devant la scène.
  const parRang = autres.length > 9 ? Math.ceil(autres.length / 2) : Math.max(1, autres.length)
  const ta = Math.min(autres.length > 9 ? 82 : 130, 1640 / parRang - 44)
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden text-white" style={{ background: '#C81E1E' }}>
      <div className="rayons absolute top-[400px] left-1/2 -mt-[1700px] -ml-[1700px] size-[3400px]" style={{ background: 'repeating-conic-gradient(#ffffff1c 0 10deg, transparent 10deg 20deg)', animation: 'rayons 60s linear infinite' }} />
      {pret && !calme && <PluieDeCadeaux />}
      <div className="absolute inset-x-[340px] top-[40px] h-[610px]">
        {!pret ? <h1 className="grid h-full place-items-center text-center text-[130px] leading-[1.05] font-black">Le trophée de la soirée<br />va à...</h1> : (
          <div className="flex h-full items-end justify-center gap-24">
            {rois.map((j) => (
              <motion.div key={j.id} className="grid justify-items-center gap-5" initial={{ opacity: 0, transform: calme ? 'none' : 'scale(0.6) translateY(200px)' }} animate={{ opacity: 1, transform: 'scale(1) translateY(0px)' }} transition={{ type: 'spring', duration: 0.8, bounce: 0.35 }}>
                <span className="danse relative block"><Crown data-pose size={t * 0.44} weight="fill" className="absolute left-1/2 z-10 -translate-x-1/2 text-or" style={{ top: -t * 0.32 }} /><span className="block rounded-full border-[14px] border-or"><Avatar a={j.avatar} taille={t} /></span></span>
                <span className="mt-3 leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(j.prenom, rois.length === 1 ? 1000 : 1500 / rois.length - 90, rois.length === 1 ? 120 : 80) }}>{j.prenom}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      {pret && <Entree i={8} className="absolute inset-x-0 top-[690px] text-center text-[46px] leading-none font-black tabular-nums"><span className="text-[#FFE05C]">{max.toLocaleString('fr-FR')} points</span></Entree>}
      <div className="absolute bottom-[64px] left-1/2 flex -translate-x-1/2 flex-wrap justify-center gap-[44px]" style={{ zIndex: 10, width: parRang * (ta + 44) }}>
        {autres.map((j, i) => <span key={j.id} className="danse block" style={{ animationDelay: `${(i % 4) * -0.29}s` }}><Avatar a={j.avatar} taille={ta} /></span>)}
      </div>
      <Congere hauteur={60} />
      {pret && <Confettis n={260} />}
    </div>
  )
}
