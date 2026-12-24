import { Check, ChatCircleDots, CheckSquareOffset, SlidersHorizontal, Star } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { ajuster, FORMES, JEUX, trouver, useCompteur, useReste, fr } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Etat, VueGrandQuiz } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Confettis, Congere, Entree, Forme, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Vignette } from '../ui/Vignette'
import { Chiffre, Presence } from './Croustille'
import { Classement, Podium } from './Quiz'
import { Chenille } from './Fetes'
import { BouleDeNeige } from './Scenettes'
import { EnTete } from './Tv'

const VERT = JEUX.quiz.couleur
/** Vrai à gauche en vert, Faux à droite en rouge : les mêmes couleurs que partout. */
export const forme = (type: string | null, i: number) => (type === 'vraifaux' ? (i ? 1 : 3) : i)

export function GrandQuiz({ e }: { e: Etat }) {
  const q = e.quiz!
  if (e.phase === 'depart') return <Depart e={e} />
  if (e.phase === 'classement') return <Classement e={e} l={q.classement ?? []} reste={q.restantes} />
  if (e.phase === 'podium') return <Podium e={e} l={q.classement ?? []} fond="#D7FFB8" />
  if (e.phase === 'question') return <Annonce q={q} e={e} />
  return <Question e={e} q={q} />
}

function Depart({ e }: { e: Etat }) {
  const n = Math.max(1, useReste(e.fin, 4) - 1)
  const calme = useReducedMotion()
  const avant = useRef(0)
  useEffect(() => { if (n !== avant.current) { avant.current = n; sons.compte() } }, [n])
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden" style={{ background: VERT }}>
      <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff24 0 9deg, transparent 9deg 18deg)', animation: 'rayons 40s linear infinite' }} />
      <motion.span key={n} className="relative grid size-[620px] place-items-center rounded-full bg-white text-[440px] leading-none font-black" style={{ color: VERT, boxShadow: `0 22px 0 ${JEUX.quiz.tranche}` }}
        initial={{ opacity: 0, transform: calme ? 'none' : 'scale(1.5)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.5, bounce: 0.35 }}>{n}</motion.span>
    </div>
  )
}

const FORMATS = {
  choix: { nom: 'Quiz', I: CheckSquareOffset },
  vraifaux: { nom: 'Vrai ou faux', I: ChatCircleDots },
  curseur: { nom: 'Au plus proche', I: SlidersHorizontal },
} as const

