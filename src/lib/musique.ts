// Musiques d'ambiance jouées en direct par le navigateur : aucun fichier, aucun droit d'auteur.
// Accueil : « Jingle Bells » (1857) et « Deck the Halls » (air gallois), du domaine public. Le reste est original.
export type Ambiance = 'accueil' | 'croustille' | 'quiz' | 'mimes' | 'killer'
type Ctx = BaseAudioContext
type Voix = 'cloche' | 'pizz' | 'basse' | 'clarinette' | 'nappe' | 'pique' | 'grelot' | 'claque' | 'charley' | 'grosse' | 'tac'
type Evt = { voix: Voix; m: number; d: number; v: number }
type Piste = { bpm: number; swing?: number; volume: number; pas: Evt[][] }

const DEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const midi = (n: string) => {
  const [, l, a, o] = /^([A-G])([#b]?)(\d)$/.exec(n)!
  return DEMI[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + (Number(o) + 1) * 12
}
const freq = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** Une ligne de musique : « E5:2 -:1 G5 », durées en croches, les mesures séparées par | pour la lecture. */
function ligne(pas: Evt[][], voix: Voix, v: number, texte: string, oct = 0) {
  let i = 0
  for (const x of texte.replace(/\|/g, ' ').trim().split(/\s+/)) {
    const [n, d = '1'] = x.split(':')
    if (n !== '-') pas[i % pas.length].push({ voix, m: midi(n) + oct * 12, d: Number(d), v })
    i += Number(d)
  }
}
const vide = (mesures: number): Evt[][] => Array.from({ length: mesures * 8 }, () => [])
/** Un motif de percussion d'une mesure : x fort, o doux, . rien. */
function frappe(pas: Evt[][], voix: Voix, v: number, motif: string) {
  pas.forEach((p, i) => { const c = motif[i % motif.length]; if (c !== '.') p.push({ voix, m: 60, d: 1, v: c === 'x' ? v : v * 0.45 }) })
}
const accord = (n: string): [number, number[]] => {
  const [, f, q] = /^([A-G][#b]?)(.*)$/.exec(n)!
  return [midi(`${f}3`), q === 'm' ? [0, 3, 7] : q === '7' ? [0, 4, 7, 10] : q === 'm7' ? [0, 3, 7, 10] : q === '+' ? [0, 3, 8] : q === '6' ? [0, 3, 9] : [0, 4, 7]]
}
/** Accords tenus une demi-mesure chacun. */
const demis = (texte: string) => texte.trim().split(/\s+/)

function accueil(): Piste {
  const pas = vide(32)
  const debut = 'E5:2 E5:2 E5:4 | E5:2 E5:2 E5:4 | E5:2 G5:2 C5:3 D5:1 | E5:8 | F5:2 F5:2 F5:3 F5:1 | F5:2 E5:2 E5:2 E5:1 E5:1 |'
  const sapin = 'G5:3 F5:1 E5:2 D5:2 | C5:2 D5:2 E5:2 C5:2 |'
  const la = 'D5:1 E5:1 F5:1 D5:1 E5:3 D5:1 | C5:2 B4:2 C5:4 |'
  ligne(pas, 'cloche', 0.2, `${debut} E5:2 D5:2 D5:2 E5:2 | D5:4 G5:4 | ${debut} G5:2 G5:2 F5:2 D5:2 | C5:8 |
    ${sapin} ${la} ${sapin} ${la} D5:3 E5:1 F5:2 D5:2 | E5:3 F5:1 G5:2 D5:2 | E5:1 F#5:1 G5:2 A5:1 B5:1 C6:2 | B5:2 A5:2 G5:4 |
    ${sapin} A5:1 A5:1 A5:1 A5:1 G5:3 F5:1 | E5:2 D5:2 C5:4`)
  const s = 'C C C C G C G C'
  demis(`C C C C C C C C F F C C D7 D7 G G C C C C C C C C F F C C G7 G7 C C ${s} ${s} G7 G7 C G C C D7 G C C C C F C G7 C`).forEach((a, i) => {
    const [r, q] = accord(a)
    const k = i * 4
    pas[k].push({ voix: 'basse', m: r - 12, d: 2, v: 0.24 })
    for (const n of q.slice(0, 3)) { pas[k + 2].push({ voix: 'pizz', m: r + 12 + n, d: 1, v: 0.055 }); pas[k].push({ voix: 'nappe', m: r + 12 + n, d: 4, v: 0.016 }) }
  })
  frappe(pas, 'grelot', 0.05, 'xoxoxoxo')
  return { bpm: 112, volume: 0.9, pas }
}

function croustille(): Piste {
  const pas = vide(16)
  const a = `-:1 A4:1 D5:1 F5:2 E5:1 D5:2 | -:3 A4:1 C5:1 D5:1 -:2 | -:1 Bb4:1 D5:1 G5:2 F5:1 D5:2 | -:3 E5:1 C#5:1 A4:1 -:2 |
    -:1 D5:1 F5:1 A5:2 G5:1 F5:2 | -:1 D5:1 F5:1 Ab5:2 F5:1 D5:2 | G5:1 F5:1 D5:1 Bb4:2 -:3 |`
  ligne(pas, 'pizz', 0.24, `${a} -:1 A4:1 C#5:1 E5:2 G5:1 E5:1 C#5:1 | D5:2 -:6 | -:5 D5:1 F5:1 D5:1 | Bb4:2 -:6 | -:5 A4:1 C#5:1 E5:1 | F5:2 -:4 A5:2 | Ab5:2 -:4 F5:2 | G5:1 -:1 F5:1 -:1 D5:1 -:3 | E5:1 -:1 C#5:1 -:1 A4:4`)
  demis('Dm7 Dm7 Gm7 A7 Dm7 Bb7 Gm7 A7 Dm7 Dm7 Gm7 A7 Dm7 Bb7 Gm7 A7').forEach((x, i) => {
    const [r, q] = accord(x)
    const b = r > 55 ? r - 24 : r - 12
    ;[0, q[1], q[2], q[3]].forEach((n, k) => pas[i * 8 + k * 2].push({ voix: 'basse', m: b + n, d: 2, v: 0.27 }))
    for (const n of q.slice(1)) for (const k of [3, 6]) pas[i * 8 + k].push({ voix: 'nappe', m: b + 24 + n, d: 1, v: 0.028 })
  })
  frappe(pas, 'claque', 0.16, '..x...x.')
  frappe(pas, 'charley', 0.035, 'x.xox.xo')
  return { bpm: 96, swing: 0.32, volume: 0.9, pas }
}

function quiz(): Piste {
  const pas = vide(8)
  demis('Am Am F F Dm Dm E7 E7').forEach((x, i) => {
    const [r, q] = accord(x)
    const b = r > 52 ? r - 12 : r
    for (let k = 0; k < 8; k++) pas[i * 8 + k].push({ voix: 'pique', m: b + 12 + [0, q[1], q[2], q[1], 12, q[2], q[1], q[2]][k], d: 1, v: k % 4 ? 0.055 : 0.085 })
    for (const k of [0, 3, 6]) pas[i * 8 + k].push({ voix: 'basse', m: b - 12, d: 2, v: 0.27 })
    for (const n of q.slice(0, 3)) pas[i * 8].push({ voix: 'nappe', m: b + 24 + n, d: 8, v: 0.02 })
  })
  frappe(pas, 'grosse', 0.38, 'x...o...')
  frappe(pas, 'tac', 0.07, 'x.o.x.o.')
  return { bpm: 116, volume: 0.85, pas }
}

function mimes(): Piste {
  const pas = vide(16)
  const a = 'G5:1 F#5:1 G5:1 F#5:1 G5:1 E5:1 C5:2 | E5:1 D#5:1 E5:1 D#5:1 E5:1 C5:1 G4:2 |'
  ligne(pas, 'clarinette', 0.13, `${a} A4 B4 C5 D5 E5 F5 F#5 G5 | A5:2 F5:2 D5:4 | ${a} G4 A4 B4 C5 D5 E5 F5 D5 | C5:2 G4:2 C5:4 |
    A5 G#5 A5:2 F5 E5 F5:2 | C5 B4 C5:2 A4:4 | G5 F#5 G5:2 E5 D#5 E5:2 | C5:4 -:1 C5 D5 E5 | F5 E5 D5 C#5 D5:2 F5:2 | E5 D#5 E5:2 G5:4 | F5 F#5 G5 G#5 A5 B5 C6 B5 | C6:2 G5:2 C5:4`)
  demis('C C F G7 C C G7 C F F C C Dm C G7 C').forEach((x, i) => {
    const [r, q] = accord(x)
    const b = r > 55 ? r - 24 : r - 12
    for (const [k, n] of [[0, 0], [4, -5]]) pas[i * 8 + k].push({ voix: 'basse', m: b + n + (b + n < 34 ? 12 : 0), d: 1.4, v: 0.32 })
    for (const n of q.slice(0, 3)) for (const k of [2, 6]) pas[i * 8 + k].push({ voix: 'pique', m: b + 24 + n, d: 0.7, v: 0.05 })
  })
  frappe(pas, 'grosse', 0.3, 'x...x...')
  frappe(pas, 'claque', 0.09, '..x...x.')
  return { bpm: 138, volume: 0.85, pas }
}

function killer(): Piste {
  const pas = vide(16)
  ligne(pas, 'pizz', 0.2, `E4:1 -:1 G4:1 -:1 F#4:3 -:1 | -:4 D#4:2 B3:2 | E4:1 -:1 G4:1 -:1 A4:3 -:1 | -:4 B4:2 G4:2 | C5:3 B4:1 A4:2 -:2 | -:2 A4:1 G4:1 F#4:4 | -:4 D#4:1 F#4:1 A4:2 | B4:4 -:4 |
    -:8 | -:4 E5:2 D#5:2 | -:8 | -:4 G4:1 F#4:1 E4:2 | A4:2 -:2 C5:2 -:2 | B4:3 A4:1 F#4:4 | -:6 B3:1 D#4:1 | E4:4 -:4`)
  demis('Em Em+ Em6 Em+ Am Am B7 B7 Em Em+ Em6 Em+ Am B7 B7 Em'.replace(/m\+/g, '+').replace(/m6/g, '6')).forEach((x, i) => {
    const [r, q] = accord(x)
    const b = r > 56 ? r - 24 : r - 12
    for (const [k, n] of [[0, 0], [3, 0], [4, 7], [6, 0]]) pas[i * 8 + k].push({ voix: 'basse', m: b + n, d: 1.5, v: k ? 0.17 : 0.26 })
    for (const n of q.slice(0, 3)) pas[i * 8].push({ voix: 'nappe', m: b + 24 + n, d: 8, v: 0.024 })
  })
  frappe(pas, 'charley', 0.03, 'x.oxx.o.')
  return { bpm: 92, swing: 0.2, volume: 0.62, pas }
}

const FAIRE = { accueil, croustille, quiz, mimes, killer }
const faites: Partial<Record<Ambiance, Piste>> = {}
const piste = (n: Ambiance) => (faites[n] ??= FAIRE[n]())

const bruits = new WeakMap<Ctx, AudioBuffer>()
export function bruit(c: Ctx) {
  let b = bruits.get(c)
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const x = b.getChannelData(0)
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1
    bruits.set(c, b)
  }
  return b
}

function osc(c: Ctx, out: AudioNode, type: OscillatorType, f: number, t: number, attaque: number, d: number, v: number, desaccord = 0) {
  const o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.value = f
  o.detune.value = desaccord
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + attaque)
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, attaque + 0.03))
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + Math.max(d, attaque + 0.03) + 0.02)
  return o
}
export function grain(c: Ctx, out: AudioNode, type: BiquadFilterType, f: number, t: number, d: number, v: number, q = 1) {
  const s = c.createBufferSource(), fi = c.createBiquadFilter(), g = c.createGain()
  s.buffer = bruit(c)
  fi.type = type
  fi.frequency.value = f
  fi.Q.value = q
  g.gain.setValueAtTime(v, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(fi).connect(g).connect(out)
  s.start(t, Math.random() * 1.5, d + 0.02)
}
function filtre(c: Ctx, out: AudioNode, f: number) {
  const x = c.createBiquadFilter()
  x.type = 'lowpass'
  x.frequency.value = f
  x.connect(out)
  return x
}

function note(c: Ctx, out: AudioNode, { voix, m, d, v }: Evt, t: number, croche: number) {
  const f = freq(m), s = d * croche
  if (voix === 'cloche') { osc(c, out, 'sine', f, t, 0.006, Math.max(0.7, s * 1.3), v); osc(c, out, 'sine', f * 2, t, 0.004, 0.45, v * 0.35); osc(c, out, 'sine', f * 5.4, t, 0.002, 0.09, v * 0.16) }
  else if (voix === 'pizz') { osc(c, filtre(c, out, 2200), 'triangle', f, t, 0.005, Math.min(0.5, s + 0.16), v); osc(c, out, 'sine', f * 2, t, 0.003, 0.12, v * 0.3) }
  else if (voix === 'basse') { osc(c, out, 'sine', f, t, 0.012, s + 0.08, v); osc(c, filtre(c, out, 700), 'triangle', f * 2, t, 0.01, s * 0.8, v * 0.3) }
  else if (voix === 'clarinette') { const x = filtre(c, out, 2400); osc(c, x, 'square', f, t, 0.014, s * 0.95, v * 0.55); osc(c, x, 'triangle', f, t, 0.014, s * 0.95, v, 6) }
  else if (voix === 'pique') osc(c, filtre(c, out, 1700), 'sawtooth', f, t, 0.006, Math.min(0.24, s + 0.05), v)
  else if (voix === 'nappe') { const x = filtre(c, out, 1300); osc(c, x, 'sawtooth', f, t, Math.min(0.25, s / 3), s, v, -7); osc(c, x, 'sawtooth', f, t, Math.min(0.25, s / 3), s, v, 7) }
  else if (voix === 'grelot') grain(c, out, 'highpass', 7200, t, 0.07, v)
  else if (voix === 'charley') grain(c, out, 'highpass', 8500, t, 0.04, v)
  else if (voix === 'claque') grain(c, out, 'bandpass', 1900, t, 0.09, v, 1.6)
  else if (voix === 'tac') grain(c, out, 'bandpass', 3200, t, 0.025, v * 2, 6)
  else { const o = osc(c, out, 'sine', 120, t, 0.004, 0.22, v); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12) }
}

