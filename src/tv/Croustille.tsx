import { Check, Crown } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import { ajuster, COTES, elus, SUSPENSE_ELU, tailleCommune, trouver, useApres, useCompteur, useReste, fr } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Camp, Etat, Joueur } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Confettis, Entree } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Bougie, Corde, VoteNeige } from './Fetes'
import { D, Disque, PLEIN, useRoue } from './Roue'
import { frais } from './Scenettes'
import { Accuse, Colonnes as Decor, Horloge } from './Tribunal'
import { EnTete } from './Tv'

export function Croustille({ e }: { e: Etat }) {
  if (e.phase === 'fin') return <Centre titre="Plus de questions" humeur="fete" />
  if (e.phase === 'bilan') return <Centre titre="Affaire classée" humeur="malin" />
  if (e.phase === 'liste') return <Tirage e={e} />
  if (e.phase === 'defense') return <Defense e={e} />
  if (e.phase === 'revelation') return <Revelation e={e} />
  return <Vote e={e} />
}

export function Centre({ titre, humeur }: { titre: string; humeur: 'fete' | 'malin' | 'triste' }) {
  return (
    <div className="absolute inset-0 grid place-content-center justify-items-center gap-12">
      <Pepin humeur={humeur} taille={460} />
      <h1 className="text-[130px] leading-none font-black">{titre}</h1>
      {humeur === 'fete' && <Confettis />}
    </div>
  )
}

export function Chiffre({ fin, max }: { fin: number | null; max: number }) {
  const s = useReste(fin, max)
  const avant = useRef(s)
  useEffect(() => {
    if (s < avant.current) {
      if (s === 0) sons.gong()
      else if (s <= 10) sons.tic(s % 2 === 0)
    }
    avant.current = s
  }, [s])
  return <>{max > 5 && s <= 5 && !!fin && <span className="-my-9 shrink-0"><Bougie s={s} /></span>}<span className={`w-[120px] shrink-0 text-right text-[72px] leading-none font-black tabular-nums ${s <= 5 ? 'pulse-doux text-rouge' : 'text-bleu-t'}`}>{s}</span></>
}

/** Qui a répondu. Au-delà de 14 joueurs, les avatars suffisent : des prénoms minuscules ne servent à personne. */
export function Presence({ joueurs, faits, max = 124 }: { joueurs: Joueur[]; faits: string[]; max?: number }) {
  const l = joueurs.filter((j) => !j.absent || faits.includes(j.id))
  const large = Math.min(210, 1800 / l.length)
  const noms = l.length <= 14
  const t = Math.min(max, large - (noms ? 26 : 12))
  return (
    <div className="absolute inset-x-[60px] bottom-9 flex items-end justify-center">
      {l.map((j) => {
        const ok = faits.includes(j.id)
        return (
          <div key={j.id} className="relative grid justify-items-center gap-2.5 transition-[transform,opacity] duration-300 ease-sortie" style={{ width: large, opacity: ok ? 1 : 0.5, transform: ok ? 'translateY(-10px)' : 'none' }}>
            <span className="relative"><Avatar a={j.avatar} taille={t} />
              {ok && <span className="absolute -top-1 -right-2 grid size-10 place-items-center rounded-full border-4 border-white bg-vert text-white" data-pose><Check size={22} weight="bold" /></span>}
            </span>
            {noms && <span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(j.prenom, large - 12, 26) }}>{j.prenom}</span>}
          </div>
        )
      })}
    </div>
  )
}

