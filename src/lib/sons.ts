// Effets sonores (enregistrements dans public/son) et réglages du son. Seule la télé fait du bruit : un téléphone qui sonne trahirait son joueur.
import { useSyncExternalStore } from 'react'
import { ambiance, piste, precharger, type Ambiance } from './musique'

let ctx: AudioContext | null = null
let sortie: GainNode | null = null
let maitre: GainNode | null = null
let busMusique: GainNode | null = null
let retrait: GainNode | null = null

export type Reglages = { muet: boolean; musique: number; effets: number; gageAuto: boolean }
const CLE = 'jn-son'
const lire = (): Reglages => {
  const base = { muet: false, musique: 0.5, effets: 0.8, gageAuto: true }
  try { return { ...base, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') } } catch { return base }
}
let reglages = lire()
const abonnes = new Set<() => void>()
function appliquer() {
  if (!ctx || !maitre || !sortie || !busMusique) return
  const t = ctx.currentTime
  maitre.gain.setTargetAtTime(reglages.muet ? 0 : 1, t, 0.03)
  sortie.gain.setTargetAtTime(reglages.effets * 0.7, t, 0.03)
  busMusique.gain.setTargetAtTime(reglages.musique * 1.3, t, 0.05)
}
export function regler(x: Partial<Reglages>) {
  reglages = { ...reglages, ...x }
  try { localStorage.setItem(CLE, JSON.stringify(reglages)) } catch { /* navigation privée */ }
  appliquer()
  abonnes.forEach((f) => f())
}
export const lireReglages = () => reglages
export const quandRegle = (f: () => void) => { abonnes.add(f) }
export const useReglages = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => reglages)

/** À appeler dans un clic : les navigateurs interdisent le son avant. */
export function activerSons() {
  if (!ctx) {
    ctx = new AudioContext()
    maitre = ctx.createGain()
    sortie = ctx.createGain()
    busMusique = ctx.createGain()
    retrait = ctx.createGain()
    const comp = ctx.createDynamicsCompressor()
    busMusique.connect(retrait).connect(comp)
    sortie.connect(comp).connect(maitre).connect(ctx.destination)
    maitre.gain.value = reglages.muet ? 0 : 1
    sortie.gain.value = reglages.effets * 0.7
    busMusique.gain.value = reglages.musique * 1.3
    // Si le navigateur coupe le son (veille, casque débranché), le prochain geste le relance.
    for (const g of ['pointerdown', 'keydown']) addEventListener(g, () => { if (ctx?.state !== 'running') void ctx?.resume() })
    if (import.meta.env.MODE !== 'production') Object.assign(window, { jnSon: { ctx, maitre, piste, effets } })
    void chargerEffets(ctx).then(precharger)
  }
  void ctx.resume()
}

export function musique(nom: Ambiance | null, niveau = 1) { if (ctx && busMusique) ambiance(ctx, busMusique, nom, niveau) }
/** La musique s'efface un instant sous un grand moment. */
function effacer(d: number) {
  if (!ctx || !retrait) return
  const g = retrait.gain, t = ctx.currentTime
  g.cancelScheduledValues(t)
  g.setTargetAtTime(0.25, t, 0.05)
  g.setTargetAtTime(1, t + d, 0.35)
}
const pret = () => (ctx && sortie && ctx.state === 'running' ? { c: ctx, s: sortie, t: ctx.currentTime + 0.01 } : null)

type Effet = 'pop' | 'arrivee' | 'question' | 'swish' | 'clic' | 'cran' | 'tic' | 'tac' | 'compte' | 'gong' | 'gong-grave' | 'roulement' | 'revelation' | 'bravo' | 'applaudissements' | 'fanfare' | 'trombone' | 'mission' | 'defense' | 'boule' | 'papier' | 'neige' | 'grelots' | 'marteau' | 'photo' | 'rideau' | 'flocon' | 'souffle' | 'pouf' | 'chenille' | 'corde' | 'chute'
const NOMS: Effet[] = ['clic', 'cran', 'pop', 'arrivee', 'question', 'swish', 'gong', 'tic', 'tac', 'compte', 'bravo', 'trombone', 'roulement', 'revelation', 'applaudissements', 'fanfare', 'defense', 'mission', 'gong-grave', 'boule', 'papier', 'neige', 'grelots', 'marteau', 'photo', 'rideau', 'flocon', 'souffle', 'pouf', 'chenille', 'corde', 'chute']
const effets = new Map<Effet, AudioBuffer>()
async function chargerEffets(c: AudioContext) {
  await Promise.all(NOMS.map(async (n) => {
    for (let essai = 0; essai < 4 && !effets.has(n); essai++) {
      try {
        const r = await fetch(`${import.meta.env.BASE_URL}son/effets/${n}.mp3`)
        if (r.ok) effets.set(n, await c.decodeAudioData(await r.arrayBuffer()))
      } catch { /* nouvel essai plus bas */ }
      if (!effets.has(n)) await new Promise((ok) => setTimeout(ok, 1500 * (essai + 1)))
    }
  }))
}
function jouer(n: Effet, { v = 1, t = 0, de = 0, vitesse = 1 } = {}) {
  const x = pret(), b = effets.get(n)
  if (!x || !b) return
  const s = x.c.createBufferSource(), g = x.c.createGain()
  s.buffer = b
  s.playbackRate.value = vitesse
  g.gain.value = v
  s.connect(g).connect(x.s)
  s.start(x.t + t, de)
}
/** Instant du coup final dans l'enregistrement du roulement de tambour. */
const COUP = 3.74

export const sons = {
  pop: () => jouer('pop', { v: 0.6, vitesse: 0.94 + Math.random() * 0.14 }),
  arrivee: () => jouer('arrivee', { v: 0.6 }),
  question: () => { jouer('swish', { v: 0.7 }); jouer('question', { v: 0.8, t: 0.15 }) },
  survol: () => jouer('cran', { v: 0.1 }),
  clic: () => jouer('clic', { v: 0.45 }),
  tic: (haut = true) => jouer(haut ? 'tic' : 'tac', { v: 0.7 }),
  /** Le tambour roule pendant `d` secondes et finit sur son coup. */
  roulement: (d = 1.2) => { effacer(d); jouer('roulement', { de: Math.max(0, COUP - d), t: Math.max(0, d - COUP) }) },
  /** Trois coups de marteau : l'audience est ouverte. */
  audience: () => { effacer(1.6); for (const t of [0, 0.38, 0.76]) jouer('roulement', { de: COUP, t }) },
  objection: () => { effacer(1.2); jouer('roulement', { de: COUP }); jouer('compte', { v: 0.8, t: 0.05 }) },
  mission: () => { effacer(3); jouer('mission') },
  cran: () => jouer('cran', { v: 0.4 }),
  rate: () => { effacer(3); jouer('trombone', { v: 0.9 }) },
  compte: () => jouer('compte', { v: 0.8 }),
  gong: () => { effacer(0.8); jouer('gong') },
  revelation: () => jouer('revelation', { v: 0.8 }),
  bravo: () => { effacer(2); jouer('bravo') },
  defense: () => { effacer(1.6); jouer('defense', { v: 0.8 }) },
  elimination: () => { effacer(3.5); jouer('gong-grave') },
  casse: () => jouer('boule'),
  sceau: () => jouer('pop', { v: 0.7, vitesse: 0.8 }),
  papier: () => { jouer('papier', { v: 0.8 }); jouer('papier', { v: 0.6, t: 0.3, vitesse: 0.85 }) },
  saut: () => jouer('swish', { v: 0.5, vitesse: 1.15 }),
  lancer: () => jouer('swish', { v: 0.7, vitesse: 0.7 }),
  neige: () => { effacer(0.8); jouer('neige') },
  grelots: () => { effacer(2.4); jouer('grelots', { v: 0.8 }) },
  marteau: () => { effacer(1); jouer('marteau') },
  photo: () => { effacer(0.8); jouer('photo') },
  rideau: () => jouer('rideau', { v: 0.9 }),
  applaudir: () => { effacer(2.5); jouer('applaudissements') },
  flocon: () => jouer('flocon', { v: 0.55, vitesse: 0.85 + Math.random() * 0.35 }),
  souffle: () => jouer('souffle', { v: 0.7 }),
  pouf: () => jouer('pouf', { v: 0.6 }),
  chenille: () => { effacer(3); jouer('chenille') },
  corde: () => { effacer(1); jouer('corde') },
  chute: () => { jouer('chute'); jouer('chute', { t: 0.13, v: 0.7, vitesse: 1.15 }) },
  chocolat: () => jouer('arrivee', { v: 0.5, vitesse: 0.85 }),
  fanfare: () => { effacer(4); jouer('fanfare'); jouer('applaudissements', { t: 0.5 }) },
}