/** Écrit la suite de la musique jusqu'à l'instant demandé et renvoie où elle s'est arrêtée. `tension` va de 0 à 1. */
export function ecrire(c: Ctx, out: AudioNode, n: Ambiance, i: number, t: number, jusque: number, tension = 0) {
  const p = piste(n)
  while (t < jusque) {
    const croche = 30 / p.bpm / (1 + tension * 0.4)
    const q = t + (i % 2 ? croche * (p.swing ?? 0) : 0)
    const ton = tension > 0.85 ? 2 : tension > 0.6 ? 1 : 0
    for (const e of p.pas[i % p.pas.length]) note(c, out, ton ? { ...e, m: e.m + ton } : e, q, croche)
    if (tension > 0.5) grain(c, out, 'highpass', 8000, t + croche / 2, 0.03, 0.05 * tension)
    t += croche
    i++
  }
  return { i, t }
}

export function salle(c: Ctx) {
  const n = c.sampleRate * 1.4
  const b = c.createBuffer(2, n, c.sampleRate)
  for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 }
  const conv = c.createConvolver()
  conv.buffer = b
  return conv
}

let enCours: { nom: Ambiance; bus: GainNode; i: number; t: number; minuteur: ReturnType<typeof setInterval> } | null = null
let tension = 0
export const tendre = (x: number) => { tension = Math.max(0, Math.min(1, x)) }

