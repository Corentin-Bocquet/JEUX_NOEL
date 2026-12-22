import { DotsSixVertical } from '@phosphor-icons/react'
import { Reorder, useDragControls } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

function Ligne({ id, children, fini, monter }: { id: string; children: ReactNode; fini: () => void; monter: (sens: -1 | 1) => void }) {
  const c = useDragControls()
  return (
    <Reorder.Item value={id} dragListener={false} dragControls={c} onDragEnd={fini} className="relative flex items-stretch rounded-2xl border-2 border-trait bg-white" whileDrag={{ scale: 1.02, zIndex: 10, boxShadow: '0 8px 24px rgb(0 0 0 / 0.16)' }}>
      <button aria-label="Déplacer (flèches haut et bas)" className="poignee grid w-11 shrink-0 place-items-center text-gris" onPointerDown={(e) => c.start(e)}
        onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); monter(e.key === 'ArrowUp' ? -1 : 1) } }}><DotsSixVertical size={24} weight="bold" /></button>
      {children}
    </Reorder.Item>
  )
}

/** Liste à glisser-déposer. L'ordre local fait foi jusqu'à ce que le serveur l'ait enregistré. */
export function Tri<T>({ items, cle, rendre, enregistrer }: { items: T[]; cle: (t: T) => string; rendre: (t: T) => ReactNode; enregistrer: (ids: string[]) => Promise<unknown> }) {
  const serveur = items.map(cle)
  const [ids, setIds] = useState(serveur)
  const occupe = useRef(false)
  const dernier = useRef(ids)
  dernier.current = ids
  const signature = serveur.join()
  useEffect(() => { if (!occupe.current) setIds(serveur) }, [signature]) // eslint-disable-line
  const garder = async (l: string[]) => { await enregistrer(l); occupe.current = false }
  const par = new Map(items.map((t) => [cle(t), t]))
  return (
    <Reorder.Group axis="y" values={ids} onReorder={(l) => { occupe.current = true; setIds(l) }} className="grid gap-2">
      {ids.filter((i) => par.has(i)).map((i) => (
        <Ligne key={i} id={i} fini={() => occupe.current && garder(dernier.current)} monter={(s) => {
          const l = [...ids]
          const x = l.indexOf(i)
          if (x + s < 0 || x + s >= l.length) return
          ;[l[x], l[x + s]] = [l[x + s], l[x]]
          occupe.current = true
          setIds(l)
          void garder(l)
        }}>{rendre(par.get(i)!)}</Ligne>
      ))}
    </Reorder.Group>
  )
}

export function Bascule({ v, changer, nom }: { v: boolean; changer: (v: boolean) => void; nom: string }) {
  const [o, setO] = useState(v)
  useEffect(() => setO(v), [v])
  return (
    <button role="switch" aria-checked={o} aria-label={nom} onClick={() => { setO(!o); changer(!o) }} className="grid min-h-11 w-16 shrink-0 place-items-center">
      <span className={`relative h-8 w-14 rounded-full ${o ? 'bg-vert-f' : 'bg-[#B8B8B8]'}`} style={{ transition: 'background-color 160ms ease' }}>
        <span className="absolute top-1 left-1 size-6 rounded-full bg-white" style={{ transform: `translateX(${o ? 24 : 0}px)`, transition: 'transform 180ms var(--ease-sortie)' }} />
      </span>
    </button>
  )
}
