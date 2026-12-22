import { DiceFive } from '@phosphor-icons/react'
import { useState } from 'react'
import type { AvatarT } from '../lib/types'
import { Avatar, CHEVEUX, FONDS, hasard, NB, PEAUX, PULLS } from '../ui/Avatar'

const PARTIES = [
  { k: 'y', nom: 'Visage' },
  { k: 'c', nom: 'Cheveux' },
  { k: 'a', nom: 'Style' },
  { k: 'h', nom: 'Couleurs' },
] as const

function Pastilles({ l, v, choisir }: { l: string[]; v: number; choisir: (i: number) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {l.map((c, i) => (
        <button key={c} aria-label={`Couleur ${i + 1}`} aria-pressed={v === i} onClick={() => choisir(i)} className={`grid size-11 place-items-center rounded-2xl border-2 ${v === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`}>
          <span className="size-7 rounded-lg" style={{ background: c }} />
        </button>
      ))}
    </div>
  )
}

export function EditeurAvatar({ a, changer }: { a: AvatarT; changer: (a: AvatarT) => void }) {
  const [p, setP] = useState<(typeof PARTIES)[number]['k']>('y')
  const poser = (k: keyof AvatarT) => (i: number) => changer({ ...a, [k]: i })
  return (
    <div className="grid gap-4">
      <div className="relative mx-auto">
        <Avatar a={a} taille={148} />
        <button aria-label="Au hasard" onClick={() => changer(hasard())} className="relief absolute -right-5 -bottom-1 grid size-13 place-items-center rounded-2xl border-2 border-trait bg-white text-violet-t">
          <DiceFive size={30} weight="fill" />
        </button>
      </div>
      <div className="flex border-b-2 border-trait" role="tablist">
        {PARTIES.map(({ k, nom }) => (
          <button key={k} role="tab" aria-selected={p === k} onClick={() => setP(k)} className={`-mb-0.5 min-h-11 flex-1 border-b-[3px] text-[14px] font-extrabold ${p === k ? 'border-bleu text-bleu-t' : 'border-transparent text-gris'}`}>{nom}</button>
        ))}
      </div>
      {p === 'h' ? (
        <div className="grid gap-4"><Pastilles l={PEAUX} v={a.p} choisir={poser('p')} /><Pastilles l={FONDS} v={a.f} choisir={poser('f')} /><Pastilles l={PULLS} v={a.h} choisir={poser('h')} /></div>
      ) : (
        <>
          {p === 'c' && <Pastilles l={CHEVEUX} v={a.k} choisir={poser('k')} />}
          <div className="grid grid-cols-4 gap-2.5">
            {Array.from({ length: NB[p] }, (_, i) => (
              <button key={i} aria-label={`Modèle ${i + 1}`} aria-pressed={a[p] === i} onClick={() => poser(p)(i)}
                className={`relief grid aspect-square place-items-center rounded-2xl border-2 ${a[p] === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`} style={{ ['--tranche' as string]: a[p] === i ? '#84D8FF' : '#E5E5E5' }}>
                <Avatar a={{ ...a, ...(p !== 'a' ? { a: p === 'c' ? 0 : a.a } : {}), [p]: i }} taille={62} cadre={false} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
