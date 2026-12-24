import { Faders, Gavel, MusicNotes, Plus, SpeakerHigh, SpeakerSlash, Sparkle } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { ajouterPerso, nbPerso, viderPerso } from '../lib/musique'
import { regler, sons, useReglages } from '../lib/sons'

const ICONE = 'grid size-12 shrink-0 place-items-center rounded-2xl text-gris hover:bg-fond'

/** Couper le son d'un clic (ou touche M), et doser musique et effets. Toujours à portée : dans la barre, ou dans le coin sans barre. */
export function ReglageSon() {
  const r = useReglages()
  const [ouvert, setOuvert] = useState(false)
  const [miennes, setMiennes] = useState(nbPerso())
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
      <button aria-label="Volume" title="Volume" aria-expanded={ouvert} className={ICONE} onClick={() => { setMiennes(nbPerso()); setOuvert(!ouvert) }}><Faders size={27} weight="bold" /></button>
      {ouvert && <div data-volume className="absolute right-0 bottom-[62px] z-50 grid w-[360px] gap-3 rounded-3xl border-2 border-trait bg-white p-5 text-encre" style={{ boxShadow: '0 6px 0 #E5E5E5' }} data-pose>{ligne('musique', 'Musique', MusicNotes)}{ligne('effets', 'Effets', Sparkle)}
        <label className="flex cursor-pointer items-center gap-3 border-t-2 border-trait pt-3 text-lg font-extrabold">
          <Gavel size={26} weight="fill" className="text-gris" /><span className="flex-1">Musique des gages auto</span>
          <input type="checkbox" checked={r.gageAuto} onChange={(x) => regler({ gageAuto: x.target.checked })} className="size-7" style={{ accentColor: '#58CC02' }} />
        </label>
        <div className="flex items-center gap-3 border-t-2 border-trait pt-3 text-lg font-extrabold">
          <label className="flex flex-1 cursor-pointer items-center gap-3 rounded-2xl py-1 hover:bg-fond">
            <Plus size={26} weight="bold" className="text-gris" />{miennes ? `${miennes} musique${miennes > 1 ? 's' : ''} à toi` : 'Tes musiques d\'accueil'}
            <input type="file" accept="audio/*" multiple className="sr-only" onChange={async (x) => { const l = [...(x.target.files ?? [])]; x.target.value = ''; if (l.length) await ajouterPerso(l).catch(() => {}); setMiennes(nbPerso()) }} />
          </label>
          {miennes > 0 && <button className="shrink-0 rounded-xl px-3 py-1 text-rouge-t hover:bg-fond" onClick={async () => { await viderPerso().catch(() => {}); setMiennes(0) }}>Enlever</button>}
        </div>
        <a href={`${import.meta.env.BASE_URL}son/CREDITS.md`} target="_blank" rel="noreferrer" className="text-sm font-bold text-gris">Musiques : Kevin MacLeod, CC BY 4.0. Gages : extraits iTunes</a>
      </div>}
    </div>
  )
}
