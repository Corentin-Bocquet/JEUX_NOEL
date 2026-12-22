import { Crown, Fire, HandPalm, HandPointing } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { COTES, FORMES, JEUX } from '../lib/outils'
import type { AvatarT, Jeu } from '../lib/types'
import { Avatar } from './Avatar'
import { Boule, Viseur } from './Boule'
import { Forme } from './base'

const P = (f: number, p: number, c: number, k: number, y: number, a: number, h: number): AvatarT => ({ f, p, c, k, y, a, h })
const A = P(1, 1, 3, 1, 1, 0, 0), B = P(3, 3, 0, 0, 0, 5, 1), C = P(4, 0, 4, 3, 2, 0, 2), D = P(5, 2, 1, 5, 6, 4, 3)

/* Chaque vignette est dessinée dans un cadre fixe de 260 sur 170, puis mise à l'échelle. */
const Pose = ({ x, y, children, r = 0 }: { x: number; y: number; children: ReactNode; r?: number }) => <span className="absolute block" style={{ left: x, top: y, transform: r ? `rotate(${r}deg)` : undefined }}>{children}</span>

function Tele({ children, fond = '#fff' }: { children: ReactNode; fond?: string }) {
  return (
    <>
      <span className="absolute block rounded-[18px] bg-encre" style={{ left: 22, top: 10, width: 216, height: 132 }} />
      <span className="absolute grid place-items-center rounded-[10px]" style={{ left: 31, top: 19, width: 198, height: 114, background: fond }}>{children}</span>
      <span className="absolute block rounded-full bg-encre" style={{ left: 85, top: 150, width: 90, height: 11 }} />
    </>
  )
}
function Telephone({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="absolute block rounded-[20px] bg-encre" style={{ left: 82, top: 2, width: 96, height: 166 }} />
      <span className="absolute grid overflow-hidden rounded-[13px] bg-white" style={{ left: 89, top: 9, width: 82, height: 152 }}>{children}</span>
    </>
  )
}
const Bulle = ({ children }: { children: ReactNode }) => <span className="grid place-items-center rounded-2xl border-4 border-trait bg-white px-4 py-2 text-[30px] leading-none font-black text-encre">{children}</span>
const Doigt = ({ x, y }: { x: number; y: number }) => <Pose x={x} y={y}><HandPointing size={74} weight="fill" className="text-encre" style={{ filter: 'drop-shadow(0 0 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 -3px 0 #fff)' }} /></Pose>
const Tuiles = () => <span className="grid grid-cols-2 grid-rows-2 gap-1.5 p-1.5">{FORMES.map((f, i) => <span key={i} className="grid place-items-center rounded-lg" style={{ background: f.couleur }}><Forme i={i} taille={22} /></span>)}</span>
const Montre = ({ n, c }: { n: string; c: string }) => (
  <span className="relative grid size-[128px] place-items-center rounded-full border-[11px] bg-white text-[52px] font-black text-encre" style={{ borderColor: c }}>
    <span className="absolute -top-[25px] h-[16px] w-[32px] rounded-md" style={{ background: c }} />{n}
  </span>
)
const Points = () => (
  <>
    <Pose x={36} y={30}><Fire size={112} weight="fill" className="text-orange" /></Pose>
    <Pose x={116} y={62}><span className="block rounded-2xl bg-vert px-3.5 py-2.5 text-[36px] leading-none font-black text-white" style={{ boxShadow: '0 6px 0 #46A302' }}>+1000</span></Pose>
  </>
)