function Vote({ e }: { e: Etat }) {
  const c = e.croustille!
  const q = c.question!
  return (
    <div className="absolute inset-0">
      <EnTete e={e}><BarreTemps fin={e.fin} duree={e.durees.vote} hauteur={44} /><Chiffre fin={e.fin} max={e.durees.vote} /></EnTete>
      {q.type === 'prefere' ? (
        <div className="absolute inset-x-14 top-[200px] bottom-[230px]">
          <h1 className="mb-7 text-center text-[64px] leading-none font-black">Tu préfères</h1>
          <div className="relative grid h-[510px] grid-cols-2 gap-10">
            {[q.a, q.b].map((t, i) => (
              <Entree key={i} i={i * 3} y={50} className="grid place-items-center rounded-[48px] px-14 text-center" style={{ background: COTES[i].c, boxShadow: `0 14px 0 ${COTES[i].t}` }}>
                <span className="leading-[1.08] font-black text-white" style={{ fontSize: (t?.length ?? 0) > 60 ? 62 : 74 }}>{t}</span>
              </Entree>
            ))}
            <span className="absolute top-1/2 left-1/2 grid size-32 -translate-1/2 place-items-center rounded-full border-[10px] border-white bg-encre text-[42px] font-black text-white">OU</span>
          </div>
        </div>
      ) : (
        <div className="absolute inset-x-14 top-[200px] bottom-[230px] flex items-center justify-center gap-16">
          <Pepin humeur="malin" taille={380} />
          <Entree y={40} className="relative max-w-[1240px] rounded-[48px] border-[5px] border-trait bg-white px-16 py-14">
            <span className="absolute top-1/2 -left-[26px] size-11 -translate-y-1/2 rotate-45 border-b-[5px] border-l-[5px] border-trait bg-white" />
            <h1 className="leading-[1.08] font-black" style={{ fontSize: q.texte.length > 75 ? 84 : 96 }}>{fr(q.texte)}</h1>
          </Entree>
        </div>
      )}
      <Presence joueurs={e.joueurs} faits={c.votants} />
    </div>
  )
}

function Revelation({ e }: { e: Etat }) {
  const c = e.croustille!
  const r = c.resultat
  if (!r) return null
  if (r.total === 0) return <Centre titre="Personne n'a voté" humeur="triste" />
  return (
    <div className="absolute inset-0">
      {c.question!.type === 'prefere' ? <Colonnes e={e} /> : <Classes e={e} camps={r.camps} />}
      {c.question!.type === 'capable' ? <Elu e={e} /> : r.unanime ? <Unanimite /> : r.camps[0]?.n === r.camps[1]?.n && <Corde debut={e.debut} delai={4200} />}
    </div>
  )
}

function Unanimite() {
  return (
    <>
      <motion.div className="absolute -inset-x-[300px] inset-y-0 z-30 grid place-items-center overflow-hidden bg-bleu"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.1, duration: 0.25 }}>
        <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff2e 0 10deg, transparent 10deg 20deg)', animation: 'rayons 40s linear infinite' }} />
        <motion.div className="relative grid justify-items-center gap-6" initial={{ transform: 'scale(0.6)' }} animate={{ transform: 'scale(1)' }} transition={{ delay: 3.1, type: 'spring', duration: 0.7, bounce: 0.45 }}>
          <Pepin humeur="fete" taille={440} />
          <span className="combo text-[230px] leading-none uppercase">Unanimité</span>
        </motion.div>
      </motion.div>
      <Confettis n={220} />
    </>
  )
}

