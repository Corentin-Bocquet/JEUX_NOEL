import { Crown, Fire } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { ajuster, SUSPENSE, trouver, useApres, useCompteur, fr } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Etat, LigneScore } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Confettis, Entree } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Chiffre, Presence } from './Croustille'
import { EnTete } from './Tv'

export function Quiz({ e }: { e: Etat }) {
  const l = e.secrets!.classement ?? []
  if (e.phase === 'classement') return <Classement e={e} l={l} />
  if (e.phase === 'podium') return <Podium e={e} l={l} />
  if (e.phase === 'resultat') return <Revelation e={e} />
  return <Question e={e} />
}

function Question({ e }: { e: Etat }) {
  const q = e.secrets!
  const lecture = e.phase === 'secret'
  const t = fr(q.texte)
  return (
    <div className="absolute inset-0 bg-white">
      <EnTete e={e}><BarreTemps key={e.phase} fin={e.fin} duree={lecture ? 5 : e.durees.reponse} hauteur={44} />{!lecture && <Chiffre fin={e.fin} max={e.durees.reponse} />}</EnTete>
      <div className="absolute inset-x-14 top-[200px] bottom-[230px] flex items-center justify-center gap-16">
        <Pepin humeur="malin" taille={360} />
        <div className="relative max-w-[1280px] rounded-[48px] border-[5px] border-trait bg-white px-16 py-14">
          <span className="absolute top-1/2 -left-[26px] size-11 -translate-y-1/2 rotate-45 border-b-[5px] border-l-[5px] border-trait bg-white" />
          <p className="leading-[1.12] font-black" style={{ fontSize: t.length > 110 ? 66 : t.length > 60 ? 80 : 96 }}>{t}</p>
        </div>
      </div>
      {!lecture && <Presence joueurs={e.joueurs} faits={q.repondu} />}
    </div>
  )
}

/** La révélation : les visages défilent, ralentissent, puis s'arrêtent sur l'auteur. */
function Revelation({ e }: { e: Etat }) {
  const q = e.secrets!
  const calme = useReducedMotion()
  const pret = useApres(e.debut, SUSPENSE)
  const [k, setK] = useState(0)
  const auteur = trouver(e.joueurs, q.auteur)
  const candidats = (q.options ?? []).map((id) => trouver(e.joueurs, id)).filter((j) => !!j)
  useEffect(() => {
    if (pret || calme || candidats.length < 2) return
    let t: ReturnType<typeof setTimeout>
    const pas = (n: number, attente: number) => { t = setTimeout(() => { setK(n); sons.tic(); pas(n + 1, attente * 1.12) }, attente) }
    pas(1, 75)
    return () => clearTimeout(t)
  }, [pret, calme]) // eslint-disable-line
  const avant = useRef(pret)
  useEffect(() => { if (pret && !avant.current) sons.fanfare(); avant.current = pret }, [pret])
  const t = fr(q.texte)
  const gagnants = (q.classement ?? []).filter((l) => l.gain > 0 && l.id !== q.auteur).map((l) => trouver(e.joueurs, l.id)).filter((j) => !!j)
  const visage = pret ? auteur : calme ? undefined : candidats[k % Math.max(1, candidats.length)]
  const taille = Math.min(112, 1300 / Math.max(1, gagnants.length) - 14)
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden text-white" style={{ background: '#8446B5' }}>
      {pret && <div className="rayons absolute top-[540px] left-1/2 -mt-[1300px] -ml-[1300px] size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff1f 0 10deg, transparent 10deg 20deg)', animation: 'rayons 60s linear infinite' }} />}
      <div className="absolute inset-x-[440px] top-12 grid h-[210px] place-items-center">
        <p className="rounded-[36px] bg-white px-12 py-7 text-center leading-[1.15] font-black text-encre" style={{ fontSize: t.length > 110 ? 48 : 58, textWrap: 'balance' }}>{t}</p>
      </div>
      <div className="absolute inset-x-0 top-[290px] grid h-[560px] content-center justify-items-center gap-9">
        {pret ? (
          <motion.div className="grid justify-items-center gap-9" initial={calme ? { opacity: 0 } : { opacity: 1, transform: 'scale(0.8)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.7, bounce: 0.45 }}>
            {auteur ? <Avatar a={auteur.avatar} taille={360} /> : <Pepin humeur="surpris" taille={340} />}
            <h1 className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(`C'était ${auteur?.prenom}`, 1700, 150) }}>{auteur ? `C'était ${auteur.prenom}` : 'Parti sans avouer'}</h1>
          </motion.div>
        ) : (
          <>
            {visage ? <Avatar a={visage.avatar} taille={360} /> : <Pepin humeur="malin" taille={340} />}
            <h1 className="text-[150px] leading-none font-black">C'était...</h1>
          </>
        )}
      </div>
      {pret && (
        <Entree i={8} className="absolute inset-x-[356px] bottom-12 flex h-[130px] items-center justify-center gap-8">
          <span className="text-[46px] leading-none font-black whitespace-nowrap">{gagnants.length ? 'Trouvé par' : 'Personne n\'a trouvé'}</span>
          {gagnants.length > 0 && <span className="flex gap-3.5">{gagnants.map((j) => <Avatar key={j.id} a={j.avatar} taille={taille} />)}</span>}
        </Entree>
      )}
      {pret && <Confettis n={150} cle={q.manche ?? 0} />}
    </div>
  )
}

