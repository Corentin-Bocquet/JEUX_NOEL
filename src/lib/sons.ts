// Sons courts fabriqués à la volée, aucun fichier audio.
let ctx: AudioContext | null = null
let sortie: GainNode | null = null

export function activerSons() {
  if (!ctx) {
    ctx = new AudioContext()
    sortie = ctx.createGain()
    sortie.gain.value = 0.5
    const comp = ctx.createDynamicsCompressor()
    sortie.connect(comp).connect(ctx.destination)
  }
  void ctx.resume()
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
  tic: () => jouer([{ f: 1150, d: 0.05, v: 0.18, type: 'square' }]),
  cran: () => jouer([{ f: 1500, vers: 700, d: 0.035, v: 0.2, type: 'square' }]),
  rate: () => jouer([{ f: 330, d: 0.25, v: 0.35 }, { f: 262, t: 0.22, d: 0.25, v: 0.35 }, { f: 196, t: 0.44, d: 0.6, v: 0.4 }]),
  compte: () => jouer([{ f: 440, d: 0.18, v: 0.4 }, { f: 880, d: 0.18, v: 0.2 }]),
  gong: () => jouer([{ f: 196, d: 0.9, v: 0.5 }, { f: 147, t: 0.02, d: 1.1, v: 0.4, type: 'sine' }]),
  revelation: () => jouer([...Array(10)].map((_, i) => ({ f: 262 * 2 ** (i / 7), t: i * 0.09, d: 0.12, v: 0.22 }))),
  bravo: () => jouer([{ f: 523 }, { f: 659, t: 0.1 }, { f: 784, t: 0.2 }, { f: 1047, t: 0.3, d: 0.5, v: 0.4 }]),
  defense: () => jouer([{ f: 110, d: 0.35, v: 0.5, type: 'sawtooth' }, { f: 110, t: 0.4, d: 0.35, v: 0.5, type: 'sawtooth' }, { f: 87, t: 0.8, d: 0.8, v: 0.55, type: 'sawtooth' }]),
  elimination: () => { jouer([{ f: 700, vers: 60, d: 0.9, v: 0.45, type: 'sawtooth' }, { f: 55, t: 0.9, d: 0.7, v: 0.6, type: 'sine' }]); souffle(0.8, 0.25, 3000, 200) },
  casse: () => { souffle(0.5, 0.45, 6000, 900); jouer([2600, 3300, 2100, 3900, 1700].map((f, i) => ({ f, t: i * 0.045, d: 0.22, v: 0.12, type: 'sine' as const }))) },
  fanfare: () => jouer([523, 523, 523, 698, 880, 784, 698, 1047].map((f, i) => ({ f, t: [0, 0.14, 0.28, 0.42, 0.7, 0.98, 1.12, 1.26][i], d: i === 7 ? 0.9 : 0.24, v: 0.35 }))),
}

/* Petite boucle d'attente pendant les réponses : une basse, une clochette, un grelot. Mélodie originale. */
let boucle: ReturnType<typeof setInterval> | undefined
export function musique(joue: boolean) {
  clearInterval(boucle)
  boucle = undefined
  if (!joue) return
  const basse = [131, 131, 175, 175, 196, 196, 131, 98]
  const air = [523, 659, 784, 0, 698, 880, 784, 0, 587, 784, 988, 0, 784, 659, 523, 0]
  let i = 0
  const pas = () => {
    const t = i++ % 16
    const notes: Note[] = [{ f: 5200, d: 0.03, v: t % 2 ? 0.02 : 0.04, type: 'square' }]
    if (t % 2 === 0) notes.push({ f: basse[t / 2], d: 0.22, v: 0.16, type: 'sine' })
    if (air[t]) notes.push({ f: air[t], d: 0.16, v: 0.07 })
    jouer(notes)
  }
  pas()
  boucle = setInterval(pas, 230)
}
