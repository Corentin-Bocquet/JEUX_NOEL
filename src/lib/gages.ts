// Les chansons des gages : l'extrait officiel de 30 secondes, lu en direct chez iTunes. Aucun fichier dans le dépôt.
import { useSyncExternalStore } from 'react'
import { heure } from './etat'
import { lireReglages, quandRegle } from './sons'

export const CHANSONS: Record<string, { titre: string; artiste: string; id: number; url: string }> = {
  macarena: { titre: 'Macarena', artiste: 'Los del Río', id: 258647008, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b2/f0/2a/b2f02a99-3339-5625-9990-773271169fa3/mzaf_1478085364092991906.plus.aac.p.m4a' },
  ymca: { titre: 'YMCA', artiste: 'Village People', id: 1872720856, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/34/55/76/34557627-c6eb-4092-7590-2b1e376da08a/mzaf_10904648165802611031.plus.aac.p.m4a' },
  canards: { titre: 'La danse des canards', artiste: 'J.J. Lionel', id: 395338148, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/3d/c3/a3/3dc3a3d9-dab2-b5db-bb0d-9dc918544a75/mzaf_5938293649422034056.plus.aac.p.m4a' },
}
export const DUREE_GAGE = 30
/** Le temps que tout le monde lise le gage avant la musique. */
export const LECTURE_GAGE = 10

export type EtatGage = { chanson: string | null; etat: 'attente' | 'joue' | 'fini' | 'erreur'; depart: number | null }
/** Nul tant que le gage n'est pas à l'écran : la barre de l'hôte ne doit rien dévoiler avant. */
let gage: EtatGage | null = null
let audio: HTMLAudioElement | null = null
let minuteur = 0
let secours = false
const abonnes = new Set<() => void>()
const poser = (g: EtatGage | null) => { gage = g; abonnes.forEach((f) => f()) }
export const useGage = () => useSyncExternalStore((f) => { abonnes.add(f); return () => abonnes.delete(f) }, () => gage)

const volume = () => { const r = lireReglages(); if (audio) { audio.muted = r.muet; audio.volume = Math.min(1, r.musique * 1.8) } }
quandRegle(volume)

export function ouvrirGage(chanson: string | null) {
  fermerGage()
  const c = chanson ? CHANSONS[chanson] : null
  if (!c) return poser({ chanson: null, etat: 'attente', depart: null })
  secours = false
  const a = (audio = new Audio())
  a.preload = 'auto'
  a.src = c.url
  a.ontimeupdate = () => { if (a.currentTime >= DUREE_GAGE) arreterGage() }
  a.onended = arreterGage
  a.onerror = () => void retrouver(a, c.id)
  volume()
  const auto = lireReglages().gageAuto
  poser({ chanson, etat: 'attente', depart: auto ? heure() + LECTURE_GAGE * 1000 : null })
  if (auto) minuteur = window.setTimeout(lancerGage, LECTURE_GAGE * 1000)
}
/** L'adresse d'un extrait peut changer : on redemande la nouvelle une fois. */
async function retrouver(a: HTMLAudioElement, id: number) {
  if (a !== audio) return
  const jouait = gage?.etat === 'joue'
  if (!secours) {
    secours = true
    try {
      const url = (await (await fetch(`https://itunes.apple.com/lookup?id=${id}&country=FR`)).json()).results?.[0]?.previewUrl
      if (a !== audio) return
      if (url) { a.src = url; if (jouait) lancerGage(); return }
    } catch { /* pas de réseau */ }
  }
  if (a === audio && gage) { clearTimeout(minuteur); poser({ ...gage, etat: 'erreur', depart: null }) }
}
export function lancerGage() {
  clearTimeout(minuteur)
  const a = audio
  if (!a || !gage) return
  if (gage.etat === 'erreur') { secours = false; a.load() }
  a.currentTime = 0
  poser({ ...gage, etat: 'joue', depart: null })
  a.play().catch((x: DOMException) => { if (a === audio && gage && x.name === 'NotAllowedError') poser({ ...gage, etat: 'attente', depart: null }) })
}
export function arreterGage() {
  clearTimeout(minuteur)
  audio?.pause()
  if (gage) poser({ ...gage, etat: 'fini', depart: null })
}
export function fermerGage() {
  clearTimeout(minuteur)
  if (audio) { audio.onerror = audio.onended = audio.ontimeupdate = null; audio.pause(); audio.removeAttribute('src'); audio = null }
  poser(null)
}