const rang = (l: LigneScore[], f: (x: LigneScore) => number) => [...l].sort((a, b) => f(b) - f(a)).map((x) => x.id)

function Ligne({ x, e, i, place, h, apres }: { x: LigneScore; e: Etat; i: number; place: number; h: number; apres: boolean }) {
  const j = trouver(e.joueurs, x.id)
  const v = useCompteur(apres ? x.total : x.total - x.gain, 900, 0, x.total - x.gain)
  if (!j) return null
  return (
    <motion.div data-pose={place > i ? '' : undefined} className="absolute inset-x-0 flex items-center gap-8 rounded-[28px] border-4 border-trait bg-white px-8" style={{ height: h }}
      initial={false} animate={{ transform: `translateY(${place * (h + 16)}px)` }} transition={{ duration: 0.9, delay: 0.5, ease: [0.77, 0, 0.175, 1] }}>
      <span className={`w-16 text-center text-[46px] font-black tabular-nums ${i === 0 ? 'text-orange-f' : 'text-gris'}`}>{i + 1}</span>
      <Avatar a={j.avatar} taille={h - 22} />
      <span className="min-w-0 flex-1 font-black" style={{ fontSize: Math.min(50, h * 0.64) }}>{j.prenom}</span>
      {x.serie > 1 && <span className="flex items-center gap-3 text-[42px] font-black text-orange-f"><Fire weight="fill" />{x.serie}</span>}
      <span className={`w-[190px] text-right text-[40px] font-black text-vert-t tabular-nums transition-opacity duration-300 ${apres || !x.gain ? 'opacity-0' : ''}`}>+{x.gain}</span>
      <span className="w-[210px] text-right text-[56px] font-black tabular-nums">{v}</span>
    </motion.div>
  )
}

