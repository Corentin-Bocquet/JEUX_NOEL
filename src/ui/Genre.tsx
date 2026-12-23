import { Detective, FilmSlate, Gift, MaskHappy, PawPrint, PersonSimpleRun } from '@phosphor-icons/react'
import type { GenreMime } from '../lib/types'

const GENRES = {
  action: { nom: 'Une action', I: PersonSimpleRun },
  objet: { nom: 'Un objet', I: Gift },
  animal: { nom: 'Un animal', I: PawPrint },
  personnage: { nom: 'Un personnage', I: Detective },
  scene: { nom: 'Une scène', I: MaskHappy },
  film: { nom: 'Un film', I: FilmSlate },
}

/** Ce qu'il faut deviner : action, objet, animal, personnage, scène ou film. La taille suit celle du texte autour. */
export function Genre({ g, className = '' }: { g: GenreMime | null | undefined; className?: string }) {
  const x = g && GENRES[g]
  if (!x) return null
  return <span data-genre={g} className={`inline-flex items-center gap-[0.35em] bg-[#FFC800] font-black whitespace-nowrap text-encre ${className}`}><x.I weight="fill" size="1.15em" />{x.nom}</span>
}
