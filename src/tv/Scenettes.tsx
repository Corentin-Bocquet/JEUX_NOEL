import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { heure } from '../lib/etat'
import { sons } from '../lib/sons'
import { Pepin } from '../ui/Pepin'

export const SORTIE = [0.23, 1, 0.32, 1] as const
export const GLISSE = [0.77, 0, 0.175, 1] as const

/** Vrai si la scène vient de commencer : une télé rechargée ne rejoue pas l'animation. */
export const frais = (debut: number | null, ms: number) => !!debut && heure() - debut < ms

/** Le secret arrive sous pli cacheté : le sceau saute, le rabat s'ouvre, la lettre sort. */
export function Enveloppe({ debut }: { debut: number | null }) {
  const calme = useReducedMotion()
  const [la, setLa] = useState(() => !calme && frais(debut, 900))
  useEffect(() => {
    if (!la) return
    const t = [setTimeout(sons.sceau, 650), setTimeout(sons.papier, 900), setTimeout(() => setLa(false), 2300)]
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  if (!la) return null
  return (
    <motion.div data-pose data-enveloppe className="absolute -inset-x-[300px] inset-y-0 z-30 grid place-items-center overflow-hidden bg-violet-f" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.95, duration: 0.3 }}>
      <motion.div className="relative h-[540px] w-[880px]" style={{ perspective: 1600 }} initial={{ transform: 'translateY(900px) rotate(-8deg)' }} animate={{ transform: 'translateY(90px) rotate(0deg)' }} transition={{ type: 'spring', duration: 0.7, bounce: 0.25 }}>
        <span className="absolute inset-0 rounded-[36px] bg-[#C81E1E]" />
        <motion.span className="absolute inset-x-[60px] top-[30px] grid h-[440px] content-start justify-items-center gap-9 rounded-[24px] bg-white px-16 pt-14" style={{ zIndex: 2 }} initial={{ transform: 'translateY(0px)' }} animate={{ transform: 'translateY(-300px)' }} transition={{ delay: 1.15, duration: 0.6, ease: SORTIE }}>
          <Pepin humeur="malin" taille={150} />
          {[1, 0.86, 0.6].map((l) => <span key={l} className="h-[24px] rounded-full bg-trait" style={{ width: `${l * 100}%` }} />)}
        </motion.span>
        <svg viewBox="0 0 880 540" className="absolute inset-0" style={{ zIndex: 3 }} aria-hidden>
          <path d="M0 60L440 330 880 60V504q0 36-36 36H36q-36 0-36-36z" fill="#FF4B4B" />
          <path d="M8 528L380 268q60-40 120 0l372 260q-12 12-28 12H36q-16 0-28-12z" fill="#E02F2F" />
        </svg>
        <motion.svg viewBox="0 0 880 340" className="absolute inset-x-0 top-0" style={{ transformOrigin: '50% 0', backfaceVisibility: 'visible' }} aria-hidden initial={{ transform: 'rotateX(0deg)', zIndex: 4 }} animate={{ transform: 'rotateX(180deg)', zIndex: 1 }} transition={{ transform: { delay: 0.85, duration: 0.4, ease: GLISSE }, zIndex: { delay: 1.05, duration: 0 } }}>
          <path d="M36 0H844q36 0 36 36L486 312q-46 34-92 0L0 36Q0 0 36 0z" fill="#FF6B6B" />
        </motion.svg>
        <motion.span className="absolute top-[230px] left-[365px] grid size-[150px] place-items-center rounded-full bg-or text-[84px] leading-none font-black text-white" style={{ zIndex: 5, boxShadow: '0 9px 0 #D79B00' }} initial={{ opacity: 1, transform: 'translateY(0px) rotate(0deg)' }} animate={{ opacity: 0, transform: 'translateY(260px) rotate(50deg)' }} transition={{ delay: 0.65, duration: 0.45, ease: SORTIE }}>?</motion.span>
      </motion.div>
    </motion.div>
  )
}

/** Trois bonnes réponses de suite : l'avatar prend feu. */
export function Flammes({ taille }: { taille: number }) {
  const t = taille * 1.38
  return (
    <svg aria-hidden data-dessin viewBox="0 0 150 150" width={t} height={t} className="pointer-events-none absolute" style={{ left: (taille - t) / 2, top: taille - t * 0.94 }}>
      <path className="flamme" d="M75 146C36 146 12 122 12 88c0-20 10-30 14-46 9 6 12 13 13 21C44 44 58 34 60 8c17 9 27 23 28 39 6-5 9-11 9-20 16 13 21 26 21 38 5-4 7-9 7-15 9 12 13 24 13 38 0 34-24 58-63 58z" fill="#FF9600" />
      <path className="flamme flamme-b" d="M75 146c-32 0-52-20-52-50 0-15 7-24 10-36 8 5 10 11 11 17 5-15 16-23 19-42 13 8 19 19 20 32 5-4 8-9 9-16 11 10 16 20 16 31 4-3 6-7 7-12 7 9 11 18 11 28 0 29-19 48-51 48z" fill="#FFC800" />
    </svg>
  )
}

