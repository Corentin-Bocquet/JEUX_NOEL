import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { AvatarT } from '../lib/types'

export const FONDS = ['#58CC02', '#1CB0F6', '#FF4B4B', '#FF9600', '#CE82FF', '#FFC800', '#2B70C9', '#FF86D0', '#00CD9C', '#84D8FF']
export const PEAUX = ['#FFD9C2', '#F6BE9A', '#E0A070', '#B97747', '#8A5230', '#5E3620']
export const CHEVEUX = ['#2B2118', '#5B3A1E', '#A8652A', '#E8B04A', '#D9482B', '#C9C9C9', '#FF86D0', '#4B7BE5']
export const PULLS = ['#D33131', '#2F8F3A', '#2B70C9', '#7A4FB5', '#F2A900', '#3C3C3C']
export const NB = { c: 9, y: 8, a: 15 }
/** Les décos dans l'ordre où on les propose : rien, puis Noël d'abord. */
export const DECOS = [0, 1, 9, 10, 2, 7, 11, 14, 12, 5, 13, 3, 8, 4, 6]

const nb = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max ? v : 0)

export const hasard = (): AvatarT => {
  const r = (n: number) => Math.floor(Math.random() * n)
  return { f: r(FONDS.length), p: r(PEAUX.length), c: r(NB.c), k: r(CHEVEUX.length), y: r(NB.y), a: 1 + r(NB.a - 1), h: r(PULLS.length) }
}

// Têtes un peu carrées, aplats de couleur, une seule ombre : dessin original.
function Cheveux({ c, k }: { c: number; k: string }) {
  switch (c) {
    case 0: return <path d="M27 44c-2-20 9-28 23-28s25 8 23 28c-4-7-8-11-13-12-9 4-21 4-25 0-4 2-6 6-8 12z" fill={k} />
    case 1: return <path d="M25 46c-4-22 10-32 27-31 9 0 20 6 21 17 1 5 1 9 0 14-3-6-4-10-6-14-10 3-22 2-30-3-6 4-9 9-12 17z" fill={k} />
    case 2: return <g fill={k}><circle cx="31" cy="31" r="10" /><circle cx="42" cy="22" r="11" /><circle cx="56" cy="21" r="11" /><circle cx="68" cy="29" r="10" /><circle cx="73" cy="40" r="7" /><circle cx="27" cy="41" r="7" /></g>
    case 3: return <path d="M24 74c-5-30-4-59 26-59s31 29 26 59l-9 2c2-14 3-28 0-40-12 1-24-2-30-9-5 10-6 30-4 49z" fill={k} />
    case 4: return <g fill={k}><circle cx="50" cy="11" r="9" /><path d="M27 42c-1-18 9-26 23-26s24 8 23 26c-5-9-13-13-23-13s-18 4-23 13z" /></g>
    case 5: return <g fill={k}><circle cx="22" cy="34" r="10" /><circle cx="78" cy="34" r="10" /><path d="M27 42c-1-18 9-26 23-26s24 8 23 26c-4-8-11-12-23-16-12 4-19 8-23 16z" /></g>
    case 6: return <path d="M44 25c-1-9 3-15 9-17-1 4 0 6 4 8-2 3-1 6 1 9-4 3-10 3-14 0z" fill={k} />
    case 7: return <path d="M26 58c-6-28 4-43 24-43s30 15 24 43c-3 2-6 2-8 0 2-9 1-17-1-22H35c-2 5-3 13-1 22-2 2-5 2-8 0z" fill={k} />
    default: return null
  }
}

