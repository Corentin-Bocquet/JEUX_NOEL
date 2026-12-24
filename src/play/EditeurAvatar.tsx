import { Crown, DiceFive, Palette, PencilSimple, Scissors, Smiley } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { appeler } from '../lib/etat'
import type { AvatarT, Moi } from '../lib/types'
import { Avatar, CHEVEUX, DECOS, FONDS, NB, PEAUX, PULLS } from '../ui/Avatar'
import { Bouton, Feuille } from '../ui/base'
import { useDes } from './des'

const PARTIES = [
  { k: 'a', nom: 'Déco', I: Crown },
  { k: 'y', nom: 'Visage', I: Smiley },
  { k: 'c', nom: 'Cheveux', I: Scissors },
  { k: 'h', nom: 'Couleurs', I: Palette },
] as const

function Pastilles({ l, v, choisir }: { l: string[]; v: number; choisir: (i: number) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {l.map((c, i) => (
        <button key={c} aria-label={`Couleur ${i + 1}`} aria-pressed={v === i} onClick={() => choisir(i)} className={`grid size-11 place-items-center rounded-2xl border-2 ${v === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`}>
          <span className="size-7 rounded-lg" style={{ background: c }} />
        </button>
      ))}
    </div>
  )
}

/** Les onglets et les modèles : le même choix à l'arrivée et dans « Moi ». La hauteur ne bouge pas d'un onglet à l'autre. */
export function ChoixAvatar({ a, changer }: { a: AvatarT; changer: (a: AvatarT) => void }) {
  const [p, setP] = useState<(typeof PARTIES)[number]['k']>('a')
  const poser = (k: keyof AvatarT) => (i: number) => { navigator.vibrate?.(8); changer({ ...a, [k]: i }) }
  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-4 border-b-2 border-trait" role="tablist">
        {PARTIES.map(({ k, nom, I }) => (
          <button key={k} role="tab" aria-selected={p === k} onClick={() => setP(k)} className={`-mb-0.5 grid min-h-14 justify-items-center gap-0.5 border-b-[3px] pb-1.5 text-[14px] font-extrabold ${p === k ? 'border-bleu text-bleu-t' : 'border-transparent text-gris'}`}><I size={26} weight={p === k ? 'fill' : 'bold'} />{nom}</button>
        ))}
      </div>
      <div className="grid min-h-[216px] content-start gap-3">
        {p === 'h' ? (
          <><Pastilles l={PEAUX} v={a.p} choisir={poser('p')} /><Pastilles l={FONDS} v={a.f} choisir={poser('f')} /><Pastilles l={PULLS} v={a.h} choisir={poser('h')} /></>
        ) : (
          <>
            <div className="grid grid-cols-5 gap-2">
              {(p === 'a' ? DECOS : Array.from({ length: NB[p] }, (_, i) => i)).map((i) => (
                <button key={i} aria-label={`Modèle ${i + 1}`} aria-pressed={a[p] === i} onClick={() => poser(p)(i)}
                  className={`relief grid h-[62px] place-items-center rounded-2xl border-2 ${a[p] === i ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`} style={{ ['--tranche' as string]: a[p] === i ? '#84D8FF' : '#E5E5E5' }}>
                  <Avatar a={{ ...a, ...(p === 'c' ? { a: 0 } : {}), [p]: i }} taille={52} cadre={false} />
                </button>
              ))}
            </div>
            {p === 'c' && <Pastilles l={CHEVEUX} v={a.k} choisir={poser('k')} />}
          </>
        )}
      </div>
    </div>
  )
}

/** Un avatar qu'on touche pour le changer, à tout moment de la soirée. */
export function MonAvatar({ moi, taille, children }: { moi: Moi; taille: number; children?: ReactNode }) {
  const [a, setA] = useState<AvatarT | null>(null)
  const { montre, lancer, roule } = useDes((x) => setA((v) => (v ? x : null)))
  return (
    <>
      <button className="relative grid justify-items-center gap-4" aria-label="Modifier mon avatar" onClick={() => setA(moi.avatar)}>
        <span className="relative">
          <Avatar a={moi.avatar} taille={taille} />
          <span data-pose className="absolute right-0 bottom-0 grid size-12 place-items-center rounded-full border-4 border-white bg-bleu-f text-white"><PencilSimple size={22} weight="fill" /></span>
        </span>
        {children}
      </button>
      <Feuille ouverte={!!a} fermer={() => setA(null)} titre="Mon personnage">
        {a && (
          <div className="grid gap-3">
            <div className="relative mx-auto">
              <motion.span key={roule ? 'roule' : JSON.stringify(a)} className="block" initial={{ transform: 'scale(0.95)' }} animate={{ transform: 'scale(1)' }} transition={{ type: 'spring', duration: 0.4, bounce: 0.45 }}><Avatar a={montre ?? a} taille={132} /></motion.span>
              <button aria-label="Au hasard" onClick={lancer} className="relief absolute -right-7 -bottom-1 grid size-13 place-items-center rounded-2xl border-2 border-trait bg-white text-violet-t"><DiceFive size={30} weight="fill" className={roule ? 'de-roule' : ''} /></button>
            </div>
            <ChoixAvatar a={a} changer={setA} />
            <Bouton disabled={roule} onClick={async () => { const { e: _, ...net } = a; await appeler('jn_avatar', { p_avatar: net }); setA(null) }}>Enregistrer</Bouton>
          </div>
        )}
      </Feuille>
    </>
  )
}
