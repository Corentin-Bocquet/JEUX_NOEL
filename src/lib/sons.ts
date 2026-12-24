// Effets sonores fabriqués à la volée et réglages du son. Seule la télé fait du bruit : un téléphone qui sonne trahirait son joueur.
import { useSyncExternalStore } from 'react'
import { ambiance, grain, salle, type Ambiance } from './musique'

let ctx: AudioContext | null = null
let sortie: GainNode | null = null
let maitre: GainNode | null = null
let busMusique: GainNode | null = null
let retrait: GainNode | null = null

export type Reglages = { muet: boolean; musique: number; effets: number }
const CLE = 'jn-son'
const lire = (): Reglages => {
  const base = { muet: false, musique: 0.5, effets: 0.8 }
  try { return { ...base, ...JSON.parse(localStorage.getItem(CLE) ?? '{}') } } catch { return base }
}
let reglages = lire()
const abonnes = new Set<() => void>()
function appliquer() {
  if (!ctx || !maitre || !sortie || !busMusique) return
  const t = ctx.currentTime
  maitre.gain.setTargetAtTime(reglages.muet ? 0 : 1, t, 0.03)
  sortie.gain.setTargetAtTime(reglages.effets * 0.7, t, 0.03)
  busMusique.gain.setTargetAtTime(reglages.musique * 1.8, t, 0.05)
}
export function regler(x: Partial<Reglages>) {
  reglages = { ...reglages, ...x }
  try { localStorage.setItem(CLE, JSON.stringify(reglages)) } catch { /* navigation privée */ }
  appliquer()
  abonnes.forEach((f) => f())
}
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
    const echo = salle(ctx)
    const dose = ctx.createGain()
    dose.gain.value = 0.16
    busMusique.connect(retrait).connect(comp)
    retrait.connect(echo).connect(dose).connect(comp)
    sortie.connect(comp).connect(maitre).connect(ctx.destination)
    maitre.gain.value = reglages.muet ? 0 : 1
    sortie.gain.value = reglages.effets * 0.7
    busMusique.gain.value = reglages.musique * 1.8
    // Si le navigateur coupe le son (veille, casque débranché), le prochain geste le relance.
    for (const g of ['pointerdown', 'keydown']) addEventListener(g, () => { if (ctx?.state !== 'running') void ctx?.resume() })
    if (import.meta.env.MODE !== 'production') Object.assign(window, { jnSon: { ctx, maitre } })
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
function applaudir(d = 2.2, v = 0.16) {
  const x = pret()
  if (!x) return
  for (let i = 0; i < d * 55; i++) { const u = Math.random() * d; grain(x.c, x.s, 'bandpass', 900 + Math.random() * 1600, x.t + u, 0.03 + Math.random() * 0.03, v * Math.min(1, u * 5) * Math.min(1, (d - u) / 0.9 + 0.02), 0.9) }
}
function roulement(d = 1.2, v = 0.2) {
  const x = pret()
  if (!x) return
  for (let u = 0; u < d; u += 0.042) grain(x.c, x.s, 'bandpass', 420, x.t + u, 0.06, v * (0.25 + (0.75 * u) / d), 0.8)
  grain(x.c, x.s, 'highpass', 4000, x.t + d, 0.9, v * 0.9)
}

type Note = { f: number; t?: number; d?: number; v?: number; type?: OscillatorType; vers?: number }
function jouer(notes: Note[]) {
  if (!ctx || !sortie || ctx.state !== 'running') return
  const base = ctx.currentTime + 0.01
  for (const { f, t = 0, d = 0.15, v = 0.3, type = 'triangle', vers } of notes) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, base + t)
    if (vers) o.frequency.exponentialRampToValueAtTime(vers, base + t + d)
    g.gain.setValueAtTime(0.0001, base + t)
    g.gain.exponentialRampToValueAtTime(v, base + t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, base + t + d)
    o.connect(g).connect(sortie)
    o.start(base + t)
    o.stop(base + t + d + 0.03)
  }
}
function souffle(d = 0.4, v = 0.2, de = 400, vers = 3000) {
  if (!ctx || !sortie || ctx.state !== 'running') return
  const n = ctx.sampleRate * d
  const buf = ctx.createBuffer(1, n, ctx.sampleRate)
  const c = buf.getChannelData(0)
  for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n)
  const s = ctx.createBufferSource()
  s.buffer = buf
  const filtre = ctx.createBiquadFilter()
  filtre.type = 'bandpass'
  filtre.frequency.setValueAtTime(de, ctx.currentTime)
  filtre.frequency.exponentialRampToValueAtTime(vers, ctx.currentTime + d)
  const g = ctx.createGain()
  g.gain.value = v
  s.connect(filtre).connect(g).connect(sortie)
  s.start()
}

