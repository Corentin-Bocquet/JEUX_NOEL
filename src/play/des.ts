import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { AvatarT } from '../lib/types'
import { hasard } from '../ui/Avatar'

// Le seul bruit que fait un téléphone : choisir sa tête ne trahit personne. Il se tait avec le bouton silencieux.
let ctx: AudioContext | null = null
const bruits = new Map<string, AudioBuffer>()
function preparer() {
  if (ctx) return void ctx.resume()
  try {
    ctx = new AudioContext()
    for (const n of ['cran', 'pop']) void fetch(`${import.meta.env.BASE_URL}son/effets/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).then((b) => bruits.set(n, b)).catch(() => {})
  } catch { /* pas de son, tant pis */ }
}
function bruit(n: string, v: number) {
  const b = bruits.get(n)
  if (!ctx || !b || ctx.state !== 'running') return
  const s = ctx.createBufferSource(), g = ctx.createGain()
  s.buffer = b
  g.gain.value = v
  s.connect(g).connect(ctx.destination)
  s.start()
}

/** Les têtes défilent, ralentissent, puis la dernière reste. `montre` est la tête de passage, nulle quand le dé est posé. */
export function useDes(poser: (a: AvatarT) => void) {
  const calme = useReducedMotion()
  const [montre, setMontre] = useState<AvatarT | null>(null)
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const fin = useRef(poser)
  fin.current = poser
  useEffect(() => () => clearTimeout(t.current), [])
  const lancer = () => {
    if (montre) return
    preparer()
    navigator.vibrate?.(10)
    if (calme) return fin.current(hasard())
    let i = 0
    const pas = () => {
      if (i === 15) { setMontre(null); fin.current(hasard()); bruit('pop', 0.7); navigator.vibrate?.(25); return }
      setMontre(hasard())
      bruit('cran', 0.5)
      // De 55 à 240 ms : environ 1,7 seconde en tout.
      t.current = setTimeout(pas, 55 + 185 * (i / 14) ** 2.4)
      i++
    }
    pas()
  }
  return { montre, lancer, roule: !!montre }
}
