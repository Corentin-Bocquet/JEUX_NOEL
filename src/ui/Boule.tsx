import { motion, useReducedMotion } from 'motion/react'
import type { AvatarT } from '../lib/types'
import { Avatar } from './Avatar'

// La fêlure : une ligne brisée de haut en bas. Chaque moitié est une copie découpée le long de cette ligne.
const FELURE = [[52, -2], [43, 17], [60, 33], [40, 50], [59, 67], [44, 83], [54, 102]]
const GAUCHE = `polygon(-2% -2%, ${FELURE.map(([x, y]) => `${x}% ${y}%`).join(', ')}, -2% 102%)`
const DROITE = `polygon(102% -2%, ${FELURE.map(([x, y]) => `${x}% ${y}%`).join(', ')}, 102% 102%)`
const ECLATS = [[-62, -30, 40], [58, -48, -70], [-48, 34, 120], [66, 22, 200], [-20, -66, 15], [28, 62, 260], [-72, 8, 310], [44, -14, 95]]

function Tete({ a, t, gris }: { a: AvatarT; t: number; gris?: boolean }) {
  return (
    <span className="relative block rounded-full" style={{ width: t, height: t, filter: gris ? 'grayscale(1) brightness(1.08)' : undefined }}>
      <Avatar a={a} taille={t} />
      {/* Verre : bord et reflet, comme une vraie boule. */}
      <svg viewBox="0 0 100 100" className="absolute inset-0" width={t} height={t} aria-hidden>
        <circle cx="50" cy="50" r="47.5" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="5" />
        <path d="M16 38Q22 19 40 13" stroke="#fff" strokeOpacity=".8" strokeWidth="6" fill="none" strokeLinecap="round" />
      </svg>
    </span>
  )
}

/** Un joueur en boule de Noël. Éliminé : la boule se fend en deux sur toute sa hauteur. */
export function Boule({ a, taille, cassee = false, delai }: { a: AvatarT; taille: number; cassee?: boolean; delai?: number }) {
  const calme = useReducedMotion()
  const anime = delai !== undefined && !calme
  const t = { delay: delai ?? 0, duration: 0.55, ease: [0.23, 1, 0.32, 1] as const }
  const moitie = (cote: -1 | 1) => (
    <motion.span className="absolute inset-0 block" style={{ clipPath: cote < 0 ? GAUCHE : DROITE, transformOrigin: '50% 100%' }}
      initial={anime ? { transform: 'translate(0%, 0%) rotate(0deg)' } : false}
      animate={{ transform: cote < 0 ? 'translate(-7%, 2%) rotate(-9deg)' : 'translate(8%, 6%) rotate(11deg)' }} transition={anime ? t : { duration: 0 }}>
      <Tete a={a} t={taille} gris />
    </motion.span>
  )
  return (
    <span className="relative block" style={{ width: taille, height: taille * 1.13 }} data-dessin>
      <svg viewBox="0 0 30 18" className="absolute left-1/2 -translate-x-1/2" style={{ top: 0, width: taille * 0.27, height: taille * 0.162 }} aria-hidden>
        <circle cx="15" cy="4.5" r="3.4" fill="none" stroke="#D89B00" strokeWidth="2.4" />
        <rect x="6" y="7" width="18" height="11" rx="2.5" fill={cassee ? '#D9C27A' : '#FFC800'} /><path d="M11 8v9M15 8v9M19 8v9" stroke="#D89B00" strokeWidth="1.4" />
      </svg>
      <span className="absolute left-0 block" style={{ top: taille * 0.13, width: taille, height: taille }}>
        {!cassee ? <Tete a={a} t={taille} /> : <>
          {moitie(-1)}{moitie(1)}
          {anime && <motion.span className="absolute inset-0 block" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: t.delay, duration: 0.05 }}><Tete a={a} t={taille} /></motion.span>}
          {anime && ECLATS.map(([x, y, r], i) => (
            <motion.i key={i} className="absolute top-1/2 left-1/2 block" style={{ width: taille * 0.09, height: taille * 0.09, background: i % 2 ? '#fff' : '#FFC800', clipPath: 'polygon(50% 0, 100% 80%, 10% 100%)' }}
              initial={{ opacity: 0, transform: 'translate(-50%, -50%)' }} animate={{ opacity: [0, 1, 1, 0], transform: `translate(${x * taille / 60}px, ${y * taille / 60}px) rotate(${r}deg)` }} transition={{ ...t, duration: 0.9 }} />
          ))}
        </>}
      </span>
    </span>
  )
}

/** Viseur qui se referme sur la cible. */
export function Viseur({ taille, couleur = '#fff' }: { taille: number; couleur?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={taille} height={taille} aria-hidden fill="none" stroke={couleur} strokeLinecap="round">
      <circle cx="50" cy="50" r="41" strokeWidth="4" strokeDasharray="44 20.4" strokeDashoffset="22" />
      <path d="M50 1v20M50 79v20M1 50h20M79 50h20" strokeWidth="5" />
    </svg>
  )
}