function Visage({ y }: { y: number }) {
  const o = '#2F2A26'
  const yeux = (r = 3.4) => <g fill={o}><circle cx="41" cy="48" r={r} /><circle cx="59" cy="48" r={r} /></g>
  const sourire = <path d="M42 60q8 8 16 0" stroke={o} strokeWidth="3" fill="none" strokeLinecap="round" />
  const rire = <><path d="M40 58h20c0 8-4 12-10 12s-10-4-10-12z" fill="#7A2323" /><path d="M43 58h14v3H43z" fill="#fff" /></>
  switch (y) {
    case 0: return <>{yeux()}{sourire}</>
    case 1: return <>{yeux()}{rire}</>
    case 2: return <><path d="M36 48q5-6 10 0M54 48q5-6 10 0" stroke={o} strokeWidth="3" fill="none" strokeLinecap="round" />{rire}</>
    case 3: return <><circle cx="41" cy="48" r="3.4" fill={o} /><path d="M54 48h10" stroke={o} strokeWidth="3" strokeLinecap="round" />{sourire}</>
    case 4: return <><g fill="#fff"><circle cx="41" cy="48" r="7" /><circle cx="59" cy="48" r="7" /></g>{yeux(3)}<ellipse cx="50" cy="64" rx="4" ry="5" fill="#7A2323" /></>
    case 5: return <>{yeux()}<path d="M35 41l11 3M65 41l-11 3" stroke={o} strokeWidth="3" strokeLinecap="round" /><path d="M43 63h14" stroke={o} strokeWidth="3" strokeLinecap="round" /></>
    case 6: return <>{yeux()}<path d="M36 61c4-5 10-5 14-1 4-4 10-4 14 1-4 4-10 4-14 1-4 3-10 3-14-1z" fill={o} /></>
    default: return <><path d="M36 47h10M54 47h10" stroke={o} strokeWidth="3" strokeLinecap="round" /><path d="M44 62q8 4 13-2" stroke={o} strokeWidth="3" fill="none" strokeLinecap="round" /></>
  }
}

/** Pris sur le fait : les yeux écarquillés, dessinés sous les accessoires. */
function YeuxRonds() {
  return <g>
    <path d="M32 37q7-6 14-2M68 37q-7-6-14-2" stroke="#2F2A26" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    <g fill="#fff" stroke="#2F2A26" strokeWidth="1.2"><circle cx="40.5" cy="48" r="8.6" /><circle cx="59.5" cy="48" r="8.6" /></g>
    <g fill="#2F2A26"><circle cx="40.5" cy="48.5" r="3.5" /><circle cx="59.5" cy="48.5" r="3.5" /></g>
    <g fill="#fff"><circle cx="42" cy="47" r="1.2" /><circle cx="61" cy="47" r="1.2" /></g>
  </g>
}
/** La bouche grande ouverte, par-dessus tout : même la barbe du Père Noël ne la cache pas. */
const BoucheBee = () => <g><ellipse cx="50" cy="66" rx="6" ry="7.6" fill="#5E1717" /><path d="M45.4 70.6q4.6-4 9.2 0-4.6 5.8-9.2 0z" fill="#E0605E" /></g>

/** Ce qui couvrirait les yeux remonte sur le front. */
const remonte = (a: number) => a === 6 ? 'translate(0 -19)' : a === 14 ? 'translate(0 -8)' : undefined