export const sons = {
  pop: () => jouer([{ f: 420, vers: 880, d: 0.12, v: 0.35, type: 'sine' }]),
  arrivee: () => jouer([{ f: 523, d: 0.12 }, { f: 784, t: 0.09, d: 0.2 }]),
  question: () => { souffle(0.35, 0.25); jouer([{ f: 392, t: 0.1 }, { f: 523, t: 0.2 }, { f: 659, t: 0.3, d: 0.3 }]) },
  survol: () => jouer([{ f: 900, d: 0.03, v: 0.05, type: 'sine' }]),
  clic: () => jouer([{ f: 520, vers: 780, d: 0.07, v: 0.22 }]),
  tic: (haut = true) => jouer([{ f: haut ? 1150 : 860, d: 0.05, v: 0.2, type: 'square' }]),
  roulement: (d?: number) => roulement(d),
  applaudir: () => applaudir(),
  mission: () => { effacer(3); jouer([{ f: 1319, d: 0.5, v: 0.35, type: 'sine' }, { f: 1976, t: 0.13, d: 1.1, v: 0.35, type: 'sine' }]) },
  cran: () => jouer([{ f: 1500, vers: 700, d: 0.035, v: 0.2, type: 'square' }]),
  // La trompette triste, sourdine comprise.
  rate: () => { effacer(1.8); jouer([[294, 0, 0.3], [277, 0.32, 0.3], [262, 0.64, 0.3], [247, 0.96, 0.95]].map(([f, t, d], i) => ({ f, t, d, v: 0.24, type: 'sawtooth' as const, vers: i === 3 ? 220 : f * 0.985 }))) },
  compte: () => jouer([{ f: 440, d: 0.18, v: 0.4 }, { f: 880, d: 0.18, v: 0.2 }]),
  gong: () => { effacer(0.8); jouer([{ f: 196, d: 0.9, v: 0.5 }, { f: 147, t: 0.02, d: 1.1, v: 0.4, type: 'sine' }]) },
  revelation: () => jouer([...Array(10)].map((_, i) => ({ f: 262 * 2 ** (i / 7), t: i * 0.09, d: 0.12, v: 0.22 }))),
  bravo: () => { effacer(1.6); applaudir(); jouer([{ f: 523 }, { f: 659, t: 0.1 }, { f: 784, t: 0.2 }, { f: 1047, t: 0.3, d: 0.5, v: 0.4 }]) },
  defense: () => jouer([{ f: 110, d: 0.35, v: 0.5, type: 'sawtooth' }, { f: 110, t: 0.4, d: 0.35, v: 0.5, type: 'sawtooth' }, { f: 87, t: 0.8, d: 0.8, v: 0.55, type: 'sawtooth' }]),
  elimination: () => { effacer(3); jouer([{ f: 700, vers: 60, d: 0.9, v: 0.45, type: 'sawtooth' }, { f: 55, t: 0.9, d: 0.7, v: 0.6, type: 'sine' }]); souffle(0.8, 0.25, 3000, 200) },
  casse: () => { souffle(0.5, 0.45, 6000, 900); jouer([2600, 3300, 2100, 3900, 1700].map((f, i) => ({ f, t: i * 0.045, d: 0.22, v: 0.12, type: 'sine' as const }))) },
  fanfare: () => { effacer(2.6); applaudir(3.4, 0.2); jouer([523, 523, 523, 698, 880, 784, 698, 1047].map((f, i) => ({ f, t: [0, 0.14, 0.28, 0.42, 0.7, 0.98, 1.12, 1.26][i], d: i === 7 ? 0.9 : 0.24, v: 0.35 }))) },
}
