import { Faders, MusicNotes, SpeakerHigh, SpeakerSlash, Sparkle } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { regler, sons, useReglages } from '../lib/sons'

const ICONE = 'grid size-12 shrink-0 place-items-center rounded-2xl text-gris hover:bg-fond'

/** Couper le son d'un clic (ou touche M), et doser musique et effets. Toujours à portée : dans la barre, ou dans le coin sans barre. */
export function ReglageSon() {
  const r = useReglages()
  const [ouvert, setOuvert] = useState(false)
  const boite = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOuvert(false)
      if (ev.key.toLowerCase() !== 'm' || ev.repeat || ev.metaKey || ev.ctrlKey || (ev.target instanceof HTMLElement && ev.target.closest('input:not([type=range]), textarea'))) return
      regler({ muet: !r.muet })
    }
    const g = (ev: PointerEvent) => { if (!boite.current?.contains(ev.target as Node)) setOuvert(false) }
    addEventListener('keydown', f)
    addEventListener('pointerdown', g)
    return () => { removeEventListener('keydown', f); removeEventListener('pointerdown', g) }
  }, [r.muet])
  const ligne = (cle: 'musique' | 'effets', nom: string, I: typeof MusicNotes) => (
    <label className="grid grid-cols-[28px_84px_1fr] items-center gap-3 text-lg font-extrabold">
      <I size={26} weight="fill" className="text-gris" />{nom}
      <input type="range" min={0} max={100} value={Math.round(r[cle] * 100)} className="h-8 w-full" style={{ accentColor: '#58CC02' }}
        onChange={(x) => regler({ [cle]: Number(x.target.value) / 100, muet: false })} onPointerUp={() => cle === 'effets' && sons.arrivee()} />
    </label>
  )
  return (
    <div ref={boite} className="relative flex shrink-0">
      <button aria-label={r.muet ? 'Remettre le son' : 'Couper le son'} title={r.muet ? 'Remettre le son' : 'Couper le son'} aria-pressed={r.muet} className={`${ICONE} ${r.muet ? 'text-rouge-t!' : ''}`} onClick={() => regler({ muet: !r.muet })}>{r.muet ? <SpeakerSlash size={27} weight="bold" /> : <SpeakerHigh size={27} weight="bold" />}</button>
      <button aria-label="Volume" title="Volume" aria-expanded={ouvert} className={ICONE} onClick={() => setOuvert(!ouvert)}><Faders size={27} weight="bold" /></button>
      {ouvert && <div data-volume className="absolute right-0 bottom-[62px] z-50 grid w-[360px] gap-3 rounded-3xl border-2 border-trait bg-white p-5 text-encre" style={{ boxShadow: '0 6px 0 #E5E5E5' }} data-pose>{ligne('musique', 'Musique', MusicNotes)}{ligne('effets', 'Effets', Sparkle)}</div>}
    </div>
  )
}
