/** e : le personnage est encore en création, l'invité n'a pas validé. */
export type AvatarT = { f: number; p: number; c: number; k: number; y: number; a: number; h: number; e?: 1 }
export type Jeu = 'quiz' | 'croustille' | 'secrets' | 'killer' | 'mimes'
export type Joueur = { id: string; prenom: string; avatar: AvatarT; absent: boolean }
export type Question = { id: string; type: 'prefere' | 'capable'; texte: string; a: string | null; b: string | null }
export type Camp = { cle: string; n: number; pct: number; votants: string[] }
export type VueCroustille = {
  manche: number | null
  question: Question | null
  numero: number
  total: number
  votants: string[]
  resultat: { camps: Camp[]; total: number; unanime: boolean } | null
  defenses: { joueur: string; statut: 'attente' | 'en_cours' | 'fait' }[]
  mots: string[]
}
export type LigneScore = { id: string; total: number; gain: number; serie: number }
export type VueQuiz = {
  manche: number | null
  texte: string | null
  numero: number
  restants: number
  options: string[] | null
  repondu: string[]
  auteur: string | null
  repartition: Record<string, number> | null
  classement: LigneScore[] | null
  /** Seulement à la barre, au jury et au verdict. Le décompte n'arrive qu'au verdict. */
  /** Pour la télé seulement : ce secret a une image. */
  image?: boolean
  proces?: { objections: string[]; votants: string[]; coupable?: boolean; contre?: number; pour?: number; peine?: string | null; musique?: string | null } | null
}
export type FormatQuiz = 'choix' | 'vraifaux' | 'curseur'
export type VueGrandQuiz = {
  manche: number | null
  type: FormatQuiz | null
  texte: string | null
  image: string | null
  explication: string | null
  double: boolean
  numero: number
  restantes: number
  nombre: number
  options: string[] | null
  mini: number | null
  maxi: number | null
  unite: string | null
  repondu: string[]
  bonne: number | null
  repartition: Record<string, number> | null
  valeurs: { id: string; v: number }[] | null
  classement: LigneScore[] | null
}
export type Annonce = { id: number; type: 'elimine' | 'retire' | 'victoire'; joueur: string; restants: number; age: number }
export type VueKiller = {
  statut: 'en_cours' | 'fini'
  gagnant: string | null
  joueurs: { id: string; vivant: boolean }[]
  annonces: Annonce[]
  recap: { joueur: string; chasseur: string | null; mission: string | null; type: string }[] | null
}
export type GenreMime = 'action' | 'objet' | 'animal' | 'personnage' | 'scene' | 'film'
export type VueMimes = {
  tour: number | null
  mimeur: string | null
  equipe: 1 | 2 | null
  trouve: boolean | null
  mot: string | null
  genre: GenreMime | null
  equipes: { id: string; equipe: 1 | 2 }[]
  scores: [number, number]
}
export type Moi = {
  id: string
  prenom: string
  avatar: AvatarT
  vote: string | null
  reponse: { choix: string; juste?: boolean; points?: number } | null
  jugement?: 'coupable' | 'gracie' | null
  quiz: { choix: number; juste?: boolean; points?: number } | null
  secrets: { id: string; texte: string }[]
  mime: string | null
  killer: {
    vivant: boolean
    cible: string | null
    mission: string | null
    envoyee: 'attente' | 'contestee' | null
    recue: { id: number; chasseur: string; mission: string } | null
  } | null
}
export type AdminSecret = { id: string; texte: string | null; auteur: string | null; exemple: boolean; envoye: boolean; actif: boolean; joue: boolean }
export type AdminQuestion = Question & { actif: boolean; jouee: boolean }
export type AdminGrandQuiz = {
  id: string; type: FormatQuiz; texte: string; options: string[] | null; bonne: number
  mini: number | null; maxi: number | null; unite: string | null; double: boolean; actif: boolean; jouee: boolean
}
export type AdminJoueur = { id: string; prenom: string; avatar: AvatarT; rejoint: boolean; absent: boolean; vu: number | null }
export type VueAdmin = {
  joueurs: AdminJoueur[]
  questions: AdminQuestion[]
  secrets: AdminSecret[]
  images?: string[]
  missions?: { id: number; texte: string; actif: boolean }[]
  quiz: AdminGrandQuiz[]
  demandes: { id: number; chasseur: string; cible: string; mission: string; statut: string }[]
}
export type Etat = {
  ok: true
  maintenant: number
  v: number
  jeu: 'lobby' | Jeu
  phase: string
  etape: string
  debut: number | null
  fin: number | null
  durees: { vote: number; defense: number; reponse: number; mime: number; barre: number }
  ordre: Jeu[]
  joueurs: Joueur[]
  quiz: VueGrandQuiz | null
  croustille: VueCroustille | null
  secrets: VueQuiz | null
  killer: VueKiller | null
  mimes: VueMimes | null
  /** Les points de tous les quiz de la soirée, sur la télé et au menu seulement. */
  soiree?: { id: string; total: number }[]
  est_admin: boolean
  moi: Moi | null
  admin: VueAdmin | null
}
export type Retour = { ok: boolean; erreur?: string; [k: string]: unknown }
