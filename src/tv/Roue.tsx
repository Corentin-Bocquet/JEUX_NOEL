import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { heure } from '../lib/etat'
import { ajuster, EQUIPES, tailleCommune, trouver } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Etat, Joueur } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Confettis, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'

const TEINTES = ['#E02F2F', '#46A302', '#D96C00', '#1899D6', '#8446B5']
export const D = 900
const BORD = 38, R = D / 2 - BORD
/** Fin de la rotation, en ms après le début de la phase : il reste 1,5 s pour applaudir avant que le jeu avance seul. */
const ARRET = 5500

type Tirage = { joueurs: Joueur[]; elu: string | null | undefined; debut: number | null; duree: number; graine: number; son?: () => void }

/** Le serveur a déjà choisi : la roue ne fait que s'arrêter sur son choix, au même endroit sur tous les écrans. */
export function useRoue({ joueurs, elu, debut, duree: total, graine, son }: Tirage) {
  const calme = useReducedMotion()
  // Au moins six parts : à deux ou trois, chacun revient plusieurs fois et la roue reste une roue.
  const parts = Array.from({ length: Math.ceil(6 / Math.max(1, joueurs.length)) }, () => joueurs).flat()
  const n = Math.max(1, parts.length)
  const pas = 360 / n
  const but = Math.max(0, parts.findIndex((j) => j.id === elu))
  // L'arrêt n'est jamais pile au milieu d'une part.
  const final = 360 * 6 - (but + 0.5) * pas + (((graine * 37) % 11) / 10 - 0.5) * pas * 0.6
  const roue = useRef<HTMLDivElement>(null)
  const fleche = useRef<HTMLSpanElement>(null)
  const [vu, setVu] = useState(0)
  const [arret, setArret] = useState(false)
  useEffect(() => {
    const r = roue.current
    if (!r) return
    const reste = (debut ?? heure()) + total - heure()
    const duree = calme || reste < 1500 ? 0 : reste
    const a = r.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${final}deg)` }], { duration: duree, fill: 'forwards', easing: 'cubic-bezier(0.16, 0.62, 0.12, 1)' })
    let raf = 0, avant = -1
    const suivre = () => {
      const t = new DOMMatrixReadOnly(getComputedStyle(r).transform)
      const angle = (Math.atan2(t.b, t.a) * 180) / Math.PI
      const i = Math.floor(((((-angle % 360) + 360) % 360) / pas)) % n
      if (i !== avant) {
        if (avant >= 0) {
          sons.cran()
          fleche.current?.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(0deg)' }], { duration: 130, easing: 'ease-out' })
        }
        avant = i
        setVu(i)
      }
      raf = requestAnimationFrame(suivre)
    }
    if (duree) raf = requestAnimationFrame(suivre)
    const fin = setTimeout(() => { cancelAnimationFrame(raf); setVu(but); setArret(true); son?.() }, calme ? Math.max(0, Math.min(reste, 1200)) : duree + 30)
    return () => { cancelAnimationFrame(raf); clearTimeout(fin); a.cancel() }
  }, [graine]) // eslint-disable-line
  return { parts, n, pas, but, vu, arret, roue, fleche }
}

/** Le disque, ses lampes et sa flèche. `plein` recouvre toute la roue une fois arrêtée. */
export function Disque({ r, tranche, plein }: { r: ReturnType<typeof useRoue>; tranche: string; plein?: ReactNode }) {
  const calme = useReducedMotion()
  const { parts, n, pas, but, arret } = r
  const teintes = TEINTES.slice(0, [5, 4, 3, 2].find((k) => n % k !== 1) ?? 2)
  const fond = `conic-gradient(from 90deg, ${parts.map((_, i) => `${teintes[i % teintes.length]} ${i * pas}deg ${(i + 1) * pas - 0.7}deg, #fff ${(i + 1) * pas - 0.7}deg ${(i + 1) * pas}deg`).join(', ')})`
  // Un prénom long prend de la place au visage : à 4 mètres, un prénom illisible ne sert à rien.
  const [t, place, corps] = [142, 122, 104, 88].map((max) => {
    const x = Math.min(max, 1.5 * (R - 100) * Math.tan((Math.PI * pas) / 360))
    return [x, R - 92 - x - 34, tailleCommune(parts.map((j) => j.prenom), R - 92 - x - 34, 40)]
  }).find((x, i) => x[2] >= 32 || i === 3)!
  return (
    <div data-dessin className="relative" style={{ width: D, height: D }}>
      <div className="absolute inset-0 rounded-full bg-[#C81E1E]" style={{ boxShadow: `0 16px 0 ${tranche}` }} />
      {Array.from({ length: 24 }, (_, i) => (
        <i key={i} className="absolute top-1/2 left-1/2 block size-0" style={{ transform: `rotate(${i * 15 + 7.5}deg) translateX(${D / 2 - BORD / 2}px)` }}>
          <i className="lampe absolute -top-[9px] -left-[9px] block size-[18px] rounded-full" style={{ background: i % 2 ? '#fff' : '#FFC800', animationDuration: arret ? '0.5s' : '1.2s', animationDelay: i % 2 ? '0s' : arret ? '-0.25s' : '-0.6s' }} />
        </i>
      ))}
      <div ref={r.roue} className="absolute rounded-full" style={{ inset: BORD, background: fond, willChange: 'transform' }}>
        {parts.map((x, i) => (
          <div key={i} className="absolute top-1/2 left-1/2 flex items-center justify-end gap-3 pr-5" style={{ width: R, height: t, marginTop: -t / 2, paddingLeft: 92, transformOrigin: '0 50%', transform: `rotate(${(i + 0.5) * pas}deg)`, opacity: arret && i !== but ? 0.35 : 1, transition: 'opacity 300ms ease' }}>
            <span className="text-right leading-none font-black text-white" style={{ fontSize: corps, maxWidth: place }}>{x.prenom}</span>
            <span className="shrink-0 rounded-full border-[6px] border-white"><Avatar a={x.avatar} taille={t - 12} /></span>
          </div>
        ))}
      </div>
      <span className="absolute top-1/2 left-1/2 grid size-[168px] -translate-1/2 place-items-center rounded-full border-[10px] border-[#C81E1E] bg-white"><Pepin humeur={arret ? 'fete' : 'surpris'} taille={104} /></span>
      <span ref={r.fleche} className="absolute top-1/2 -right-[62px] -mt-[52px] block" style={{ transformOrigin: '100% 50%' }}>
        <svg width="122" height="104" viewBox="0 0 122 104" aria-hidden><path d="M10 52L96 10q16-6 16 12v60q0 18-16 12z" fill="#FFC800" stroke="#fff" strokeWidth="9" strokeLinejoin="round" /></svg>
      </span>
      {/* Le visage part du moyeu et prend toute la place, le cadre et ses lampes restent autour. */}
      {plein && (
        <motion.div data-plein className="absolute grid place-items-center overflow-hidden rounded-full bg-white" style={{ inset: BORD }}
          initial={{ opacity: calme ? 0 : 1, transform: calme ? 'scale(1)' : 'scale(0.2)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.75, bounce: 0.38 }}>{plein}</motion.div>
      )}
    </div>
  )
}

/** Ce que contient le disque une fois plein, bord à bord. */
export const PLEIN = R * 2

/** La roue des mimes : toute l'équipe dessus. */
export function Roue({ e }: { e: Etat }) {
  const m = e.mimes!
  const calme = useReducedMotion()
  const eq = EQUIPES[(m.equipe ?? 1) - 1]
  const presents = (x: Joueur | undefined): x is Joueur => !!x && (!x.absent || x.id === m.mimeur)
  const equipe = m.equipes.filter((x) => x.equipe === m.equipe).map((x) => trouver(e.joueurs, x.id)).filter(presents)
  const tour = m.tour ?? 0
  const r = useRoue({ joueurs: equipe, elu: m.mimeur, debut: e.debut, duree: ARRET, graine: tour, son: sons.bravo })
  const { arret } = r
  const choisi = arret ? trouver(e.joueurs, m.mimeur) : r.parts[r.vu]

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: eq.couleur }}>
      <Neige n={30} />
      <div className="absolute left-[90px]" style={{ top: (1080 - D) / 2 }}><Disque r={r} tranche={eq.tranche} /></div>
      <div className="absolute inset-y-0 right-[70px] left-[1090px] grid content-center justify-items-center gap-9">
        <span className="rounded-3xl bg-white px-10 py-4 text-[56px] leading-tight font-black whitespace-nowrap" style={{ color: eq.tranche }}>{arret ? "C'est toi !" : 'Qui va mimer ?'}</span>
        {choisi && (
          <motion.div key={arret ? 'elu' : 'tourne'} className="grid justify-items-center gap-8" initial={arret && !calme ? { transform: 'scale(0.82)' } : false} animate={{ transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.6, bounce: 0.45 }}>
            <span className="rounded-full border-[14px] border-white"><Avatar a={choisi.avatar} taille={arret ? 400 : 340} /></span>
            <span className="grid h-[150px] place-items-center text-center leading-none font-black whitespace-nowrap text-white" style={{ fontSize: ajuster(choisi.prenom, 740, 150) }}>{choisi.prenom}</span>
          </motion.div>
        )}
      </div>
      {arret && <Confettis n={140} cle={tour} />}
    </div>
  )
}