/** Personne n'a trouvé : une boule de neige s'écrase sur l'écran, puis glisse. */
export function BouleDeNeige({ debut, delai }: { debut: number | null; delai: number }) {
  const calme = useReducedMotion()
  const [etat, setEtat] = useState<'attend' | 'vole' | 'eclate' | 'fini'>(() => (!calme && frais(debut, delai) ? 'attend' : 'fini'))
  useEffect(() => {
    if (etat !== 'attend') return
    const d = Math.max(0, delai - (heure() - debut!))
    const t = [setTimeout(() => { setEtat('vole'); sons.lancer() }, d), setTimeout(() => { setEtat('eclate'); sons.neige() }, d + 420), setTimeout(() => setEtat('fini'), d + 2900)]
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  if (etat === 'attend' || etat === 'fini') return null
  return (
    <div data-pose data-boule={etat} aria-hidden className="pointer-events-none absolute inset-0 z-40 grid place-items-center">
      {etat === 'vole' ? (
        <motion.svg viewBox="0 0 200 200" width={560} initial={{ transform: 'translate(620px, 560px) scale(0.12)' }} animate={{ transform: 'translate(0px, 0px) scale(1)' }} transition={{ duration: 0.42, ease: 'linear' }}>
          <circle cx="100" cy="100" r="96" fill="#EAFBFF" /><path d="M176 42a96 96 0 0 1-134 130 100 100 0 0 0 134-130z" fill="#BFEAF7" /><circle cx="66" cy="66" r="13" fill="#fff" /><circle cx="104" cy="48" r="7" fill="#fff" />
        </motion.svg>
      ) : (
        <motion.div initial={{ opacity: 1, transform: 'translateY(0px)' }} animate={{ opacity: 0, transform: 'translateY(420px)' }} transition={{ delay: 1.1, duration: 1.3, ease: GLISSE }}>
          <motion.svg viewBox="0 0 600 520" width={1180} initial={{ transform: 'scale(0.55)' }} animate={{ transform: 'scale(1)' }} transition={{ duration: 0.22, ease: SORTIE }}>
            <path d={ECLAT} fill="#BFEAF7" transform="translate(0 12)" /><path d={ECLAT} fill="#F1FCFF" />
            {[[60, 90, 20], [540, 120, 26], [96, 420, 17], [508, 408, 21], [318, 22, 16], [30, 268, 13], [574, 290, 14]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#F1FCFF" />)}
            <path d="M190 190q40-50 110-48M330 340q52 6 86-34" stroke="#D5F3FB" strokeWidth="16" strokeLinecap="round" fill="none" />
          </motion.svg>
        </motion.div>
      )}
    </div>
  )
}
const ECLAT = 'M300 70c28 0 34-44 66-34 30 10 6 52 34 66 32 16 62-30 88-6 26 26-28 50-18 82 10 30 74 14 76 50 2 34-62 24-70 56-8 34 48 54 26 84-24 30-60-18-92 2-26 16 2 66-32 78-34 10-36-44-70-44s-32 62-66 54c-36-10-4-64-32-84-28-18-62 32-90 4-26-30 32-50 24-84-8-32-76-20-74-56 4-36 66-14 78-46 12-30-46-58-18-84 28-24 56 28 86 10 26-16 4-62 34-70 32-6 24 38 50 22z'

export const Renne = ({ x, nez }: { x: number; nez?: boolean }) => (
  <g transform={`translate(${x} 0)`}>
    <g stroke="#6E4520" strokeWidth="13" strokeLinecap="round" fill="none"><path className="patte" d="M52 168l-28 46" /><path className="patte patte-b" d="M136 168l32 42" /></g>
    <g stroke="#8A5A2B" strokeWidth="13" strokeLinecap="round" fill="none"><path className="patte patte-b" d="M66 170l-6 50" /><path className="patte" d="M124 170l8 50" /></g>
    <path d="M28 142q-20-4-20-20 18-2 26 12z" fill="#fff" />
    <rect x="26" y="112" width="128" height="66" rx="33" fill="#A8703A" /><path d="M50 178q46 0 80-6 24-8 24-28 0 34-33 34z" fill="#8A5A2B" />
    <path d="M116 140l34-74 34 14-22 74z" fill="#A8703A" /><path d="M121 126l44 18" stroke="#FF4B4B" strokeWidth="13" strokeLinecap="round" /><circle cx="150" cy="146" r="8" fill="#FFC800" />
    <g stroke="#6E4520" strokeWidth="8" strokeLinecap="round" fill="none"><path d="M158 52q-20-16-16-42M149 34q-14 0-20-12M174 50q0-24 18-38M178 32q12 4 22-4" /></g>
    <path d="M146 58l-22-10q4 20 20 22z" fill="#8A5A2B" /><rect x="142" y="46" width="78" height="46" rx="23" fill="#A8703A" /><circle cx="178" cy="64" r="5" fill="#2F2A26" />
    <circle cx="217" cy="70" r={nez ? 13 : 9} fill={nez ? '#FF2E2E' : '#2F2A26'} />{nez && <circle cx="213" cy="66" r="4" fill="#fff" />}
  </g>
)

/** Le traîneau de Pépin traverse l'écran quand un jeu commence. */
export function Traineau({ fini }: { fini: () => void }) {
  useEffect(() => { sons.grelots(); const t = setTimeout(fini, 3300); return () => clearTimeout(t) }, []) // eslint-disable-line
  return (
    <motion.div data-pose data-traineau aria-hidden className="pointer-events-none absolute top-0 left-0 z-40 w-[1120px]"
      initial={{ transform: 'translate(-1250px, 760px) rotate(-13deg)' }} animate={{ transform: 'translate(2150px, 40px) rotate(-13deg)' }} transition={{ duration: 3.1, ease: 'linear' }}>
      <svg viewBox="0 0 1000 260" className="galop block w-full overflow-visible">
        {[[-60, 206, 9], [-120, 170, 13], [-170, 222, 7], [-230, 190, 10], [-300, 214, 6], [-20, 236, 6]].map(([x, y, r]) => <path key={x} d={`M${x} ${y - r * 2}l${r * 0.6} ${r * 1.4} ${r * 1.4} ${r * 0.6}-${r * 1.4} ${r * 0.6}-${r * 0.6} ${r * 1.4}-${r * 0.6}-${r * 1.4}-${r * 1.4}-${r * 0.6} ${r * 1.4}-${r * 0.6}z`} fill="#FFE05C" />)}
        <path d="M300 150Q420 176 545 140M300 150Q580 206 815 140" stroke="#6E1010" strokeWidth="6" fill="none" />
        <path d="M46 92c-26-44 40-72 60-36 22-10 46 6 40 40l-14 52H64z" fill="#8A5A2B" /><path d="M70 62l54 8" stroke="#FFC800" strokeWidth="9" strokeLinecap="round" />
        <rect x="112" y="60" width="44" height="60" rx="7" fill="#1CB0F6" transform="rotate(12 134 90)" /><path d="M136 58l-9 60" stroke="#fff" strokeWidth="9" />
        <foreignObject x="158" y="-6" width="140" height="150"><Pepin humeur="fete" taille={132} /></foreignObject>
        <path d="M22 78q4-20 24-12 14 6 14 26 0 26 34 26h150q40 0 52-46 4-16 20-12 16 4 12 22-14 96-104 96H112C50 178 14 132 22 78z" fill="#E02F2F" /><path d="M34 122q22 34 78 34h112q70 0 96-60-14 82-96 82H112q-58 0-78-56z" fill="#B82020" />
        <path d="M24 74q6-14 22-8M300 62q12-12 28 0" stroke="#FFC800" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M108 178v32M230 178v32M40 214h262q42 0 44-38" stroke="#FFC800" strokeWidth="13" strokeLinecap="round" fill="none" />
        <Renne x={520} /><Renne x={770} nez />
      </svg>
    </motion.div>
  )
}

/** Plus que dix secondes à la barre : l'accusé transpire. */
export function Sueur() {
  return (
    <svg data-dessin data-sueur aria-hidden viewBox="0 0 470 470" className="pointer-events-none absolute inset-[14px]">
      {[[96, 150, 0], [368, 140, 0.35], [62, 236, 0.7], [402, 226, 0.15], [132, 92, 0.5], [336, 84, 0.85]].map(([x, y, d]) => (
        <g key={x} transform={`translate(${x} ${y})`}><g className="goutte" style={{ animationDelay: `${-d}s` }}><path d="M0-24C13-4 17 4 17 13a17 17 0 0 1-34 0C-17 4-13-4 0-24z" fill="#84D8FF" stroke="#1CB0F6" strokeWidth="4" /><circle cx="-6" cy="12" r="4" fill="#fff" /></g></g>
      ))}
    </svg>
  )
}
