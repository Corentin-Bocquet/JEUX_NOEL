// Les musiques de la télé : de vrais enregistrements, une liste par ambiance. Une piste qui ne charge pas est sautée, jamais le jeu bloqué.
export type Ambiance = 'accueil' | 'croustille' | 'quiz' | 'mimes' | 'killer'

const LISTES: Record<Ambiance, string[]> = {
  accueil: ['vive-le-vent', 'we-wish-you', 'deck-the-halls', 'up-on-a-housetop'],
  croustille: ['sneaky-snitch', 'quirky-dog'],
  quiz: ['volatile-reaction', 'roi-de-la-montagne'],
  mimes: ['entree-des-gladiateurs', 'circus-tent'],
  killer: ['spy-glass', 'investigations'],
}
const adresse = (n: string) => `${import.meta.env.BASE_URL}son/musiques/${n}.mp3`
/** Pistes déjà en mémoire : le Wi-Fi peut tomber, la musique continue. */
const memoire = new Map<string, string>()

export async function precharger() {
  // La première piste de chaque ambiance d'abord, puis les autres.
  const tout = [0, 1, 2, 3].flatMap((i) => Object.values(LISTES).flatMap((l) => l[i] ?? []))
  for (const n of tout) {
    if (memoire.has(n)) continue
    try {
      const r = await fetch(adresse(n))
      if (r.ok) memoire.set(n, URL.createObjectURL(await r.blob()))
    } catch { /* on la lira en direct */ }
  }
}

// Les morceaux de l'hôte : gardés dans son navigateur, jamais envoyés nulle part. S'il y en a, eux seuls jouent à l'accueil.
let perso: { nom: string; url: string }[] = []
export const nbPerso = () => perso.length
const base = () => new Promise<IDBDatabase>((ok, non) => {
  const r = indexedDB.open('jn-musiques', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('pistes', { autoIncrement: true })
  r.onsuccess = () => ok(r.result)
  r.onerror = () => non(r.error)
})
export async function chargerPerso() {
  try {
    const b = await base()
    const l = await new Promise<File[]>((ok, non) => { const r = b.transaction('pistes').objectStore('pistes').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error) })
    b.close()
    perso.forEach((p) => URL.revokeObjectURL(p.url))
    perso = l.map((f) => ({ nom: f.name, url: URL.createObjectURL(f) }))
  } catch { /* navigation privée : on garde les musiques du jeu */ }
}
async function ecrire(f: (s: IDBObjectStore) => void) {
  const b = await base()
  await new Promise<void>((ok, non) => { const t = b.transaction('pistes', 'readwrite'); f(t.objectStore('pistes')); t.oncomplete = () => ok(); t.onerror = t.onabort = () => non(t.error) })
  b.close()
  await chargerPerso()
  if (enCours?.nom === 'accueil') enCours.suivante()
}
export const ajouterPerso = (l: File[]) => ecrire((s) => l.forEach((f) => s.add(f)))
export const viderPerso = () => ecrire((s) => s.clear())

type Lecture = { nom: Ambiance; bus: GainNode; audio: HTMLAudioElement; suivante: () => void; fin: () => void }
let enCours: Lecture | null = null
/** Où en est chaque liste : revenir à un jeu fait entendre le morceau suivant. */
const rang: Record<string, number> = {}
export const piste = () => (enCours ? { ambiance: enCours.nom, titre: enCours.audio.dataset.titre, joue: !enCours.audio.paused, vitesse: enCours.audio.playbackRate } : null)

/** De 0 à 1 : la musique du quiz presse le pas quand le temps fond. */
export function tendre(x: number) {
  if (enCours?.nom !== 'quiz') return
  const v = 1 + Math.round(Math.max(0, Math.min(1, x)) * 5) * 0.04
  if (enCours.audio.playbackRate !== v) enCours.audio.playbackRate = v
}

function lire(c: AudioContext, sortie: AudioNode, nom: Ambiance): Lecture {
  const bus = c.createGain()
  bus.gain.value = 0
  bus.connect(sortie)
  const audio = new Audio()
  const source = c.createMediaElementSource(audio)
  source.connect(bus)
  let rates = 0, vivante = true
  const suivante = () => {
    if (!vivante) return
    const mienne = nom === 'accueil' && perso.length
    const n = mienne ? perso.length : LISTES[nom].length
    const i = (rang[nom] = ((rang[nom] ?? -1) + 1) % n)
    const titre = mienne ? perso[i].nom : LISTES[nom][i]
    audio.dataset.titre = titre
    audio.src = mienne ? perso[i].url : memoire.get(titre) ?? adresse(titre)
    audio.play().catch(() => {})
  }
  audio.onplaying = () => { rates = 0 }
  audio.onended = suivante
  // Piste illisible : la suivante, puis on espace les essais.
  audio.onerror = () => { rates++; setTimeout(suivante, rates > 4 ? 15000 : 300) }
  const reprise = () => { if (vivante && audio.paused) audio.play().catch(() => {}) }
  for (const g of ['pointerdown', 'keydown']) addEventListener(g, reprise)
  const fin = () => {
    vivante = false
    audio.onended = audio.onerror = null
    for (const g of ['pointerdown', 'keydown']) removeEventListener(g, reprise)
    audio.pause()
    audio.removeAttribute('src')
    source.disconnect()
    bus.disconnect()
  }
  suivante()
  return { nom, bus, audio, suivante, fin }
}

/** Change d'ambiance en fondu. La même ambiance continue sans repartir du début, seul son niveau bouge. */
export function ambiance(c: AudioContext, sortie: AudioNode, nom: Ambiance | null, niveau = 1) {
  const t = c.currentTime
  if (enCours && enCours.nom !== nom) {
    const { bus, fin } = enCours
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(0, t, 0.25)
    setTimeout(fin, 1500)
    enCours = null
  }
  if (!nom) return
  enCours ??= lire(c, sortie, nom)
  enCours.bus.gain.setTargetAtTime(niveau, t, 0.35)
}