function Accessoire({ a }: { a: number }) {
  switch (a) {
    case 1: return <g><path d="M25 33C27 12 45 4 62 9c13 4 20 14 21 27-6-6-10-7-15-7z" fill="#E02F2F" /><rect x="22" y="28" width="56" height="11" rx="5.5" fill="#fff" /><circle cx="83" cy="38" r="7" fill="#fff" /></g>
    case 2: return <g><g stroke="#8A5A2B" strokeWidth="5" fill="none" strokeLinecap="round"><path d="M35 20C31 12 26 9 20 8M29 12c0-4 1-7 3-9M65 20c4-8 9-11 15-12M71 12c0-4-1-7-3-9" /></g><path d="M27 31q23-14 46 0" stroke="#D33131" strokeWidth="5" fill="none" strokeLinecap="round" /></g>
    case 3: return <path d="M29 30l-3-20 13 9 11-14 11 14 13-9-3 20z" fill="#FFC800" stroke="#E5A800" strokeWidth="2" strokeLinejoin="round" />
    case 4: return <g fill="none" stroke="#2F2A26" strokeWidth="3.5"><circle cx="40" cy="48" r="9" fill="#ffffff66" /><circle cx="60" cy="48" r="9" fill="#ffffff66" /><path d="M49 47h2" /></g>
    case 5: return <g><path d="M24 34c0-16 11-24 26-24s26 8 26 24z" fill="#2B70C9" /><rect x="21" y="28" width="58" height="11" rx="5.5" fill="#84D8FF" /><circle cx="50" cy="8" r="7" fill="#fff" /></g>
    case 6: return <g><path d="M31 43h38c2 12-4 15-10 15-5 0-7-4-9-7-2 3-4 7-9 7-6 0-12-3-10-15z" fill="#2F2A26" /><path d="M37 47l5 5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /></g>
    case 7: return <g><path d="M27 34C30 14 42 5 50 2c8 3 20 12 23 32z" fill="#46A302" /><path d="M22 36l7-9 7 7 7-7 7 7 7-7 7 7 7-7 7 9z" fill="#FF4B4B" /><circle cx="50" cy="4" r="5" fill="#FFC800" /></g>
    case 8: return <g fill="#FF86D0"><path d="M66 24c-9-9-14-6-13 1 0 6 6 8 13 3zM68 24c9-9 14-6 13 1 0 6-6 8-13 3z" /><circle cx="67" cy="26" r="4" fill="#D94FA4" /></g>
    // Le Père Noël en entier : bonnet et barbe.
    case 9: return <g><path d="M27 48c-2 28 8 42 23 42s25-14 23-42c-2 7-6 10-11 10-4-4-9-4-12-1-3-3-8-3-12 1-5 0-9-3-11-10z" fill="#fff" /><path d="M44 66q6 5 12 0" stroke="#D98A8A" strokeWidth="3" fill="none" strokeLinecap="round" /><Accessoire a={1} /></g>
    // Rodolphe : des bois et le nez qui brille.
    case 10: return <g><Accessoire a={2} /><circle cx="50" cy="55" r="6.5" fill="#FF2E2E" /><circle cx="48" cy="53" r="2" fill="#fff" /></g>
    case 11: return <g><path d="M50 1l12 14h-5l15 18H28l15-18h-5z" fill="#2F8F3A" stroke="#246E2D" strokeWidth="2" strokeLinejoin="round" /><circle cx="46" cy="19" r="2.8" fill="#FF4B4B" /><circle cx="56" cy="26" r="2.8" fill="#FFC800" /><circle cx="39" cy="28" r="2.8" fill="#84D8FF" /><path d="M50-6l2.4 5 5.4.6-4 3.8 1 5.4L50 6.2l-4.8 2.6 1-5.4-4-3.8 5.4-.6z" fill="#FFC800" /></g>
    case 12: return <g><rect x="33" y="-1" width="34" height="30" rx="4" fill="#2F2A26" /><rect x="33" y="18" width="34" height="8" fill="#E02F2F" /><rect x="22" y="26" width="56" height="8" rx="4" fill="#2F2A26" /><path d="M60 20c5-6 10-5 11-1-3 4-7 4-11 1z" fill="#58CC02" /><circle cx="59" cy="21" r="3" fill="#FFC800" /></g>
    case 13: return <g><path d="M24 46C22 22 36 14 50 14s28 8 26 32" stroke="#C81E1E" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="24" cy="51" r="11" fill="#FF4B4B" /><circle cx="76" cy="51" r="11" fill="#FF4B4B" /><circle cx="22" cy="48" r="4" fill="#FF9C9C" /><circle cx="74" cy="48" r="4" fill="#FF9C9C" /></g>
    // Une guirlande allumée autour de la tête.
    case 14: return <g><path d="M25 33q8 8 13-1 6 8 12-1 6 9 12 1 6 9 13 1" stroke="#246E2D" strokeWidth="3.5" fill="none" strokeLinecap="round" />{['#FF4B4B', '#FFC800', '#1CB0F6', '#FF86D0', '#FF9600'].map((c, i) => <ellipse key={c} cx={27 + i * 11.5} cy={i % 2 ? 40 : 38} rx="4" ry="5.5" fill={c} />)}</g>
    default: return null
  }
}

