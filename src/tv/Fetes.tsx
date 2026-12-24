import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ajusterMots, useReste } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Joueur } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Pepin } from '../ui/Pepin'
import { Sapin } from './Sapin'
import { frais, GLISSE, Renne, SORTIE } from './Scenettes'
import { heure } from '../lib/etat'

/** Une scène qui se joue une seule fois, `delai` ms après le début de la phase. Une télé rechargée ne la rejoue pas. */
function useScene(debut: number | null, delai: number, duree: number, son?: () => void) {
  const calme = useReducedMotion()
  const [etat, setEtat] = useState<'attend' | 'joue' | 'fini'>(() => (!calme && frais(debut, delai) ? 'attend' : 'fini'))
  useEffect(() => {
    if (etat !== 'attend') return
    const d = Math.max(0, delai - (heure() - debut!))
    const t = [setTimeout(() => { setEtat('joue'); son?.() }, d), setTimeout(() => setEtat('fini'), d + duree)]
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  return etat === 'joue'
}

/** Le marteau du juge : il s'arme, frappe la barre pile au verdict, puis repart. */
export function MarteauGeant({ debut, coup }: { debut: number | null; coup: number }) {
  const la = useScene(debut, coup - 620, 1500)
  if (!la) return null
  return (
    <motion.svg data-pose data-marteau aria-hidden viewBox="0 0 900 420" width={1080} className="pointer-events-none absolute top-[196px] left-[890px] z-30 overflow-visible" style={{ transformOrigin: '96% 62%' }}
      initial={{ opacity: 0, transform: 'rotate(38deg)' }} animate={{ opacity: [0, 1, 1, 1, 1, 0], transform: ['rotate(38deg)', 'rotate(62deg)', 'rotate(0deg)', 'rotate(7deg)', 'rotate(0deg)', 'rotate(30deg)'] }}
      transition={{ duration: 1.45, times: [0, 0.31, 0.428, 0.5, 0.57, 1], ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn', 'easeInOut'] }}>
      <rect x="190" y="222" width="690" height="62" rx="31" fill="#B8712E" /><path d="M190 256h690q0 28-31 28H190z" fill="#8F5420" />
      <rect x="800" y="210" width="86" height="86" rx="30" fill="#8F5420" />
      <rect x="30" y="86" width="250" height="334" rx="34" fill="#D9924A" /><path d="M200 86h46q34 0 34 34v266q0 34-34 34h-46z" fill="#B8712E" />
      <rect x="14" y="110" width="282" height="52" rx="20" fill="#FFC800" /><rect x="14" y="344" width="282" height="52" rx="20" fill="#FFC800" />
      <path d="M210 110h66q20 0 20 20v12q0 20-20 20h-66zM210 344h66q20 0 20 20v12q0 20-20 20h-66z" fill="#E5A800" />
    </motion.svg>
  )
}

/** La bougie des cinq dernières secondes : elle fond, puis s'éteint dans un filet de fumée. */
export function Bougie({ s, taille = 96 }: { s: number; taille?: number }) {
  const h = Math.max(0, Math.min(5, s)) / 5
  const avant = useRef(s)
  useEffect(() => { if (s === 0 && avant.current > 0) sons.souffle(); avant.current = s }, [s])
  const y = 72 * (1 - h), glisse = 'transform 1000ms linear'
  return (
    <svg data-dessin data-bougie={s === 0 ? 'eteinte' : 'allumee'} aria-hidden viewBox="0 0 100 150" width={taille} height={taille * 1.5} className="shrink-0 overflow-visible">
      <clipPath id="cire"><rect x="-10" y="-40" width="120" height="176" /></clipPath>
      <g clipPath="url(#cire)"><g style={{ transform: `translateY(${y}px)`, transition: glisse }}>
        <path d="M28 56q22-10 44 0v96H28z" fill="#FF4B4B" /><path d="M56 52q10 1 16 4v96H56z" fill="#E02F2F" />
        <path d="M28 56q22-10 44 0v18q-5 10-10 0-6-6-9 6-4 12-9 0-5-12-9-2-4 8-7-2z" fill="#fff" />
        <path d="M50 54V42" stroke="#3C3C3C" strokeWidth="5" strokeLinecap="round" />
        {s > 0 ? <g className="flamme" style={{ transformBox: 'fill-box' }}><path d="M50 2c14 14 20 22 20 32a20 20 0 0 1-40 0C30 24 36 16 50 2z" fill="#FF9600" /><path d="M50 18c7 8 10 12 10 18a10 10 0 0 1-20 0c0-6 3-10 10-18z" fill="#FFE05C" /></g>
          : [0, 0.7, 1.4].map((d) => <path key={d} className="fumee" style={{ animationDelay: `${d}s` }} d="M50 36q-12-10 0-20t0-22" stroke="#A9B4BF" strokeWidth="6" strokeLinecap="round" fill="none" />)}
      </g></g>
      <path d="M12 132h76q-4 16-18 16H30q-14 0-18-16z" fill="#FFC800" /><path d="M62 132h26q-4 16-18 16h-8z" fill="#E5A800" />
    </svg>
  )
}

/** Tout le monde a trouvé : Pépin prend la tête de la chenille, qui traverse l'écran. */
export function Chenille({ joueurs, debut, delai }: { joueurs: Joueur[]; debut: number | null; delai: number }) {
  const large = 148, longueur = (joueurs.length + 1) * large
  const duree = (2520 + longueur) / 620
  const la = useScene(debut, delai, duree * 1000, sons.chenille)
  if (!la) return null
  return (
    <div data-pose data-chenille aria-hidden className="pointer-events-none absolute -inset-x-[300px] inset-y-0 z-40 overflow-hidden">
      <motion.div className="absolute bottom-[40px] left-0 flex flex-row-reverse" style={{ width: longueur }} initial={{ transform: `translateX(${-longueur}px)` }} animate={{ transform: 'translateX(2520px)' }} transition={{ duration: duree, ease: 'linear' }}>
        {[null, ...joueurs].map((j, i) => (
          <span key={j?.id ?? 'pepin'} className="chenille relative grid shrink-0 justify-items-center" style={{ width: large, animationDelay: `${(i % 2) * -0.29}s` }}>
            {j && <svg viewBox="0 0 148 60" width={large} className="absolute top-[84px] left-[74px] z-10 overflow-visible"><path d="M10 30Q60 50 104 22" stroke="#FFC48C" strokeWidth="17" strokeLinecap="round" fill="none" /><circle cx="106" cy="21" r="14" fill="#fff" /></svg>}
            <span className="relative rounded-full border-[7px] border-white">{j ? <Avatar a={j.avatar} taille={130} /> : <Pepin humeur="fete" taille={136} />}</span>
            <svg viewBox="0 0 100 60" width={100} className="-mt-3 overflow-visible"><g stroke="#3C3C3C" strokeWidth="15" strokeLinecap="round"><path className="patte" d="M34 4v34" /><path className="patte patte-b" d="M66 4v34" /></g></svg>
          </span>
        ))}
      </motion.div>
    </div>
  )
}

/** Égalité parfaite : deux rennes tirent à la corde, elle casse, et tout le monde tombe. */
export function Corde({ debut, delai }: { debut: number | null; delai: number }) {
  const la = useScene(debut, delai, 3900)
  useEffect(() => { if (!la) return; const t = [setTimeout(sons.corde, 1900), setTimeout(sons.chute, 2280)]; return () => t.forEach(clearTimeout) }, [la])
  if (!la) return null
  const tire = { duration: 1.9, times: [0, 0.2, 0.4, 0.6, 0.8, 1], ease: 'easeInOut' as const }
  const va = [0, -46, 40, -58, 52, 0].map((x) => `translateX(${x}px)`)
  const renne = (cote: 1 | -1) => (
    <g transform={cote > 0 ? 'translate(120 150)' : 'translate(1800 150) scale(-1 1)'}>
      <motion.g style={{ transformBox: 'fill-box', transformOrigin: '50% 50%' }} initial={{ transform: 'translateY(0px) rotate(0deg)' }} animate={{ transform: ['translateY(0px) rotate(0deg)', 'translateY(-10px) rotate(-96deg)', 'translateY(20px) rotate(-86deg)'] }} transition={{ delay: 1.95, duration: 0.55, times: [0, 0.7, 1], ease: 'easeOut' }}>
        <g transform="scale(2.55)"><Renne x={0} nez={cote > 0} /></g>
      </motion.g>
    </g>
  )
  return (
    <motion.div data-corde aria-hidden className="absolute -inset-x-[300px] inset-y-0 z-30 grid justify-items-center overflow-hidden bg-violet-f" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 3.9, times: [0, 0.06, 0.9, 1] }}>
      <div className="rayons absolute top-[600px] -mt-[1300px] size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff1c 0 10deg, transparent 10deg 20deg)', animation: 'rayons 40s linear infinite' }} />
      <span className="combo relative mt-[56px] text-[170px] leading-none whitespace-nowrap">Égalité parfaite</span>
      <span className="absolute inset-x-0 bottom-0 block h-[210px] bg-white" />
      <svg viewBox="0 0 1920 860" width={1920} className="absolute bottom-[56px] overflow-visible">
        <motion.g initial={{ transform: 'translateX(0px)' }} animate={{ transform: va }} transition={tire}>
          <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 1.9, duration: 0.04 }}>
            <path d="M658 366Q960 386 1262 366" stroke="#E8C38A" strokeWidth="22" strokeLinecap="round" fill="none" /><path d="M658 366Q960 386 1262 366" stroke="#B8712E" strokeWidth="22" strokeDasharray="5 24" fill="none" />
            <path d="M936 374h48l8 78-32-22-32 22z" fill="#FF4B4B" />
          </motion.g>
          {[1, -1].map((c) => <motion.path key={c} d="M960 376Q900 454 800 422" transform={c < 0 ? 'translate(1920 0) scale(-1 1)' : undefined} stroke="#E8C38A" strokeWidth="22" strokeLinecap="round" fill="none" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ delay: 1.9, duration: 0.4, times: [0, 0.1, 1] }} />)}
          {renne(1)}{renne(-1)}
        </motion.g>
        {[[330, 420], [470, 360], [1450, 360], [1590, 420]].map(([x, y], i) => <motion.path key={x} d={`M${x} ${y}l10 24 26 3-20 17 6 26-22-14-22 14 6-26-20-17 26-3z`} fill="#FFC800" initial={{ opacity: 0, transform: 'translateY(60px)' }} animate={{ opacity: [0, 1, 1], transform: ['translateY(60px)', 'translateY(-20px)', 'translateY(0px)'] }} transition={{ delay: 2.35 + i * 0.05, duration: 0.5 }} />)}
      </svg>
    </motion.div>
  )
}