/** « Qui est le plus... » : l'élu en plein écran, puis on retrouve le détail des votes. Au-delà de quatre ex aequo, les barres suffisent. */
function Elu({ e }: { e: Etat }) {
  const calme = useReducedMotion()
  const ouvert = useApres(e.debut, SUSPENSE_ELU)
  const ferme = useApres(e.debut, SUSPENSE_ELU + 5000)
  const r = e.croustille!.resultat!
  const { ids, voix } = elus(r)
  const l = ids.map((id) => trouver(e.joueurs, id)).filter((j) => !!j)
  const montrer = ouvert && !ferme && l.length > 0 && l.length < 5
  useEffect(() => { if (montrer) sons.bravo() }, [montrer])
  const seul = l.length === 1
  const t = seul ? 430 : l.length === 2 ? 350 : 270
  const large = seul ? 1600 : 1700 / l.length
  return (
    <>
      <AnimatePresence>
        {montrer && (
          <motion.div data-elu className="absolute -inset-x-[300px] inset-y-0 z-30 grid place-items-center overflow-hidden bg-orange-f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <div className="rayons absolute size-[2600px]" style={{ background: 'repeating-conic-gradient(#ffffff26 0 10deg, transparent 10deg 20deg)', animation: 'rayons 40s linear infinite' }} />
            <motion.div className="relative grid justify-items-center gap-10 pt-16" initial={{ transform: calme ? 'none' : 'scale(0.6)' }} animate={{ transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.7, bounce: 0.4 }}>
              <div className="flex items-start justify-center">
                {l.map((j) => (
                  <div key={j.id} className="grid justify-items-center gap-8" style={{ width: large }}>
                    <span className="relative">
                      <span className="block rounded-full border-[14px] border-white"><Avatar a={j.avatar} taille={t} /></span>
                      <motion.span data-pose className="absolute left-1/2 text-or" style={{ top: -t * 0.31, marginLeft: -t * 0.24 }} initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(-260px) rotate(-14deg)' }} animate={{ opacity: 1, transform: 'translateY(0px) rotate(0deg)' }} transition={{ delay: 0.35, type: 'spring', duration: 0.7, bounce: 0.45 }}><Crown size={t * 0.48} weight="fill" /></motion.span>
                    </span>
                    <span className="text-center leading-none font-black whitespace-nowrap text-white" style={{ fontSize: Math.min(...l.map((x) => ajuster(x.prenom, large - 60, seul ? 200 : 110))) }}>{j.prenom}</span>
                  </div>
                ))}
              </div>
              <span className="rounded-3xl bg-white px-12 py-4 text-[60px] leading-tight font-black text-[#8A4B00] tabular-nums">{r.unanime ? "À l'unanimité" : seul ? `${voix} voix sur ${r.total}` : `Égalité, ${voix} voix chacun`}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {montrer && <Confettis n={150} />}
    </>
  )
}

function Pourcent({ v, className, duree = 1500, delai = 400 }: { v: number; className?: string; duree?: number; delai?: number }) {
  return <span className={`tabular-nums ${className}`}>{useCompteur(v, duree, delai)}%</span>
}

/** « Tu préfères » : chaque vote part en boule de neige, et sa colonne monte à chaque impact. */
function Colonnes({ e }: { e: Etat }) {
  const c = e.croustille!
  const camps = c.resultat!.camps
  const calme = useReducedMotion()
  // Les deux camps se remplissent en même temps : le suspense tient jusqu'à la dernière boule.
  const [impacts, dernier] = useMemo(() => {
    const l = camps.flatMap((x, i) => x.votants.map((_, k) => ({ i, k, q: (k + 0.5) / x.votants.length }))).sort((a, b) => a.q - b.q)
    const pas = Math.min(0.26, 2 / Math.max(1, l.length))
    const t = camps.map((x) => x.votants.map(() => 0))
    l.forEach((v, r) => { t[v.i][v.k] = 1 + r * pas })
    return [t, 1 + Math.max(0, l.length - 1) * pas]
  }, [camps.map((x) => x.n).join()]) // eslint-disable-line
  useEffect(() => {
    if (calme || !frais(e.debut, 900)) return
    const t = impacts.flat().map((s) => setTimeout(sons.flocon, s * 1000))
    return () => t.forEach(clearTimeout)
  }, []) // eslint-disable-line
  const montee = (i: number, n: number, pct: number) => {
    const h = [0.015], q = [0]
    impacts[i].forEach((s, k) => { h.push(h[k * 2], Math.max(0.015, (pct / 100) * ((k + 1) / n))); q.push(s, Math.min(s + 0.14, (impacts[i][k + 1] ?? 99) - 0.005)) })
    const total = dernier + 0.2
    return { h: [...h, h[h.length - 1]].map((y) => `scaleY(${y})`), times: [...q, total].map((x) => x / total), total }
  }
  return (
    <div className="absolute inset-0 grid grid-cols-2">
      {camps.map((x, i) => {
        const large = x.n > 12 ? 141 : x.n > 6 ? 200 : 260
        const t = x.n > 12 ? 78 : x.n > 8 ? 88 : x.n > 6 ? 112 : 144
        const corps = tailleCommune(x.votants.map((id) => trouver(e.joueurs, id)?.prenom), large - 44, 28)
        const m = montee(i, x.n, x.pct)
        return (
          <div key={x.cle} className={`relative overflow-hidden ${i ? '-mr-[300px] pr-[300px]' : '-ml-[300px] pl-[300px]'}`} style={{ background: i ? '#FDE9E2' : '#DDF4FF' }}>
            <motion.div className="absolute inset-x-0 bottom-0 h-full origin-bottom" style={{ background: COTES[i].c }}
              initial={{ transform: calme ? `scaleY(${x.pct / 100})` : 'scaleY(0.015)' }} animate={{ transform: calme ? `scaleY(${Math.max(0.015, x.pct / 100)})` : m.h }} transition={calme ? { duration: 0 } : { duration: m.total, times: m.times, ease: 'easeOut' }} />
            <div className="relative flex h-full flex-col items-center px-14 pt-12">
              <div className="grid min-h-[210px] w-full place-items-center rounded-[36px] bg-white px-10 py-6 text-center text-[50px] leading-[1.1] font-black" style={{ boxShadow: `0 10px 0 ${COTES[i].t}` }}>{i ? c.question!.b : c.question!.a}</div>
              <div className="mt-8 rounded-[36px] bg-white px-12 py-3 leading-none font-black" style={{ color: COTES[i].t, fontSize: x.n > 8 ? 112 : 150 }}><Pourcent v={x.pct} delai={900} duree={(dernier - 0.8) * 1000} /></div>
              <div className="mt-auto flex flex-wrap content-end justify-center gap-y-5 pb-12">
                {x.votants.map((id, k) => {
                  const j = trouver(e.joueurs, id)
                  if (!j) return null
                  return (
                    <div key={id} className="relative grid content-start justify-items-center" style={{ width: large }}>
                      {!calme && <VoteNeige dx={(i ? -1 : 1) * 420} arrive={impacts[i][k]} taille={t + 12} />}
                      <motion.div className="grid content-start justify-items-center" initial={{ opacity: 0, transform: calme ? 'none' : 'scale(0.6)' }} animate={{ opacity: 1, transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.5, bounce: 0.35, delay: calme ? 0 : impacts[i][k] }}>
                      <span className="rounded-full border-[6px] border-white"><Avatar a={j.avatar} taille={t} /></span>
                      <span className="mt-2 rounded-xl bg-white px-3 py-2.5 text-center leading-[1.05] font-black" style={{ fontSize: corps, maxWidth: large - 16 }}>{j.prenom}</span>
                      </motion.div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** « Qui est le plus » : barres horizontales, le plus désigné en tête. */
function Classes({ e, camps }: { e: Etat; camps: Camp[] }) {
  const c = e.croustille!
  const calme = useReducedMotion()
  const vus = camps.slice(0, 6)
  const max = vus[0].n
  // Deux couronnes l'une sous l'autre ont besoin d'air.
  const air = vus[1]?.n === max ? 46 : 26
  const h = Math.min(168, 760 / vus.length - air)
  return (
    <div className="absolute inset-0 flex flex-col px-16 pt-12 pb-14">
      <h1 className="mb-6 text-center text-[58px] leading-[1.08] font-black">{fr(c.question!.texte)}</h1>
      <div className="grid flex-1 content-center" style={{ gap: air }}>
        {vus.map((x, i) => {
          const j = trouver(e.joueurs, x.cle)
          if (!j) return null
          const tete = x.n === max
          return (
            <Entree key={x.cle} i={i * 2} y={30} className="flex items-center gap-6">
              <div className="relative">
                <Avatar a={j.avatar} taille={h} />
                {tete && <motion.span data-pose className="absolute -top-9 left-1/2 text-or" style={{ marginLeft: -32 }} initial={{ opacity: 0, transform: 'translateY(-40px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ delay: 2, type: 'spring', duration: 0.6, bounce: 0.4 }}><Crown size={64} weight="fill" /></motion.span>}
              </div>
              <span className="w-[310px] shrink-0 leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(j.prenom, 300, 48) }}>{j.prenom}</span>
              <div className="relative min-w-0 flex-1 overflow-hidden rounded-[28px] bg-fond" style={{ height: h }}>
                <motion.div className="absolute inset-0 origin-left rounded-[28px]" style={{ background: tete ? '#FF9600' : '#84D8FF' }}
                  initial={{ transform: calme ? 'translateX(0%)' : 'translateX(-100%)' }} animate={{ transform: `translateX(${(x.n / c.resultat!.total - 1) * 100}%)` }} transition={{ duration: 1.4, delay: 0.4, ease: [0.23, 1, 0.32, 1] }} />
                <div className="relative flex h-full items-center gap-2 px-5">
                  {x.votants.map((id, k) => {
                    const v = trouver(e.joueurs, id)
                    return v && <motion.span key={id} className="rounded-full border-4 border-white" initial={{ opacity: 0, transform: calme ? 'none' : 'translateX(300px)' }} animate={{ opacity: 1, transform: 'translateX(0px)' }} transition={{ type: 'spring', duration: 0.7, bounce: 0.2, delay: 1.3 + k * 0.06 }}><Avatar a={v.avatar} taille={Math.min(h * 0.62, 78, 980 / x.votants.length - 18)} /></motion.span>
                  })}
                </div>
              </div>
              <span className="w-[190px] shrink-0 text-right text-[72px] leading-none font-black"><Pourcent v={x.pct} /></span>
            </Entree>
          )
        })}
      </div>
    </div>
  )
}

/** Le camp du joueur tiré au sort. À égalité, tout le monde est sur la roue. */
function minorite(e: Etat) {
  const c = e.croustille!
  const camps = c.resultat?.camps ?? []
  const elu = c.defenses[0]?.joueur
  const k = Math.max(0, camps.findIndex((x) => x.votants.includes(elu ?? '')))
  const egalite = camps.length === 2 && camps[0].n === camps[1].n
  const ids = egalite ? camps.flatMap((x) => x.votants) : camps[k]?.votants ?? []
  return { k, elu, egalite, camp: camps[k], autre: camps[1 - k], joueurs: ids.map((id) => trouver(e.joueurs, id)).filter((j) => !!j), choix: (k ? c.question?.b : c.question?.a) ?? '' }
}

/** La roue ne porte que les minoritaires, aux couleurs de leur camp : on comprend d'un coup d'œil qui est concerné. */
function Tirage({ e }: { e: Etat }) {
  const { k, elu, egalite, camp, autre, joueurs, choix } = minorite(e)
  const seul = joueurs.length === 1
  const r = useRoue({ joueurs, elu, debut: e.debut, duree: seul ? 1500 : 5200, graine: e.croustille!.manche ?? 0, son: sons.bravo })
  const plein = useApres(e.debut, seul ? 2000 : 5900)
  const j = trouver(e.joueurs, elu)
  const t = fr(choix)
  if (!j) return null
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden text-white" style={{ background: egalite ? '#8446B5' : COTES[k].t }}>
      <div className="absolute left-[390px]" style={{ top: (1080 - D) / 2 }}>
        <Disque r={r} tranche="#00000040" plein={plein && <Avatar a={j.avatar} taille={PLEIN} surpris />} />
      </div>
      <div className="absolute inset-y-[70px] right-[370px] left-[1400px] grid content-center justify-items-center gap-9 text-center">
        <span className="text-[84px] leading-none font-black whitespace-nowrap">{egalite ? 'Égalité' : seul ? 'Seul contre tous' : 'La minorité'}</span>
        {!egalite && <span className="flex items-center gap-7 text-[96px] leading-none font-black tabular-nums"><span className="rounded-[28px] bg-white px-9 py-4" style={{ color: COTES[k].t }}>{camp?.n}</span><span className="text-[46px]">contre</span><span className="opacity-70">{autre?.n}</span></span>}
        {!egalite && <p className="w-full rounded-[36px] bg-white px-10 py-8 leading-[1.14] font-black text-encre" style={{ fontSize: t.length > 80 ? 44 : 54, textWrap: 'balance' }}>{t}</p>}
        <span className="grid h-[180px] w-full place-items-center">
          {plein ? <Entree><span className="block leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(j.prenom, 740, 160) }}>{j.prenom}</span></Entree>
            : <span className="text-[64px] leading-none font-black">{fr('Qui va s\'expliquer ?')}</span>}
        </span>
      </div>
      {plein && <Confettis n={120} cle={e.croustille!.manche ?? 0} />}
    </div>
  )
}

/** À la barre, comme au tribunal des secrets : son choix, le rapport de force, et le chrono. */
function Defense({ e }: { e: Etat }) {
  const { k, egalite, camp, autre, choix } = minorite(e)
  const j = trouver(e.joueurs, e.croustille!.defenses.find((d) => d.statut === 'en_cours')?.joueur)
  const t = fr(choix)
  if (!j) return null
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden text-white" style={{ background: COTES[k].t }}>
      <Decor />
      <div className="absolute bottom-0 left-[420px] w-[760px]"><Accuse j={j} tampon={null} fin={e.fin} /></div>
      <div className="absolute top-[70px] right-[390px] bottom-[70px] left-[1290px] flex flex-col justify-center gap-10">
        <Entree className="rounded-[40px] bg-white px-10 pt-7 pb-9 text-encre">
          <span className="mb-4 flex items-center justify-between gap-4 text-[38px] leading-none font-black" style={{ color: COTES[k].t }}><span>{fr('Pourquoi ?')}</span>{!egalite && <span className="tabular-nums">{camp?.n} contre {autre?.n}</span>}</span>
          <p className="leading-[1.14] font-black" style={{ fontSize: t.length > 110 ? 42 : t.length > 60 ? 48 : 58, textWrap: 'balance' }}>{t}</p>
        </Entree>
        <Horloge key={e.etape} e={e} />
      </div>
    </div>
  )
}