/** La question d'abord, seule, le temps de la lire. */
function Annonce({ q, e }: { q: VueGrandQuiz; e: Etat }) {
  const calme = useReducedMotion()
  const { nom, I } = FORMATS[q.type ?? 'choix']
  const t = fr(q.texte)
  return (
    <div className="absolute inset-0 " style={{ background: q.double ? '#FFC800' : VERT }}>
      {q.double && <div className="rayons absolute top-1/2 left-1/2 -mt-[1300px] -ml-[1300px] size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff55 0 9deg, transparent 9deg 18deg)', animation: 'rayons 40s linear infinite' }} />}
      <Neige n={24} />
      <div className="absolute inset-x-24 top-14 flex items-center justify-between">
        <span className="rounded-2xl bg-white/90 px-8 py-4 text-[42px] leading-none font-black text-encre tabular-nums">{q.numero} / {q.numero + q.restantes}</span>
        <span className="flex items-center gap-4 rounded-2xl bg-white/90 px-8 py-4 text-[42px] leading-none font-black text-encre"><I weight="fill" style={{ color: VERT }} />{nom}</span>
      </div>
      <div className="absolute inset-x-24 top-[190px] bottom-[190px] grid content-center justify-items-center gap-14">
        {q.double && <motion.span className="flex items-center gap-5 rounded-3xl bg-encre px-12 py-5 text-[64px] leading-none font-black text-white" initial={{ opacity: 0, transform: calme ? 'none' : 'scale(1.8) rotate(-8deg)' }} animate={{ opacity: 1, transform: 'scale(1) rotate(-2deg)' }} transition={{ type: 'spring', duration: 0.6, bounce: 0.4, delay: 0.35 }}><Star weight="fill" className="text-or" />Points doublés</motion.span>}
        <div className="flex items-center gap-14">
          {q.image && <Entree i={2} y={60}><Vignette nom={q.image} taille={q.double ? 400 : 480} tranche={q.double ? '#E5A800' : JEUX.quiz.tranche} /></Entree>}
          <Entree y={60} className={`rounded-[52px] bg-white py-16 text-center ${q.image ? 'px-14' : 'px-20'}`} style={{ boxShadow: `0 16px 0 ${q.double ? '#E5A800' : JEUX.quiz.tranche}` }}>
            <h1 className="leading-[1.1] font-black" style={{ maxWidth: q.image ? 1060 : 1480, fontSize: q.image ? (t.length > 60 ? 72 : 86) : t.length > 80 ? 82 : 104, textWrap: 'balance' }}>{t}</h1>
          </Entree>
        </div>
      </div>
      <div className="absolute inset-x-[420px] bottom-[100px]"><BarreTemps fin={e.fin} duree={5} hauteur={34} /></div>
      <Congere hauteur={60} bords="gd" />
    </div>
  )
}

function Question({ e, q }: { e: Etat; q: VueGrandQuiz }) {
  const fini = e.phase === 'resultat'
  const t = fr(q.texte)
  const curseur = q.type === 'curseur'
  const total = q.repondu.length
  const trouve = total > 0 && (curseur || (q.repartition?.[q.bonne ?? 0] ?? 0) > 0)
  return (
    <div className="absolute inset-0">
      <EnTete e={e}>
        {!fini
          ? <><BarreTemps fin={e.fin} duree={e.durees.reponse} hauteur={44} /><Chiffre fin={e.fin} max={e.durees.reponse} /></>
          : <span className="text-[40px] font-black text-gris tabular-nums">{q.numero} / {q.numero + q.restantes}</span>}
      </EnTete>
      <div className="absolute inset-x-24 top-[190px] flex h-[210px] items-center justify-center gap-12 text-center">
        {!fini && <Vignette nom={q.image} taille={204} tranche="#D5D5D5" />}
        <h1 className="leading-[1.12] font-black" style={{ fontSize: t.length > (q.image && !fini ? 66 : 80) ? 58 : 70, textWrap: 'balance' }}>{t}</h1>
      </div>
      {curseur ? <Regle e={e} q={q} fini={fini} /> : <>
        {fini && <Barres q={q} total={total} />}
        {fini && q.explication && <Explication q={q} className="absolute top-[424px] right-24 left-[900px] h-[250px]" />}
        <div className={`absolute inset-x-14 grid gap-7 ${q.type === 'vraifaux' ? 'grid-cols-2 grid-rows-1' : 'grid-cols-2'}`} style={fini ? { top: 736, bottom: 56 } : { top: 440, bottom: 230 }}>
          {q.options?.map((o, i) => {
            const f = FORMES[forme(q.type, i)]
            const bon = fini && i === q.bonne
            return (
              <Entree key={`${fini}${i}`} i={fini ? 0 : i * 2} y={fini ? 0 : 40} className="grid">
                <div className={`flex items-center gap-8 rounded-[36px] px-10 text-white transition-[opacity] duration-500 ${bon ? 'reflet' : ''}`} style={{ background: f.couleur, boxShadow: `0 10px 0 ${f.tranche}`, opacity: fini && !bon ? 0.3 : 1, transitionDelay: '900ms' }}>
                  <Forme i={forme(q.type, i)} taille={q.type === 'vraifaux' && !fini ? 130 : 78} />
                  <span className="min-w-0 flex-1 leading-[1.05] font-black" style={{ fontSize: q.type === 'vraifaux' && !fini ? 130 : o.length > 26 ? 46 : o.length > 17 ? 54 : 66 }}>{o}</span>
                  {bon && <Check size={78} weight="bold" className="shrink-0" />}
                </div>
              </Entree>
            )
          })}
        </div>
      </>}
      {!fini && <Presence joueurs={e.joueurs} faits={q.repondu} max={92} />}
      {fini && trouve && <Confettis n={90} cle={q.manche ?? 0} />}
      {fini && !curseur && total > 1 && q.repartition?.[q.bonne ?? 0] === total && <Chenille key={q.manche} joueurs={e.joueurs.filter((j) => q.repondu.includes(j.id))} debut={e.debut} delai={2600} />}
      {fini && !curseur && total > 0 && !trouve && <BouleDeNeige key={q.manche} debut={e.debut} delai={2600} />}
    </div>
  )
}

/** Ce qu'on apprend, une fois la bonne réponse tombée. */
function Explication({ q, className, delai = 1.4 }: { q: VueGrandQuiz; className: string; delai?: number }) {
  const calme = useReducedMotion()
  const t = fr(q.explication)
  const bas = q.type === 'curseur'
  return (
    <motion.div data-explication className={`flex items-center gap-8 rounded-[36px] bg-[#FFF4D6] ${bas ? 'px-8' : 'pr-9 pl-7'} ${className}`} style={{ boxShadow: '0 8px 0 #F2D88A' }}
      initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(40px) scale(0.96)' }} animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }} transition={{ type: 'spring', duration: 0.6, bounce: 0.25, delay: delai }}>
      {!bas && <Vignette nom={q.image} taille={196} tranche="#E5C66A" />}
      <p className="min-w-0 flex-1 leading-[1.22] font-extrabold" style={{ fontSize: bas ? 34 : t.length > 130 ? 35 : 39 }}>{t}</p>
    </motion.div>
  )
}

/** Les réponses de la salle, en colonnes : la bonne se couronne après coup. */
function Barres({ q, total }: { q: VueGrandQuiz; total: number }) {
  const n = q.options?.length ?? 0
  const max = Math.max(1, ...Object.values(q.repartition ?? {}))
  return (
    <div className={`absolute top-[400px] flex h-[290px] items-end border-b-[6px] border-trait ${q.explication ? 'left-14 w-[790px] justify-center gap-5 px-4' : 'left-1/2 -translate-x-1/2 gap-10 px-10'}`}>
      {Array.from({ length: n }, (_, i) => <Barre key={i} i={forme(q.type, i)} n={q.repartition?.[i] ?? 0} h={total ? (q.repartition?.[i] ?? 0) / max : 0} bon={i === q.bonne} />)}
    </div>
  )
}
function Barre({ i, n, h, bon }: { i: number; n: number; h: number; bon: boolean }) {
  const v = useCompteur(n, 900, 200)
  const calme = useReducedMotion()
  const H = 26 + h * 150
  return (
    <div className="grid w-[170px] justify-items-center gap-3">
      <motion.span className="flex items-center gap-2 text-[56px] leading-none font-black tabular-nums" initial={{ transform: calme ? 'none' : `translateY(${H}px)` }} animate={{ transform: 'translateY(0px)' }} transition={{ duration: 0.9, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}>
        {v}{bon && <motion.span className="grid size-[52px] place-items-center rounded-full bg-vert text-white" initial={{ opacity: 0, transform: 'scale(0.6)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ delay: 1.1, type: 'spring', duration: 0.5, bounce: 0.5 }}><Check size={34} weight="bold" /></motion.span>}
      </motion.span>
      <span className="block w-full overflow-hidden rounded-t-[22px]" style={{ height: H }}>
        <motion.span className="block h-full w-full rounded-t-[22px]" style={{ background: FORMES[i].couleur }} initial={{ transform: calme ? 'none' : 'translateY(100%)' }} animate={{ transform: 'translateY(0%)' }} transition={{ duration: 0.9, delay: 0.2, ease: [0.23, 1, 0.32, 1] }} />
      </span>
    </div>
  )
}

/** Range les avatars en colonnes au-dessus de leur valeur, sans jamais les superposer. */
export function ranger(v: { id: string; v: number }[], mini: number, maxi: number, largeur: number, hauteur: number) {
  for (const t of [104, 86, 70, 56, 46]) {
    const pas = t + 10
    const cols = Math.floor(largeur / pas)
    const haut = Math.floor(hauteur / pas)
    const plein = new Map<number, number>()
    const places = v.map(({ id, v: x }) => {
      const c0 = Math.min(cols - 1, Math.max(0, Math.floor(((x - mini) / (maxi - mini)) * cols)))
      for (let d = 0; d < cols; d++) for (const c of [c0 + d, c0 - d]) {
        if (c < 0 || c >= cols || (plein.get(c) ?? 0) >= haut) continue
        const r = plein.get(c) ?? 0
        plein.set(c, r + 1)
        return { id, x: ((c + 0.5) * largeur) / cols, r, ecart: d }
      }
      return null
    })
    if (places.every((p) => p && p.ecart <= 2) || t === 46) return { t, pas, places: places.filter((p) => p !== null) }
  }
  return { t: 46, pas: 56, places: [] }
}

function Regle({ e, q, fini }: { e: Etat; q: VueGrandQuiz; fini: boolean }) {
  const calme = useReducedMotion()
  const L = 1500
  const { mini, maxi } = { mini: q.mini ?? 0, maxi: q.maxi ?? 100 }
  const pos = (v: number) => ((v - mini) / (maxi - mini)) * L
  const { t, pas, places } = ranger(q.valeurs ?? [], mini, maxi, L, 340)
  const premier = q.valeurs?.[0] && trouver(e.joueurs, q.valeurs[0].id)
  const u = q.unite ? ` ${q.unite}` : ''
  const B = 790 // hauteur de la règle à l'écran
  // La réponse et l'explication se partagent le bas : chacune son côté.
  const x = 210 + pos(q.bonne ?? 0)
  const gauche = q.explication ? (x > 960 ? Math.min(1220, Math.max(960, x - 310)) : Math.max(30, Math.min(330, x - 310))) : Math.min(1920 - 730, Math.max(30, x - 350))
  return (
    <>
      {!fini && <div className="absolute inset-x-0 top-[430px] grid justify-items-center"><Pepin humeur="malin" taille={270} /></div>}
      <div className="absolute rounded-full" style={{ left: 210, top: fini ? B : 740, width: L, height: 34, background: 'linear-gradient(90deg, #1CB0F6, #58CC02 50%, #FF9600)' }} />
      {[mini, maxi].map((v, i) => <span key={i} className="absolute w-[190px] text-center leading-none font-black text-gris tabular-nums" style={{ left: i ? 1720 : 10, top: (fini ? B : 740) - 8, fontSize: ajuster(String(v), 170, 50) }}>{v}</span>)}
      {fini && places.map((p, i) => {
        const j = trouver(e.joueurs, p.id)
        return j && (
          <motion.span key={p.id} className="absolute block" style={{ left: 210 + p.x - t / 2, top: B - 16 - (p.r + 1) * pas }}
            initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(-260px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ type: 'spring', duration: 0.7, bounce: 0.3, delay: 0.2 + i * 0.06 }}><Avatar a={j.avatar} taille={t} /></motion.span>
        )
      })}
      {fini && q.bonne !== null && (
        <motion.div className="absolute grid justify-items-center" style={{ width: q.explication ? 620 : 700, left: gauche, top: B + 56 }}
          initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(60px) scale(0.8)' }} animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }} transition={{ type: 'spring', duration: 0.6, bounce: 0.4, delay: 1.5 }}>
          <span className="flex items-center gap-5 rounded-[30px] bg-vert-f px-10 py-5 text-[78px] leading-none font-black whitespace-nowrap text-white tabular-nums" style={{ boxShadow: '0 10px 0 #377F02' }}><Check weight="bold" size={64} />{q.bonne}{u}</span>
          {premier && <span className="mt-9 flex items-center gap-4 text-[42px] leading-none font-black">{premier.prenom}<span className="text-gris tabular-nums">{q.valeurs![0].v}{u}</span></span>}
        </motion.div>
      )}
      {fini && q.explication && <Explication q={q} delai={2} className={`absolute top-[866px] h-[170px] w-[850px] ${x > 960 ? 'left-14' : 'right-14'}`} />}
      {fini && q.bonne !== null && <motion.span className="absolute block w-[10px] rounded-full bg-vert-f" style={{ left: 210 + pos(q.bonne) - 5, top: B - 12, height: 70 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 0.2 }} data-dessin />}
    </>
  )
}