/** `surpris` : bouche bée et yeux écarquillés, quelle que soit la tête choisie par le joueur. */
export function Avatar({ a, taille = 64, gris = false, cadre = true, surpris = false }: { a: Partial<AvatarT>; taille?: number; gris?: boolean; cadre?: boolean; surpris?: boolean }) {
  const peau = PEAUX[nb(a.p, PEAUX.length)]
  const acc = nb(a.a, NB.a)
  const chapeau = [1, 5, 7, 9, 11, 12].includes(acc)
  const c = nb(a.c, NB.c)
  return (
    <svg viewBox="0 0 100 100" width={taille} height={taille} aria-hidden style={{ flexShrink: 0, filter: gris ? 'grayscale(1) opacity(.45)' : undefined, borderRadius: cadre ? '50%' : 0 }}>
      {cadre && <rect width="100" height="100" fill={FONDS[nb(a.f, FONDS.length)]} />}
      <g transform="translate(0 6)">
        <path d="M18 100c0-18 14-24 32-24s32 6 32 24z" fill={PULLS[nb(a.h, PULLS.length)]} />
        <path d="M42 66h16v13q-8 7-16 0z" fill={peau} />
        <path d="M42 70q8 7 16 0v5q-8 5-16 0z" fill="#00000022" />
        <circle cx="26" cy="51" r="6" fill={peau} /><circle cx="74" cy="51" r="6" fill={peau} />
        <rect x="28" y="22" width="44" height="52" rx="19" fill={peau} />
        <g>
          <Cheveux c={chapeau && (c === 4 || c === 6 || c === 2) ? 0 : c} k={CHEVEUX[nb(a.k, CHEVEUX.length)]} />
        </g>
        {surpris ? <>
          <YeuxRonds />
          {nb(a.y, NB.y) === 6 && <path d="M36 58c4-5 10-5 14-1 4-4 10-4 14 1-4 4-10 4-14 1-4 3-10 3-14-1z" fill="#2F2A26" />}
          <g transform={remonte(acc)}><Accessoire a={acc} /></g>
          <BoucheBee />
        </> : <><Visage y={nb(a.y, NB.y)} /><Accessoire a={acc} /></>}
      </g>
    </svg>
  )
}

// Une même frimousse par ligne, qui change de tenue : l'exemple vaut mieux qu'une consigne.
const DEFILE: AvatarT[] = [
  { f: 4, p: 1, c: 3, k: 3, y: 1, a: 1, h: 0 }, { f: 1, p: 4, c: 2, k: 0, y: 2, a: 10, h: 4 }, { f: 3, p: 0, c: 1, k: 5, y: 3, a: 9, h: 0 },
  { f: 6, p: 2, c: 7, k: 1, y: 0, a: 11, h: 0 }, { f: 7, p: 3, c: 5, k: 6, y: 2, a: 14, h: 3 }, { f: 2, p: 5, c: 0, k: 0, y: 1, a: 12, h: 2 },
  { f: 8, p: 1, c: 4, k: 4, y: 4, a: 7, h: 1 }, { f: 5, p: 0, c: 3, k: 7, y: 6, a: 13, h: 2 },
]
/** Un personnage qui change de tête toutes les deux secondes. */
export function AvatarVivant({ taille, depart = 0, bord = 0 }: { taille: number; depart?: number; bord?: number }) {
  const calme = useReducedMotion()
  const [i, setI] = useState(depart)
  useEffect(() => { const t = setInterval(() => setI((x) => x + 1), 1900 + depart * 130); return () => clearInterval(t) }, [depart])
  return (
    <motion.span key={i} className="block shrink-0 rounded-full" style={bord ? { border: `${bord}px solid #fff` } : undefined} initial={i === depart || calme ? false : { transform: 'scale(0.86) rotate(-7deg)' }} animate={{ transform: 'scale(1) rotate(0deg)' }} transition={{ type: 'spring', duration: 0.5, bounce: 0.45 }}>
      <Avatar a={DEFILE[i % DEFILE.length]} taille={taille} />
    </motion.span>
  )
}