/** Change d'ambiance en fondu. La même ambiance continue sans repartir du début, seul son niveau bouge. */
export function ambiance(c: AudioContext, sortie: AudioNode, nom: Ambiance | null, niveau = 1) {
  const t = c.currentTime
  if (enCours && enCours.nom !== nom) {
    const { bus, minuteur } = enCours
    clearInterval(minuteur)
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(0, t, 0.22)
    setTimeout(() => bus.disconnect(), 1500)
    enCours = null
  }
  if (!nom) return
  const cible = piste(nom).volume * niveau
  if (enCours) { enCours.bus.gain.setTargetAtTime(cible, t, 0.35); return }
  const bus = c.createGain()
  bus.gain.value = 0
  bus.gain.setTargetAtTime(cible, t + 0.1, 0.4)
  bus.connect(sortie)
  const e = { nom, bus, i: 0, t: t + 0.25, minuteur: setInterval(() => avancer(), 120) }
  // Une seconde d'avance : la musique tient même si l'onglet ralentit.
  const avancer = () => {
    if (c.state !== 'running') return
    if (e.t < c.currentTime) e.t = c.currentTime + 0.05
    Object.assign(e, ecrire(c, bus, nom, e.i, e.t, c.currentTime + 1.1, nom === 'quiz' ? tension : 0))
  }
  enCours = e
  avancer()
}
