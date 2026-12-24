import { useEffect, useState } from 'react'
import { appeler } from '../lib/etat'

const vues = new Map<number, string>()

/** L'image d'un secret, demandée une seule fois par manche. Nulle tant qu'elle n'est pas là : l'écran se passe d'elle. */
export function useImageSecret(manche: number | null, existe: boolean | undefined) {
  const [src, setSrc] = useState<string | null>(() => (manche ? vues.get(manche) ?? null : null))
  useEffect(() => {
    setSrc(manche ? vues.get(manche) ?? null : null)
    if (!manche || !existe || vues.has(manche)) return
    let vivant = true
    void appeler('jn_image', { p_manche: manche }).then((r) => {
      const i = (r as { image?: string | null }).image
      if (!r.ok || !i) return
      vues.set(manche, i)
      if (vivant) setSrc(i)
    })
    return () => { vivant = false }
  }, [manche, existe])
  return src
}

export function ImageSecret({ src, taille }: { src: string; taille: number }) {
  return (
    <span data-image-secret className="block shrink-0 overflow-hidden bg-white" style={{ width: taille, height: taille, padding: taille * 0.04, borderRadius: taille * 0.13, boxShadow: `0 0 0 3px #E5E5E5, 0 ${Math.round(taille * 0.03)}px 0 2px #D5D5D5` }}>
      <img src={src} alt="" className="block size-full object-cover" style={{ borderRadius: taille * 0.095 }} />
    </span>
  )
}
