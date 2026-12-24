import { useEffect, useRef, useState } from 'react'
import { heure } from './etat'
import type { Joueur, Jeu, VueCroustille } from './types'

/** etapes : les règles en trois images, quelques mots chacune. regles : le détail, dans la bulle (i). */
export const JEUX: Record<Jeu, { nom: string; court: string; couleur: string; tranche: string; etapes: [string, string, string]; regles: string }> = {
  quiz: {
    nom: 'Le grand quiz',
    court: 'Quiz',
    couleur: '#46A302',
    tranche: '#377F02',
    etapes: ['Lis la question sur la télé', 'Réponds sur ton téléphone', 'Juste et vite : plus de points'],
    regles:
      'De 500 à 1000 points par bonne réponse, selon ta rapidité. Tu enchaînes les bonnes réponses : bonus à chaque fois. Avec le curseur, la vitesse ne compte pas : le plus proche gagne le plus.',
  },
  croustille: {
    nom: 'Ça croustille',
    court: 'Croustille',
    couleur: '#D96C00',
    tranche: '#A85300',
    etapes: ['Vote en secret', 'Tu préfères : la roue choisit un minoritaire', 'Qui est le plus : la télé nomme l\'élu'],
    regles:
      'Tu préfères : la roue tire au sort une personne de la minorité, qui passe à la barre pour expliquer son choix. Égalité : tout le monde est sur la roue. Unanimité : personne n\'y passe. Qui est le plus : pas de défense, la télé montre qui a été désigné et par qui.',
  },
  secrets: {
    nom: 'Le quiz des secrets',
    court: 'Secrets',
    couleur: '#A35FD4',
    tranche: '#8446B5',
    etapes: ['Un secret s\'affiche', 'Vote : à qui est-il ?', 'La télé révèle qui c\'était'],
    regles:
      'Tu votes parmi tous les joueurs. Bien trouvé : de 500 à 1000 points selon ta rapidité, avec un bonus quand tu enchaînes. L\'auteur vote aussi pour ne pas se trahir, mais ne marque rien. Ensuite, il passe à la barre pour s\'expliquer. Chacun a droit à une objection, puis le jury vote : coupable, avec un gage, ou gracié. Le procès ne change pas les points.',
  },
  killer: {
    nom: 'Le Killer',
    court: 'Killer',
    couleur: '#E02F2F',
    tranche: '#B51F1F',
    etapes: ['Ton téléphone te donne une cible et une mission', 'Accomplis ta mission sur elle, l\'air de rien', 'Elle est éliminée. Le dernier en jeu gagne'],
    regles:
      'Garde le doigt sur ta carte pour voir ta cible et ta mission. Accomplis ta mission sur elle sans qu\'elle se doute de rien : le plus souvent, c\'est à toi de lui faire faire quelque chose. Puis appuie sur Mission réussie. Si elle confirme, elle est éliminée et tu récupères sa cible et sa mission. Le dernier en jeu gagne.',
  },
  mimes: {
    nom: 'Les mimes',
    court: 'Mimes',
    couleur: '#1899D6',
    tranche: '#1379AD',
    etapes: ['La roue désigne le mimeur', 'Il lit son mot et le mime sans parler', 'Son équipe devine en 45 secondes'],
    regles: 'Deux équipes, chacune son tour. La roue tire quelqu\'un au sort, et tout le monde passe avant qu\'une personne repasse. Seul le mimeur voit le mot, sur son téléphone ; la télé dit juste si c\'est une action, un objet, un animal, un personnage, une scène ou un film. Il le mime sans parler et son équipe crie des réponses. Trouvé dans les 45 secondes : un point. C\'est l\'hôte qui tranche.',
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

/** Plus grande taille de texte qui tient dans la largeur : aucun prénom coupé, même à 14 lettres. */
export const ajuster = (texte: string | undefined, largeur: number, max: number) =>
  Math.min(max, Math.floor(largeur / (Math.max(3, texte?.length ?? 0) * 0.64)))

/** Idem quand le texte peut passer à la ligne entre deux mots : seul le plus long compte. */
export const ajusterMots = (texte: string | undefined, largeur: number, max: number) =>
  Math.max(12, ajuster((texte ?? '').split(/[\s-]/).sort((a, b) => b.length - a.length)[0], largeur, max))

/** Une seule taille pour tout un groupe de prénoms : une rangée aux lettres inégales fait brouillon. */
export const tailleCommune = (noms: (string | undefined)[], largeur: number, max: number) => Math.min(max, ...noms.map((n) => ajusterMots(n, largeur, max)))

/** Espaces insécables à la française : jamais un « ? » ou un guillemet seul à la ligne. */
export const fr = (t: string | null | undefined) => (t ?? '').replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1')

/** Une mission porte la place du prénom, {p} : « Fais trinquer {p} avec toi ». */
export const mission = (t: string | null | undefined, cible: string | null | undefined) => fr((t ?? '').replace('{p}', cible ?? 'ta cible'))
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

/** La roue tourne sur la télé avant de révéler l'auteur d'un secret. Les téléphones se taisent jusque-là. */
export const SUSPENSE = 5600

/** « Qui est le plus » : le temps que les barres montent sur la télé avant de nommer l'élu. */
export const SUSPENSE_ELU = 2800

/** « Tu préfères » : le temps que toutes les boules de neige tombent sur la télé. */
export const SUSPENSE_VOTES = 3400

/** Le tambour avant le verdict du tribunal. */
export const SUSPENSE_VERDICT = 2600

/** Le tambour avant le trophée de la soirée. */
export const SUSPENSE_SACRE = 3000

/** Le temps de parole à la barre, au choix de l'hôte. */
export const TEMPS_BARRE = [[30, '30 s'], [60, '1 min'], [120, '2 min']] as const
export const minutes = (s: number) => (s < 60 ? `${s}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)

/** Les plus désignés, tous ex aequo compris. */
export const elus = (r: VueCroustille['resultat']) => {
  const voix = Math.max(0, ...(r?.camps ?? []).map((c) => c.n))
  return { voix, ids: voix ? r!.camps.filter((c) => c.n === voix).map((c) => c.cle) : [] }
}

/** Vrai quand ce délai est passé depuis le début de la phase, à l'heure du serveur. */
export function useApres(debut: number | null, ms: number) {
  const reste = () => (debut ?? 0) + ms - heure()
  const [pret, setPret] = useState(() => reste() <= 0)
  useEffect(() => {
    const r = reste()
    setPret(r <= 0)
    if (r <= 0) return
    const t = setTimeout(() => setPret(true), r)
    return () => clearTimeout(t)
    // eslint-disable-next-line
  }, [debut, ms])
  return pret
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

/* Prénom et code gardés sur le téléphone : si la session se perd, l'appli s'en sert toute seule, sans rien demander. */
const CLE_CODE = 'jeux-noel-code'
export const noterCode = (c: string | null) => { try { if (c) localStorage.setItem(CLE_CODE, c); else localStorage.removeItem(CLE_CODE) } catch { /* stockage refusé */ } }
const CLE_PRENOM = 'jeux-noel-prenom'
export const noterPrenom = (p: string) => { try { localStorage.setItem(CLE_PRENOM, p) } catch { /* stockage refusé */ } }
export const monPrenom = () => { try { return localStorage.getItem(CLE_PRENOM) ?? '' } catch { return '' } }
export const monCode = () => { try { return localStorage.getItem(CLE_CODE) } catch { return null } }

/** Longueurs de partie proposées, jamais plus que les questions allumées. */
export const longueurs = (quiz: { actif: boolean }[] | undefined) => {
  const n = Math.min(20, quiz?.filter((q) => q.actif).length ?? 20)
  return [...[5, 10, 15, 20].filter((x) => x < n), n].filter((x) => x >= 3)
}