/** Part de l'ancien classement, puis les points s'ajoutent et les lignes se doublent. */
export function Classement({ e, l, reste }: { e: Etat; l: LigneScore[]; reste?: number }) {
  const [apres, setApres] = useState(false)
  useEffect(() => { const t = setTimeout(() => setApres(true), 1300); return () => clearTimeout(t) }, [])
  const ordre = apres ? rang(l, (x) => x.total) : rang(l, (x) => x.total - x.gain)
  // Jusqu'à 10 joueurs, personne n'est laissé de côté. Au-delà, les 8 premiers, en plus gros.
  const n = l.length <= 10 ? l.length : 8
  const h = Math.min(112, 860 / n - 16)
  return (
    <div className="absolute inset-0">
      <h1 className="pt-10 text-center text-[76px] leading-none font-black">Classement</h1>
      {!!reste && <span className="absolute top-12 right-14 rounded-2xl bg-fond px-7 py-3.5 text-[36px] leading-none font-black text-gris">{reste === 1 ? 'Dernière question' : `Encore ${reste} questions`}</span>}
      <div className="absolute inset-x-[260px] top-[150px] bottom-10 overflow-hidden">
        {l.map((x) => {
          const i = ordre.indexOf(x.id)
          return <Ligne key={x.id} x={x} e={e} i={i} place={i < n ? i : i + 2} h={h} apres={apres} />
        })}
      </div>
    </div>
  )
}

export function Podium({ e, l: tous, fond = '#F3E3FF' }: { e: Etat; l: LigneScore[]; fond?: string }) {
  const calme = useReducedMotion()
  const l = tous.slice(0, 3)
  if (!l.length || l[0].total === 0) return <div className="absolute inset-0 grid place-content-center justify-items-center gap-10"><Pepin humeur="dort" taille={420} /><h1 className="text-[110px] font-black">Zéro partout</h1></div>
  // Le troisième se dévoile d'abord, le vainqueur en dernier.
  const places = [{ r: 1, h: 350, c: '#C9D2DB', t: '#A9B4BF', d: 1.4 }, { r: 0, h: 430, c: '#FFC800', t: '#E5A800', d: 2.6 }, { r: 2, h: 285, c: '#E8A15C', t: '#C98342', d: 0.4 }]
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden" style={{ background: fond }}>
      <div className="rayons absolute top-1/2 left-1/2 -mt-[1300px] -ml-[1300px] size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff70 0 9deg, transparent 9deg 18deg)', animation: 'rayons 60s linear infinite' }} />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-8">
        {places.map(({ r, h, c, t, d }) => {
          const x = l[r]
          const j = x && trouver(e.joueurs, x.id)
          if (!x || !j) return <div key={r} className="w-[430px]" />
          return (
            <motion.div key={r} className="grid w-[430px] justify-items-center" initial={{ transform: calme ? 'none' : 'translateY(110%)', opacity: calme ? 0 : 1 }} animate={{ transform: 'translateY(0%)', opacity: 1 }} transition={{ delay: d, type: 'spring', duration: 0.9, bounce: 0.2 }}>
              <span className="relative">{r === 0 && <motion.span className="absolute -top-[92px] left-1/2 -ml-[70px] text-orange" initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(-160px) rotate(-20deg)' }} animate={{ opacity: 1, transform: 'translateY(0px) rotate(0deg)' }} transition={{ delay: 3.5, type: 'spring', duration: 0.7, bounce: 0.45 }} data-pose><Crown size={140} weight="fill" /></motion.span>}<Avatar a={j.avatar} taille={r === 0 ? 270 : 210} /></span>
              <span className="mt-6 mb-6 leading-none font-black" style={{ fontSize: ajuster(j.prenom, 410, 68) }}>{j.prenom}</span>
              <div className="grid w-full content-start justify-items-center gap-3 rounded-t-[40px] pt-8" style={{ height: h, background: c, boxShadow: `inset 0 14px 0 ${t}` }}>
                <span className="mt-4 text-[120px] leading-none font-black text-encre">{r + 1}</span>
                <span className="text-[52px] font-black text-encre tabular-nums">{x.total}</span>
              </div>
            </motion.div>
          )
        })}
      </div>
      <Tardif delai={3000}><Confettis n={240} /></Tardif>
    </div>
  )
}

function Tardif({ delai, children }: { delai: number; children: React.ReactNode }) {
  const [o, setO] = useState(false)
  useEffect(() => { const t = setTimeout(() => setO(true), delai); return () => clearTimeout(t) }, [delai])
  return o ? children : null
}
