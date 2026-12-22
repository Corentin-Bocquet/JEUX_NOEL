import { useEffect, useState, useSyncExternalStore } from 'react'
import { appeler } from '../lib/etat'
import type { Retour } from '../lib/types'

let message = ''
let n = 0
const abonnes = new Set<() => void>()
function dire(m: string) { message = m; n++; abonnes.forEach((f) => f()) }

/** Toute action de l'hôte passe par ici : une erreur s'affiche toujours, jamais avalée. */
export async function agir(action: string, p: Record<string, unknown> = {}): Promise<Retour> {
  const r = await appeler('jn_admin', { p_action: action, p })
  if (!r.ok) dire(r.erreur ?? 'Réessaie.')
  return r
}

export function Bulle() {
  const v = useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => n)
  const [o, setO] = useState(false)
  useEffect(() => {
    if (!v) return
    setO(true)
    const t = setTimeout(() => setO(false), 3500)
    return () => clearTimeout(t)
  }, [v])
  return (
    <div role="alert" className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] mx-auto max-w-sm rounded-2xl bg-encre px-5 py-3 text-center font-extrabold text-white transition-[transform,opacity] duration-200 ease-sortie" style={{ opacity: o ? 1 : 0, transform: o ? 'none' : 'translateY(16px)' }}>{o ? message : ''}</div>
  )
}
