import { useEffect, useRef, useState } from 'react'
import { heure } from './etat'
import type { Joueur, Jeu } from './types'

export const JEUX: Record<Jeu, { nom: string; couleur: string; tranche: string; regles: string }> = {
  croustille: {
    nom: 'Ça croustille',
    couleur: '#FF9600',
    tranche: '#DC7F00',
    regles:
      'Tu préfères : la minorité se défend. Plus capable de : la personne la plus désignée se défend. Égalité : tout le monde y passe. Unanimité : personne. Chaque défense dure 30 secondes, sans prononcer les mots interdits.',
  },
  secrets: {
    nom: 'Le quiz des secrets',
    couleur: '#A35FD4',
    tranche: '#8446B5',
    regles:
      'À qui appartient ce secret ? Plus tu réponds vite et juste, plus tu marques : de 500 à 1000 points, avec un bonus quand tu enchaînes. L\'auteur du secret ne marque rien sur sa question.',
  },
  killer: {
    nom: 'Le Killer',
    couleur: '#FF4B4B',
    tranche: '#E02F2F',
    regles:
      'Tu as une cible et une mission. Pousse ta cible à le faire sans qu\'elle se doute de rien. Si elle confirme, elle est éliminée et tu récupères sa cible et sa mission. Le dernier en jeu gagne.',
  },
  mimes: {
    nom: 'Les mimes',
    couleur: '#1CB0F6',
    tranche: '#1899D6',
    regles: 'Deux équipes, 45 secondes par mime. Pas un mot, pas un bruit. Un point par mime trouvé par son équipe.',
  },
}

/** Les deux camps de « Tu préfères » : mêmes couleurs sur la télé et le téléphone. */
export const COTES = [{ c: '#1899D6', t: '#1379AD' }, { c: '#E8663A', t: '#C04A22' }] as const

export const FORMES = [
  { couleur: '#A35FD4', tranche: '#8446B5' },
  { couleur: '#FF4B4B', tranche: '#E02F2F' },
  { couleur: '#1899D6', tranche: '#1379AD' },
  { couleur: '#46A302', tranche: '#377F02' },
] as const

export const EQUIPES = [
  { nom: 'Les Sapins', couleur: '#46A302', tranche: '#377F02', clair: '#D7FFB8' },
  { nom: 'Les Flocons', couleur: '#1899D6', tranche: '#1379AD', clair: '#DDF4FF' },
] as const

export const trouver = (l: Joueur[], id: string | null | undefined) => l.find((j) => j.id === id)

/** Secondes restantes, arrondies au-dessus, calées sur l'heure serveur. */
export function useReste(fin: number | null, max = Infinity) {
  const calc = () => (fin ? Math.min(max, Math.max(0, Math.ceil((fin - heure()) / 1000))) : 0)
  const [r, setR] = useState(calc)
  useEffect(() => {
    setR(calc())
    if (!fin) return
    const t = setInterval(() => setR(calc()), 100)
    return () => clearInterval(t)
    // eslint-disable-next-line
  }, [fin, max])
  return r
}

export function useCompteur(cible: number, duree = 1200, delai = 0, depart = 0) {
  const [n, setN] = useState(depart)
  const de = useRef(depart)
  useEffect(() => {
    let raf = 0
    const t0 = performance.now() + delai
    const a = de.current
    const pas = (t: number) => {
      const x = Math.min(1, Math.max(0, (t - t0) / duree))
      const v = Math.round(a + (cible - a) * (1 - (1 - x) ** 4))
      de.current = v
      setN(v)
      if (x < 1) raf = requestAnimationFrame(pas)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [cible, duree, delai])
  return n
}

/** Empêche la mise en veille, et redemande le verrou à chaque retour sur la page. */
export function useEveil() {
  useEffect(() => {
    let verrou: { release(): Promise<void>; released: boolean } | null = null
    const demander = async () => {
      if (document.visibilityState !== 'visible' || (verrou && !verrou.released)) return
      try {
        verrou = await navigator.wakeLock.request('screen')
      } catch {
        /* non pris en charge ou refusé */
      }
    }
    void demander()
    document.addEventListener('visibilitychange', demander)
    document.addEventListener('pointerdown', demander)
    return () => {
      document.removeEventListener('visibilitychange', demander)
      document.removeEventListener('pointerdown', demander)
      void verrou?.release()
    }
  }, [])
}

export const adressePlay = () => `${location.origin}${location.pathname}#/play`