const Rose = () => <svg viewBox="0 0 60 130" width={62} aria-hidden><path d="M30 44q8 40-4 82" stroke="#2D8314" strokeWidth="7" strokeLinecap="round" fill="none" /><path d="M31 84q22-16 26 4-14 12-27 6z" fill="#46A302" /><circle cx="30" cy="28" r="26" fill="#FF4B4B" /><path d="M46 8a26 26 0 0 1-26 44 28 28 0 0 0 26-44z" fill="#D63030" /><path d="M30 38q-14-4-9-15 8-9 17-2 5 8-4 11-7 0-5-6" stroke="#A81414" strokeWidth="4.5" strokeLinecap="round" fill="none" /></svg>
const ROSES = [[60, 620, -30], [150, 860, 24], [40, 390, 40], [330, 900, 80], [500, 250, -60], [1330, 260, 56], [1520, 900, -84], [1700, 860, -20], [1790, 620, 36], [1800, 390, -50]]

/** Mime trouvé : le rideau tombe, puis se rouvre sur le mimeur qui salue sous les roses. */
export function Rideau({ children, joue }: { children: ReactNode; joue: boolean }) {
  const [etat, setEtat] = useState<'ferme' | 'ouvre' | 'fini'>(joue ? 'ferme' : 'fini')
  useEffect(() => {
    if (!joue) return
    sons.rideau()
    const t = [setTimeout(() => { setEtat('ouvre'); sons.rideau(); sons.applaudir() }, 850), setTimeout(() => setEtat('fini'), 1800)]
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  return (
    <>
      <div style={{ opacity: etat === 'ferme' ? 0 : 1 }} className="absolute inset-0">{children}
        {joue && etat !== 'ferme' && <div data-dessin aria-hidden className="pointer-events-none absolute inset-0">{ROSES.map(([x, y, r], i) => (
          <motion.span key={x} className="absolute block" style={{ left: x, top: y }} initial={{ opacity: 0, transform: `translate(${(960 - x) * 0.4}px, ${1100 - y}px) rotate(${r + 300}deg)` }} animate={{ opacity: 1, transform: `translate(0px, 0px) rotate(${r}deg)` }} transition={{ delay: 0.5 + i * 0.09, duration: 0.7, ease: SORTIE }}><Rose /></motion.span>
        ))}</div>}
      </div>
      {etat !== 'fini' && <div data-pose data-rideau={etat} aria-hidden className="pointer-events-none absolute -inset-x-[300px] inset-y-0 z-40 overflow-hidden">
        {[0, 1].map((d) => (
          <motion.span key={d} className={`absolute inset-y-0 block w-[52%] ${d ? 'right-0' : 'left-0'}`} style={{ background: 'repeating-linear-gradient(90deg, #C81E1E 0 70px, #A81414 70px 105px, #E02F2F 105px 175px)', borderBottom: '26px solid #FFC800' }}
            initial={{ transform: `translateX(${d ? 102 : -102}%)` }} animate={{ transform: etat === 'ouvre' ? `translateX(${d ? 102 : -102}%)` : 'translateX(0%)' }} transition={{ duration: etat === 'ouvre' ? 0.9 : 0.5, ease: GLISSE }} />
        ))}
        <svg viewBox="0 0 2520 130" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[130px] w-full"><path d={`M0 0h2520v60${Array.from({ length: 9 }, () => 'q-140 120-280 0').join('')}z`} fill="#A81414" stroke="#FFC800" strokeWidth="12" /></svg>
      </div>}
    </>
  )
}

/** Un nouvel invité arrive par la cheminée, couvert de suie, et se secoue. */
export function Cheminee({ taille, joue, children }: { taille: number; joue: boolean; children: ReactNode }) {
  const calme = useReducedMotion()
  const [la, setLa] = useState(joue && !calme)
  useEffect(() => {
    if (!la) return
    const t = [setTimeout(sons.pouf, 750), setTimeout(() => setLa(false), 2700)]
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  if (!la) return children
  const t = taille
  return (
    <span data-cheminee className="relative block" style={{ width: t, height: t, clipPath: `inset(${-t * 0.6}px ${-t * 0.4}px 0px ${-t * 0.4}px)` }}>
      <motion.span className="block" initial={{ transform: 'translateY(110%)' }} animate={{ transform: ['translateY(110%)', 'translateY(110%)', 'translateY(-34%)', 'translateY(-24%)', 'translateY(0%)'] }} transition={{ duration: 2.3, times: [0, 0.14, 0.34, 0.42, 1], ease: 'easeOut' }}>
        <span className="secoue relative block" style={{ animationDelay: '1s' }}>
          {children}
          <motion.svg viewBox="0 0 100 100" className="absolute inset-0" initial={{ opacity: 0.92 }} animate={{ opacity: 0 }} transition={{ delay: 1.15, duration: 0.7 }}>
            <circle cx="50" cy="50" r="50" fill="#2F2A26" opacity=".62" />{[[24, 34, 14], [70, 26, 17], [38, 72, 18], [78, 66, 13], [54, 48, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#2F2A26" />)}
          </motion.svg>
        </span>
      </motion.span>
      <motion.svg viewBox="0 0 120 60" width={t * 1.2} className="absolute bottom-0 overflow-visible" style={{ left: -t * 0.1 }} initial={{ transform: 'translateY(100%)' }} animate={{ transform: ['translateY(100%)', 'translateY(0%)', 'translateY(0%)', 'translateY(110%)'] }} transition={{ duration: 2.4, times: [0, 0.12, 0.72, 1], ease: 'easeInOut' }}>
        <rect x="12" y="16" width="96" height="44" fill="#B5452E" /><path d="M84 16h24v44H84z" fill="#963522" /><path d="M12 31h96M12 46h96M36 16v15M66 16v15M96 16v15M24 31v15M52 31v15M80 31v15M36 46v14M66 46v14M96 46v14" stroke="#E08A6E" strokeWidth="2.4" />
        <rect x="4" y="4" width="112" height="15" rx="4" fill="#8A2F1D" /><path d="M4 8q0-8 10-8h92q10 0 10 8-10 8-22 1-12 8-26 0-12 9-26 0-14 8-24 0-8 5-14-1z" fill="#fff" />
      </motion.svg>
      {[[-0.34, -0.3], [0.34, -0.36], [-0.44, 0.02], [0.44, -0.02], [0.02, -0.5]].map(([x, y], i) => (
        <motion.i key={i} className="absolute top-1/2 left-1/2 block rounded-full bg-[#4A423C]" style={{ width: t * 0.16, height: t * 0.16, margin: -t * 0.08 }} initial={{ opacity: 0, transform: 'translate(0px, 0px) scale(0.5)' }} animate={{ opacity: [0, 0.75, 0], transform: `translate(${x * t * 1.5}px, ${y * t * 1.4}px) scale(1.5)` }} transition={{ delay: 1.05 + (i % 3) * 0.16, duration: 0.8, ease: SORTIE }} />
      ))}
    </span>
  )
}

/** Dernier du classement final : un lutin lui apporte un chocolat chaud. */
export function Chocolat({ j, debut }: { j: Joueur; debut: number | null }) {
  const calme = useReducedMotion()
  const attente = !calme && frais(debut, 5200) ? Math.max(0, 5.2 - (heure() - debut!) / 1000) : 0
  const [d] = useState(attente)
  useEffect(() => { if (!d) return; const t = setTimeout(sons.chocolat, (d + 1.7) * 1000); return () => clearTimeout(t) }, [d])
  const pose = !d
  const tasse = <><path d="M6 26h44v24q0 16-16 16H22Q6 66 6 50z" fill="#FF4B4B" /><path d="M38 26h12v24q0 16-16 16h-4q8-6 8-20z" fill="#D63030" /><path d="M50 32q16 0 14 13-2 11-16 10" stroke="#D63030" strokeWidth="6" fill="none" /><ellipse cx="28" cy="26" rx="22" ry="6" fill="#6B3410" /><circle cx="22" cy="24" r="6" fill="#fff" /><circle cx="34" cy="23" r="5" fill="#FFE3EE" />{[18, 34].map((x, i) => <path key={x} className="fumee" style={{ animationDelay: `${i * 0.8}s` }} d={`M${x} 14q-7-6 0-12t0-12`} stroke="#A9B4BF" strokeWidth="4" strokeLinecap="round" fill="none" />)}</>
  return (
    <div data-chocolat className="absolute bottom-[34px] left-[318px] h-[300px] w-[256px]">
      <motion.div className="absolute right-0 bottom-0 grid w-[140px] justify-items-center gap-3" initial={pose ? false : { opacity: 0, transform: 'translateY(60px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ delay: d, type: 'spring', duration: 0.6, bounce: 0.3 }}>
        <Avatar a={j.avatar} taille={128} />
        <span className="text-center leading-none font-black" style={{ fontSize: ajusterMots(j.prenom, 136, 30) }}>{j.prenom}</span>
      </motion.div>
      <motion.svg data-pose aria-hidden viewBox="0 0 70 70" width={70} className="absolute right-[96px] bottom-[52px] z-10 overflow-visible" initial={pose ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: d + 1.7, duration: 0.15 }}>{tasse}</motion.svg>
      <motion.div data-pose aria-hidden className="absolute bottom-0 left-0" initial={pose ? false : { transform: 'translateX(-620px)' }} animate={{ transform: 'translateX(0px)' }} transition={{ delay: d + 0.3, duration: 1.4, ease: SORTIE }}>
        <svg viewBox="0 0 100 190" width={104} className="overflow-visible">
          <g stroke="#2D8314" strokeWidth="13" strokeLinecap="round"><path d="M40 146v28M60 146v28" /></g><path d="M22 184q0-14 16-14h10v14zM52 184v-14h14q14 0 14 14z" fill="#C81E1E" />
          <path d="M26 104h48l8 46H18z" fill="#46A302" /><path d="M58 104h16l8 46H60z" fill="#377F02" /><rect x="18" y="130" width="64" height="11" fill="#3C3C3C" /><rect x="42" y="127" width="17" height="17" rx="4" fill="#FFC800" />
          <path d="M70 112q16 8 24 4" stroke="#377F02" strokeWidth="13" strokeLinecap="round" /><circle cx="96" cy="115" r="8" fill="#F6BE9A" />
          <path d="M16 74Q2 58 0 62q4 20 18 24zM84 74q14-16 16-12-4 20-18 24z" fill="#F6BE9A" /><circle cx="50" cy="74" r="35" fill="#FFD3B0" /><circle cx="38" cy="74" r="4.4" fill="#3C3C3C" /><circle cx="62" cy="74" r="4.4" fill="#3C3C3C" /><path d="M38 87q12 11 24 0" stroke="#3C3C3C" strokeWidth="4.5" strokeLinecap="round" fill="none" /><circle cx="30" cy="85" r="5" fill="#FF9E9E" /><circle cx="70" cy="85" r="5" fill="#FF9E9E" />
          <path d="M14 60Q26 8 78 2 68 20 86 60z" fill="#46A302" /><path d="M78 2Q68 20 86 60H62Q58 24 78 2z" fill="#377F02" /><rect x="9" y="52" width="82" height="15" rx="7.5" fill="#fff" /><circle cx="80" cy="4" r="9" fill="#FFC800" />
        </svg>
      </motion.div>
    </div>
  )
}

/** La photo de famille : trois, deux, un, flash. */
export function PhotoDeFamille({ joueurs }: { joueurs: Joueur[] }) {
  const calme = useReducedMotion()
  const [fin] = useState(() => heure() + 3600)
  const s = useReste(fin, 3)
  const prise = s === 0
  const avant = useRef(-1)
  useEffect(() => { if (s !== avant.current) { avant.current = s; (s ? sons.compte : sons.photo)() } }, [s])
  const l = joueurs.filter((j) => !j.absent)
  const n = l.length <= 7 ? 1 : l.length <= 14 ? 2 : 3
  const rangs = Array.from({ length: n }, (_, r) => l.slice(Math.round((r * l.length) / n), Math.round(((r + 1) * l.length) / n)))
  const t = Math.min(n === 1 ? 260 : n === 2 ? 216 : 176, 1700 / Math.max(1, ...rangs.map((r) => r.length)) - 40)
  return (
    <motion.div data-photo={prise ? 'prise' : 'pose'} className="absolute -inset-x-[300px] inset-y-0 z-30 overflow-hidden bg-[#7A2BB5]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <motion.div className="absolute top-0 left-[300px] h-[1080px] w-[1920px]" initial={false} animate={{ transform: prise ? `translateY(-58px) scale(0.77) rotate(${calme ? 0 : -2}deg)` : 'translateY(0px) scale(1) rotate(0deg)' }} transition={{ duration: calme || !prise ? 0 : 0.7, delay: prise ? 0.25 : 0, ease: SORTIE }}>
        <div data-dessin className="absolute -inset-x-[36px] -top-[36px] -bottom-[196px] bg-white" style={{ opacity: prise ? 1 : 0, boxShadow: '0 22px 0 #00000030' }} />
        <div data-dessin className={`absolute inset-y-0 overflow-hidden ${prise ? 'inset-x-0' : '-inset-x-[300px]'}`} style={{ background: '#2B3A8C' }}>
          <span className="absolute inset-x-0 bottom-0 block h-[190px] bg-[#A8601A]" /><span className="absolute inset-x-0 bottom-[190px] block h-[16px] bg-[#8A4B00]" />
          <svg viewBox="0 0 1920 1080" width={1920} className="absolute top-0 left-1/2 -translate-x-1/2"><Sapin /></svg>
          <div className="absolute inset-x-0 bottom-[44px] grid gap-5">
            {rangs.map((r, i) => <div key={i} className="flex justify-center gap-10">{r.map((j, k) => <span key={j.id} className={`block rounded-full border-[8px] border-white ${prise ? '' : 'secoue'}`} style={{ animationIterationCount: 'infinite', animationDuration: '1.4s', animationDelay: `${((i * 3 + k) % 5) * -0.3}s` }}><Avatar a={j.avatar} taille={t} /></span>)}</div>)}
          </div>
        </div>
        {prise && <span className="absolute inset-x-0 top-full grid h-[190px] place-items-center text-[104px] leading-none font-black">Noël {new Date(heure()).getFullYear()}</span>}
      </motion.div>
      {!prise && <motion.span key={s} data-pose className="absolute top-[70px] right-[390px] grid size-[230px] place-items-center rounded-full bg-white text-[170px] leading-none font-black text-violet-t" initial={{ opacity: 0, transform: calme ? 'none' : 'scale(1.4)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ duration: 0.25, ease: SORTIE }}>{s}</motion.span>}
      {prise && !calme && <motion.span data-dessin className="pointer-events-none absolute inset-0 bg-white" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: 0.12, duration: 0.7, ease: 'easeOut' }} />}
    </motion.div>
  )
}

/** Un vote devient une boule de neige qui s'écrase dans son camp. */
export const VoteNeige = ({ dx, arrive, taille }: { dx: number; arrive: number; taille: number }) => (
  <span data-pose aria-hidden className="pointer-events-none absolute z-10 block" style={{ width: taille, height: taille }}>
    <motion.svg viewBox="0 0 100 100" className="absolute inset-0" initial={{ opacity: 0, transform: `translate(${dx}px, 520px) scale(0.45)` }} animate={{ opacity: [0, 1, 1, 0], transform: [`translate(${dx}px, 520px) scale(0.45)`, `translate(${dx * 0.5}px, -60px) scale(0.6)`, 'translate(0px, 0px) scale(0.75)', 'translate(0px, 0px) scale(1.1)'] }} transition={{ delay: arrive - 0.55, duration: 0.65, times: [0, 0.5, 0.85, 1], ease: 'linear' }}>
      <circle cx="50" cy="50" r="46" fill="#F1FCFF" /><path d="M86 22a46 46 0 0 1-64 62 48 48 0 0 0 64-62z" fill="#BFEAF7" />
    </motion.svg>
    {[[-60, -44], [58, -50], [-74, 16], [72, 22], [0, -78]].map(([x, y]) => <motion.i key={x} className="absolute top-1/2 left-1/2 -mt-[9px] -ml-[9px] block size-[18px] rounded-full bg-white" initial={{ opacity: 0, transform: 'translate(0px, 0px)' }} animate={{ opacity: [0, 1, 0], transform: `translate(${(x * taille) / 90}px, ${(y * taille) / 90}px)` }} transition={{ delay: arrive, duration: 0.45, ease: SORTIE }} />)}
  </span>
)