const VIGNETTES: Record<Jeu, [ReactNode, ReactNode, ReactNode, ReactNode?]> = {
  quiz: [
    <Tele fond="#D7FFB8"><span className="text-[92px] leading-none font-black text-vert-f">?</span></Tele>,
    <><Telephone><Tuiles /></Telephone><Doigt x={146} y={92} /></>,
    <Points />,
  ],
  croustille: [
    <><Telephone><span className="grid grid-rows-2 gap-1.5 p-1.5">{COTES.map((c, i) => <span key={i} className="grid place-items-center rounded-lg text-[34px] font-black text-white" style={{ background: c.c }}>{i ? 'B' : 'A'}</span>)}</span></Telephone><Doigt x={146} y={92} /></>,
    <>
      <Pose x={8} y={8}><Avatar a={A} taille={66} /></Pose><Pose x={78} y={8}><Avatar a={B} taille={66} /></Pose><Pose x={43} y={80}><Avatar a={C} taille={66} /></Pose>
      <span className="absolute block rounded-full bg-orange" style={{ left: 156, top: 38, width: 100, height: 100 }} /><Pose x={164} y={46}><Avatar a={D} taille={84} /></Pose>
    </>,
    <Tele fond="#FFEFD1"><span className="relative mt-6"><Avatar a={A} taille={78} /><Crown size={44} weight="fill" className="absolute -top-[30px] left-[17px] text-or" /></span></Tele>,
  ],
  secrets: [
    <Tele fond="#F3E3FF"><span className="grid w-[150px] gap-3">{[100, 82, 56].map((w) => <span key={w} className="block h-4 rounded-full bg-violet-f" style={{ width: `${w}%` }} />)}</span></Tele>,
    <>{[A, B, C, D].map((a, i) => <Pose key={i} x={50 + (i % 2) * 86} y={6 + Math.floor(i / 2) * 82}><span className="grid size-[76px] place-items-center rounded-2xl" style={{ background: FORMES[i].couleur }}><Avatar a={a} taille={58} /></span></Pose>)}</>,
    <Tele fond="#8446B5"><Avatar a={B} taille={92} /></Tele>,
  ],
  killer: [
    <><Telephone><span className="grid content-center justify-items-center gap-2.5"><Avatar a={C} taille={62} /><span className="rounded-lg bg-rouge-c px-1.5 py-1.5 text-center text-[15px] leading-[1.1] whitespace-nowrap font-black text-rouge-t">Dire<br />« ho ho »</span></span></Telephone></>,
    <><Pose x={4} y={84}><Avatar a={D} taille={84} /></Pose><Pose x={164} y={76}><Avatar a={C} taille={92} /></Pose><Pose x={92} y={6}><Bulle><span className="whitespace-nowrap">« Ho ho »</span></Bulle></Pose></>,
    <><Pose x={14} y={36}><Boule a={C} taille={92} cassee /></Pose><Pose x={132} y={18}><Boule a={D} taille={112} /></Pose></>,
    // Au menu seulement.
    <><Pose x={71} y={2}><Boule a={C} taille={118} /></Pose><Pose x={55} y={2}><Viseur taille={150} couleur="#E02F2F" /></Pose></>,
  ],
  mimes: [
    <>
      <span className="absolute block rounded-full border-[9px] border-[#C81E1E]" style={{ left: 40, top: 2, width: 166, height: 166, background: `conic-gradient(from 30deg, ${['#E02F2F', '#46A302', '#D96C00', '#1899D6', '#8446B5', '#46A302'].map((c, i) => `${c} ${i * 60}deg ${i * 60 + 58}deg, #fff ${i * 60 + 58}deg ${i * 60 + 60}deg`).join(', ')})` }} />
      {[A, B, C, D, B, C].map((a, i) => <Pose key={i} x={123 + 49 * Math.cos((i * Math.PI) / 3) - 19} y={85 + 49 * Math.sin((i * Math.PI) / 3) - 19}><Avatar a={a} taille={38} /></Pose>)}
      <Pose x={186} y={60}><svg width="54" height="50" viewBox="0 0 54 50" aria-hidden><path d="M6 25L44 6v38z" fill="#FFC800" stroke="#fff" strokeWidth="6" strokeLinejoin="round" /></svg></Pose>
    </>,
    <><Pose x={74} y={30}><Avatar a={B} taille={112} /></Pose><Pose x={4} y={40} r={-18}><HandPalm size={74} weight="fill" className="text-bleu-f" /></Pose><Pose x={182} y={40} r={18}><HandPalm size={74} weight="fill" className="text-bleu-f" /></Pose></>,
    <><Pose x={12} y={32}><Montre n="45" c="#1899D6" /></Pose><Pose x={158} y={14}><Avatar a={A} taille={68} /></Pose><Pose x={186} y={88}><Avatar a={C} taille={68} /></Pose></>,
  ],
}

export function Vignette({ jeu, i, largeur }: { jeu: Jeu; i: 0 | 1 | 2 | 3; largeur: number }) {
  const k = largeur / 260
  return (
    <span className="relative block shrink-0" style={{ width: largeur, height: 170 * k }} aria-hidden data-dessin>
      <span className="absolute top-0 left-0 block origin-top-left" style={{ width: 260, height: 170, transform: `scale(${k})` }}>{VIGNETTES[jeu][i]}</span>
    </span>
  )
}

/** Télé : trois grandes cartes qui se posent l'une après l'autre. */
export function ReglesTv({ jeu }: { jeu: Jeu }) {
  const calme = useReducedMotion()
  const j = JEUX[jeu]
  return (
    <div className="grid grid-cols-3 gap-12">
      {j.etapes.map((t, i) => (
        <motion.div key={i} className="relative grid w-[530px] content-start justify-items-center gap-9 rounded-[44px] bg-white px-10 pt-14 pb-12 text-center" style={{ boxShadow: `0 14px 0 ${j.tranche}` }}
          initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(120px) rotate(-3deg)' }} animate={{ opacity: 1, transform: 'translateY(0px) rotate(0deg)' }}
          transition={{ type: 'spring', duration: 0.8, bounce: 0.3, delay: 0.5 + i * 0.55 }}>
          <span className="absolute -top-9 left-1/2 grid size-[76px] -translate-x-1/2 place-items-center rounded-full border-[7px] text-[42px] leading-none font-black text-white" style={{ background: j.couleur, borderColor: '#fff' }} data-pose>{i + 1}</span>
          <Vignette jeu={jeu} i={i as 0 | 1 | 2} largeur={360} />
          <span className="grid min-h-[104px] place-items-center text-[46px] leading-[1.12] font-black" style={{ textWrap: 'balance' }}>{t}</span>
        </motion.div>
      ))}
    </div>
  )
}

/** Téléphone : les trois mêmes images, empilées. */
export function ReglesTel({ jeu }: { jeu: Jeu }) {
  const calme = useReducedMotion()
  const j = JEUX[jeu]
  return (
    <ol className="grid w-full gap-3.5">
      {j.etapes.map((t, i) => (
        <motion.li key={i} className="flex items-center gap-5 rounded-3xl border-2 border-trait bg-white px-5 py-4 text-left" style={{ boxShadow: '0 4px 0 #E5E5E5' }}
          initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(24px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1], delay: 0.1 + i * 0.12 }}>
          <Vignette jeu={jeu} i={i as 0 | 1 | 2} largeur={112} />
          <span className="min-w-0 flex-1 text-[21px] leading-[1.2] font-black">{t}</span>
        </motion.li>
      ))}
    </ol>
  )
}
