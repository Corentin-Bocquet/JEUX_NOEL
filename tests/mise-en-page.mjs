// Contrôle de mise en page : chaque écran, avec un faux serveur, à 3, 10, 16, 18 et 24 joueurs.
// Repère les chevauchements, les textes coupés ou hors écran, et les éléments collés. Ne touche pas à la vraie base.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173/'
// node tests/mise-en-page.mjs [écrans] [vues] : par exemple « ^tv-quiz » « tv10 ».
const filtre = process.argv[2] ? new RegExp(process.argv[2]) : /./
const vues = process.argv[3] ? new RegExp(process.argv[3]) : /./
const D = new URL('./captures/', import.meta.url).pathname
mkdirSync(D, { recursive: true })

const COURTS = ['Zoé', 'Noa', 'Lina', 'Tom', 'Emma', 'Hugo', 'Jade', 'Max', 'Rose', 'Léo', 'Chloé', 'Papi', 'Mamie', 'Bernard', 'Sylvie', 'Jean-Pierre']
const LONGS = ['Marie-Mathilde', 'Papi et Mamie', 'Jean-Alexandre', 'Oncle Bernard', 'Emma', 'Anne-Charlotte', 'Tata Françoise', 'Max', 'Maximilien', 'Léo', 'Wilhelmina', 'Jo', 'Christopher', 'Marguerite', 'Tom', 'Augustin', 'Gwendoline', 'Victoria', 'Barthélemy', 'Lou', 'Constance', 'Emmanuelle', 'Ted', 'Rose-Marie']
const id = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`
const av = (i) => ({ f: i % 10, p: i % 6, c: i % 9, k: (i * 3) % 8, y: i % 8, a: (i * 2 + 1) % 15, h: i % 6 })
const salle = (n, longs) => Array.from({ length: n }, (_, i) => ({ id: id(i), prenom: (longs ? LONGS : COURTS)[i], avatar: av(i), absent: false }))

const base = (J) => ({ ok: true, v: 1, jeu: 'lobby', phase: 'accueil', debut: Date.now(), fin: null, durees: { vote: 30, defense: 30, reponse: 30, mime: 45, barre: 60 }, ordre: ['quiz', 'croustille', 'secrets', 'killer', 'mimes'], joueurs: J, croustille: null, secrets: null, quiz: null, killer: null, mimes: null, est_admin: true, moi: null, admin: null })
const scores = (J) => J.map((j, i) => ({ id: j.id, total: 14500 - i * 517, gain: i % 3 ? 900 - i * 13 : 0, serie: i % 4 === 1 ? 3 : 0 })).sort((a, b) => b.total - a.total)
const pref = { id: 'Q', type: 'prefere', texte: 'Tu préfères', a: 'Avoir une bande-son de sitcom (rires enregistrés) qui se déclenche à chacune de tes chutes', b: 'Avoir un commentaire sportif en direct dans ta tête' }
const cap = { id: 'Q', type: 'capable', texte: 'Qui est le plus susceptible de dire « il ne fallait pas » en pensant qu\'il ne fallait vraiment pas ?', a: null, b: null }
const camps = (J, k) => { const g = Math.ceil(J.length * k); return [{ cle: 'A', n: g, pct: Math.round((100 * g) / J.length), votants: J.slice(0, g).map((j) => j.id) }, { cle: 'B', n: J.length - g, pct: 100 - Math.round((100 * g) / J.length), votants: J.slice(g).map((j) => j.id) }] }
const parJoueur = (J) => { const v = J.slice(0, Math.min(6, J.length)); const c = v.map((j, i) => ({ cle: j.id, votants: J.filter((_, k) => k % v.length === i || (i === 0 && k > 8)).map((x) => x.id) })); return c.map((x) => ({ ...x, n: x.votants.length, pct: Math.round((100 * x.votants.length) / J.length) })) }
const cr = (J, o) => ({ manche: 1, question: pref, numero: 3, total: 50, votants: J.slice(0, 4).map((j) => j.id), resultat: null, defenses: [], mots: [], ...o })
const def = (J, k) => J.map((j, i) => ({ joueur: j.id, statut: i < k ? 'fait' : i === k ? 'en_cours' : 'attente' }))
const gq = (J, o) => ({ manche: 1, type: 'choix', texte: "Quelle chanson de Noël a donné lieu à la première diffusion musicale depuis l'espace (Gemini 6A, 1965) ?", double: false, image: 'renne', explication: null, numero: 4, restantes: 6, nombre: 10, options: ['Une trêve locale avec échanges et récits de foot', 'Un cessez-le-feu mondial signé par tous les rois', 'Une bataille de boules de neige de l\'ONU', 'Un échange officiel de prisonniers'], mini: null, maxi: null, unite: null, repondu: J.slice(0, 5).map((j) => j.id), bonne: null, repartition: null, valeurs: null, classement: null, ...o })
const cur = { type: 'curseur', texte: 'Combien de jours séparent Noël de la Saint-Valentin ?', options: null, mini: 20, maxi: 100, unite: 'jours' }
const sec = (J, o) => ({ manche: 1, texte: "J'ai déjà fait semblant d'être malade pour éviter un repas de famille, et je me suis fait griller sur une photo", numero: 2, restants: 4, options: J.map((j) => j.id), repondu: J.slice(0, 3).map((j) => j.id), auteur: null, repartition: null, classement: null, ...o })
const eq = (J) => J.map((j, i) => ({ id: j.id, equipe: 1 + (i % 2) }))
const mi = (J, o) => ({ tour: 1, mimeur: J[0].id, equipe: 1, trouve: null, mot: null, genre: 'personnage', equipes: eq(J), scores: [3, 2], ...o })
const ki = (J, morts = [1, 4, 5], o = {}) => ({ statut: 'en_cours', gagnant: null, joueurs: J.map((j, i) => ({ id: j.id, vivant: !morts.includes(i) })), annonces: [], recap: null, ...o })
const MISSION = "Faire sentir un vin ouvert à ta cible : « Il est bouchonné, non ? » Elle répond, et tu enchaînes : « Le vin, je ne sais pas, mais toi, t'es bien faisandé »"
const APPRIS = "En décembre 1965, deux astronautes annoncent un objet étrange, piloté par un homme en rouge. Puis ils sortent un harmonica et des grelots cachés à bord."
const LONG_MIME = "Se brûler avec la raclette et faire comme si de rien n'était"
const f = (o, s) => ({ ...o, _fin: s })

/** nom -> état ; chaque écran est décrit une seule fois pour la télé, le téléphone et la télécommande. */
const ECRANS = (J) => ({
  lobby: {},
  'lobby-vide': { joueurs: [] },
  'lobby-sacre': { phase: 'sacre', soiree: scores(J), _pause: 5200 },
  'lobby-egalite': { phase: 'sacre', soiree: scores(J).map((l) => ({ ...l, total: 900 })), _pause: 5200 },
  'lobby-photo': { _clic: 'Photo de famille', _pause: 5200 },
  'lobby-creation': { joueurs: J.map((j, i) => (i % 3 ? j : { ...j, avatar: { ...j.avatar, e: 1 } })), _moi: { avatar: { ...J[0].avatar, e: 1 } } },
  'lobby-chasse': { killer: ki(J) },
  'quiz-regles': { jeu: 'quiz', quiz: gq(J, { manche: null, texte: null, type: null, numero: 0, restantes: 10 }), _pause: 3400 },
  'quiz-depart': f({ jeu: 'quiz', phase: 'depart', quiz: gq(J, { manche: null, texte: null }) }, 3),
  'quiz-question': f({ jeu: 'quiz', phase: 'question', quiz: gq(J, { options: null }) }, 4),
  'quiz-double': f({ jeu: 'quiz', phase: 'question', quiz: gq(J, { options: null, double: true }) }, 4),
  'quiz-reponse': f({ jeu: 'quiz', phase: 'reponse', quiz: gq(J) }, 22),
  'quiz-bougie': f({ jeu: 'quiz', phase: 'reponse', quiz: gq(J) }, 5),
  'quiz-vraifaux': f({ jeu: 'quiz', phase: 'reponse', quiz: gq(J, { type: 'vraifaux', options: ['Vrai', 'Faux'], texte: "Le mot « papillote » vient du fait qu'on enroulait à l'origine le chocolat dans du papier de soie pour protéger les papilles." }) }, 22),
  'quiz-curseur': f({ jeu: 'quiz', phase: 'reponse', quiz: gq(J, cur) }, 22),
  'quiz-resultat': { jeu: 'quiz', phase: 'resultat', quiz: gq(J, { explication: APPRIS, bonne: 1, repondu: J.map((j) => j.id), repartition: { 0: 1, 1: J.length - 1 }, classement: scores(J) }), _moi: { quiz: { choix: 1, juste: true, points: 1240 } } },
  'quiz-personne': { jeu: 'quiz', phase: 'resultat', quiz: gq(J, { explication: APPRIS, bonne: 1, repondu: J.map((j) => j.id), repartition: { 0: J.length }, classement: scores(J) }), _pause: 3500 },
  'quiz-rate': { jeu: 'quiz', phase: 'resultat', quiz: gq(J, { explication: APPRIS, type: 'vraifaux', options: ['Vrai', 'Faux'], bonne: 1, repondu: J.map((j) => j.id), repartition: { 0: 2, 1: J.length - 2 }, classement: scores(J) }), _moi: { quiz: { choix: 0, juste: false, points: 0 } } },
  'quiz-curseur-resultat': { jeu: 'quiz', phase: 'resultat', quiz: gq(J, { ...cur, explication: APPRIS.slice(0, 110), bonne: 51, repondu: J.map((j) => j.id), valeurs: J.map((j, i) => ({ id: j.id, v: [51, 48, 60, 60, 55, 45, 90, 50, 30, 60][i % 10] })), classement: scores(J) }), _moi: { quiz: { choix: 48, juste: true, points: 850 } }, _pause: 3400 },
  'quiz-curseur-bord': { jeu: 'quiz', phase: 'resultat', quiz: gq(J, { ...cur, explication: APPRIS.slice(0, 110), bonne: 98, repondu: J.map((j) => j.id), valeurs: J.map((j) => ({ id: j.id, v: 97 })), classement: scores(J) }), _moi: { quiz: { choix: 40, juste: false, points: 0 } } },
  'quiz-classement': { jeu: 'quiz', phase: 'classement', quiz: gq(J, { classement: scores(J) }) },
  'quiz-double-rang': { jeu: 'quiz', phase: 'classement', quiz: gq(J, { classement: scores(J).map((l, i) => ({ ...l, gain: i % 3 === 0 ? 1100 : 0, serie: i % 3 === 0 ? 4 : 0 })) }), _pause: 2280 },
  'quiz-podium': { jeu: 'quiz', phase: 'podium', quiz: gq(J, { manche: null, classement: scores(J), restantes: 0 }), _pause: 5200 },
  'croustille-regles': { jeu: 'croustille', croustille: cr(J, { question: null, manche: null }), _pause: 3400 },
  'croustille-prefere': f({ jeu: 'croustille', phase: 'vote', croustille: cr(J) }, 22),
  'croustille-capable': f({ jeu: 'croustille', phase: 'vote', croustille: cr(J, { question: cap }) }, 22),
  'croustille-colonnes': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { resultat: { camps: camps(J, 0.65), total: J.length, unanime: false }, defenses: def(J, -1).slice(0, 3) }), _pause: 4200 },
  'croustille-barres': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { question: cap, resultat: { camps: parJoueur(J), total: J.length, unanime: false } }), _pause: 9000 },
  'croustille-elu': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { question: cap, resultat: { camps: parJoueur(J), total: J.length, unanime: false } }), _pause: 4300 },
  'croustille-egalite': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { question: cap, resultat: { camps: [1, 2, 0].map((i) => ({ cle: J[i].id, n: 1, pct: 33, votants: [J[(i + 1) % 3].id] })), total: 3, unanime: false } }), _pause: 4300 },
  'croustille-plebiscite': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { question: cap, resultat: { camps: [{ cle: J[1].id, n: J.length, pct: 100, votants: J.map((j) => j.id) }], total: J.length, unanime: true } }), _pause: 4300 },
  'croustille-corde': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { resultat: { camps: ['A', 'B'].map((cle, i) => ({ cle, n: J.length >> 1, pct: 50, votants: J.filter((_, k) => k % 2 === i).map((j) => j.id) })), total: J.length, unanime: false } }), _pause: 5400 },
  'croustille-unanime': { jeu: 'croustille', phase: 'revelation', croustille: cr(J, { resultat: { camps: camps(J, 1), total: J.length, unanime: true } }), _pause: 4500 },
  'croustille-roue': f({ jeu: 'croustille', phase: 'liste', croustille: cr(J, { resultat: { camps: camps(J, 0.65), total: J.length, unanime: false }, defenses: def([J[J.length - 1]], -1) }), _pause: 2500 }, 9),
  'croustille-tire': f({ jeu: 'croustille', phase: 'liste', croustille: cr(J, { resultat: { camps: camps(J, 0.65), total: J.length, unanime: false }, defenses: def([J[J.length - 1]], -1) }), _pause: 6900 }, 9),
  'croustille-defense': f({ jeu: 'croustille', phase: 'defense', croustille: cr(J, { resultat: { camps: camps(J, 0.65), total: J.length, unanime: false }, defenses: def([J[J.length - 1]], 0) }) }, 25),
  'croustille-bilan': { jeu: 'croustille', phase: 'bilan', croustille: cr(J, { defenses: def(J.slice(0, 2), 9) }) },
  'secrets-regles': { jeu: 'secrets', secrets: sec(J, { manche: null, texte: null, options: null }), _pause: 3400 },
  'secrets-enveloppe': { ...f({ jeu: 'secrets', phase: 'secret', secrets: sec(J, { manche: 9, options: null }) }, 7), _pause: 1500 },
  'secrets-sueur': f({ jeu: 'secrets', phase: 'barre', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [] } }) }, 9),
  'secrets-bougie': f({ jeu: 'secrets', phase: 'barre', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [] } }) }, 5),
  'secrets-ecoule': f({ jeu: 'secrets', phase: 'barre', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [] } }) }, 0.4),
  'secrets-lecture': { ...f({ jeu: 'secrets', phase: 'secret', secrets: sec(J, { options: null }) }, 6), _pause: 3200 },
  'secrets-reponse': f({ jeu: 'secrets', phase: 'reponse', secrets: sec(J) }, 22),
  'secrets-suspense': { jeu: 'secrets', phase: 'resultat', secrets: sec(J, { auteur: J[1].id, repartition: { [J[1].id]: 4 }, classement: scores(J) }), _pause: 1200 },
  'secrets-arret': { jeu: 'secrets', phase: 'resultat', secrets: sec(J, { auteur: J[1].id, repartition: { [J[1].id]: 4 }, classement: scores(J) }), _pause: 5150 },
  'secrets-personne': { jeu: 'secrets', phase: 'resultat', secrets: sec(J, { auteur: J[1].id, repartition: {}, classement: scores(J).map((l) => ({ ...l, gain: 0 })) }), _pause: 8200 },
  'secrets-resultat': { jeu: 'secrets', phase: 'resultat', secrets: sec(J, { auteur: J[1].id, repartition: { [J[1].id]: 4 }, classement: scores(J) }), _moi: { reponse: { choix: J[1].id, juste: true, points: 940 } }, _pause: 8200 },
  'secrets-barre': f({ jeu: 'secrets', phase: 'barre', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [] } }) }, 95),
  'secrets-barre-moi': f({ jeu: 'secrets', phase: 'barre', secrets: sec(J, { auteur: J[0].id, texte: 'Je triche au Scrabble', proces: { objections: [], votants: [] } }) }, 0.4),
  'secrets-jury': f({ jeu: 'secrets', phase: 'jury', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: J.slice(2, 6).map((j) => j.id) } }) }, 15),
  'secrets-coupable': { jeu: 'secrets', phase: 'verdict', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [], coupable: true, contre: 11, pour: 4, peine: "Faire la bise à tout le monde en souhaitant un joyeux Noël, le meilleur et plein d'amour" } }), _pause: 4300 },
  'secrets-danse': { jeu: 'secrets', phase: 'verdict', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [], coupable: true, contre: 11, pour: 4, peine: 'Danser « YMCA » en faisant les lettres avec les bras', musique: 'ymca' } }), _pause: 4300 },
  'secrets-gracie': { jeu: 'secrets', phase: 'verdict', secrets: sec(J, { auteur: J[1].id, proces: { objections: [], votants: [], coupable: false, contre: 4, pour: 4, peine: null } }), _pause: 4300 },
  'secrets-classement': { jeu: 'secrets', phase: 'classement', secrets: sec(J, { classement: scores(J) }) },
  'secrets-podium': { jeu: 'secrets', phase: 'podium', secrets: sec(J, { manche: null, classement: scores(J) }), _pause: 5200 },
  'mimes-regles': { jeu: 'mimes', mimes: mi(J, { tour: null, mimeur: null, equipe: null, equipes: [] }), _pause: 3400 },
  'mimes-equipes': { jeu: 'mimes', phase: 'equipes', mimes: mi(J, { tour: null, mimeur: null, equipe: null }) },
  'mimes-roue': f({ jeu: 'mimes', phase: 'roue', mimes: mi(J), _pause: 2200 }, 7),
  'mimes-elu': f({ jeu: 'mimes', phase: 'roue', mimes: mi(J), _pause: 6400 }, 7),
  'mimes-pret': { jeu: 'mimes', phase: 'pret', mimes: mi(J), _moi: { mime: LONG_MIME } },
  'mimes-mime': f({ jeu: 'mimes', phase: 'mime', mimes: mi(J), _moi: { mime: LONG_MIME } }, 40),
  'mimes-temps': { jeu: 'mimes', phase: 'resultat', mimes: mi(J), _moi: { mime: LONG_MIME } },
  'mimes-temps-equipe': { jeu: 'mimes', phase: 'resultat', mimes: mi(J, { mimeur: J[1].id, equipe: 2 }) },
  'mimes-rate': { jeu: 'mimes', phase: 'resultat', mimes: mi(J, { mot: LONG_MIME, trouve: false }) },
  'mimes-trouve': { jeu: 'mimes', phase: 'resultat', mimes: mi(J, { mot: LONG_MIME, trouve: true }) },
  'mimes-fin': { jeu: 'mimes', phase: 'fin', mimes: mi(J, { mimeur: null, equipe: null }) },
  'mimes-egalite': { jeu: 'mimes', phase: 'fin', mimes: mi(J, { mimeur: null, equipe: null, scores: [3, 3] }) },
  'killer-regles': { jeu: 'killer', _moi: { killer: null }, _pause: 3400 },
  'killer-partie': { jeu: 'killer', killer: ki(J) },
  'killer-elimine': { jeu: 'killer', killer: ki(J, [0]), _moi: { killer: { vivant: false, cible: null, mission: null, envoyee: null, recue: null } }, _pause: 2600 },
  'killer-demande': { jeu: 'killer', killer: ki(J, []), _moi: { killer: { vivant: true, cible: J[1].id, mission: MISSION, envoyee: null, recue: { id: 1, chasseur: J[2].id, mission: MISSION } } } },
  'killer-annonce': { jeu: 'killer', killer: ki(J, [2]), _annonce: { type: 'elimine', joueur: J[2].id, restants: J.length - 1 }, _pause: 3600 },
  'killer-victoire': { jeu: 'killer', killer: ki(J, [2]), _annonce: { type: 'victoire', joueur: J[2].id, restants: 1 }, _pause: 8500 },
  'killer-recap': { jeu: 'killer', killer: ki(J, [1], { statut: 'fini', gagnant: J[0].id, recap: J.slice(1).map((j, i) => ({ joueur: j.id, chasseur: i === 2 ? null : J[0].id, mission: i === 2 ? null : MISSION, type: 'elimine' })) }), _pause: 3500 },
})

/** Dans la page : relève tout ce qui se touche, se coupe ou se colle. */
const mesurer = ({ tv, fixe, barre }) => {
  const visible = (el) => { for (let x = el; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) return false } return true }
  const dialogues = [...document.querySelectorAll('[role=dialog]')].filter(visible)
  const S = tv && !barre && !dialogues.length ? innerWidth / 1920 : 1
  // Un calque plein écran masque tout ce qui est dessous : on ne regarde que le dessus.
  const racine = barre ? document.querySelector('[data-barre]') : dialogues.at(-1) ?? [...document.querySelectorAll('.z-40:not(canvas), .z-30')].filter(visible).at(-1) ?? document.body
  const atomes = []
  const ajouter = (el, r, nom, type) => { if (r.width > 1 && r.height > 1) atomes.push({ el, nom, type, g: r.left / S, d: r.right / S, h: r.top / S, b: r.bottom / S }) }
  const ignore = (el) => el.closest('[data-pose], .flocon, canvas, nav, option, header .flocon')
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT)
  const blocs = new Map()
  while (w.nextNode()) {
    const n = w.currentNode, p = n.parentElement
    if (!n.data.trim() || !p || (!barre && !dialogues.length && p.closest('[data-barre]')) || ignore(p) || p.closest('[data-dessin], svg, style, script, textarea') || !visible(p)) continue
    // Les morceaux d'une même phrase forment un seul bloc.
    let bloc = p
    while (getComputedStyle(bloc).display === 'inline' && bloc.parentElement) bloc = bloc.parentElement
    const fl = getComputedStyle(bloc).display.includes('flex') || getComputedStyle(bloc).display.includes('grid')
    const r = document.createRange(); r.selectNodeContents(n)
    let tete = n; while (tete.previousSibling?.nodeType === 3) tete = tete.previousSibling
    const cle = fl ? tete : bloc, q = r.getBoundingClientRect(), v = blocs.get(cle)
    const t = parseFloat(getComputedStyle(p).fontSize) * (tv ? S : 1)
    const mou = Math.max(0, (q.height % t > 1 && q.height < 1.8 * t ? q.height - t * 0.78 : t * 0.14) / 2)
    const R = { left: q.left, right: q.right, top: q.top + mou, bottom: q.bottom - mou }
    blocs.set(cle, v ? { el: p, t: v.t + n.data, r: { left: Math.min(v.r.left, R.left), right: Math.max(v.r.right, R.right), top: Math.min(v.r.top, R.top), bottom: Math.max(v.r.bottom, R.bottom) } } : { el: p, t: n.data, r: R })
  }
  for (const { el, t, r } of blocs.values()) ajouter(el, { ...r, width: r.right - r.left, height: r.bottom - r.top }, `« ${t.trim().slice(0, 28)} »`, 'texte')
  for (const s of racine.querySelectorAll('svg, [data-dessin], input, textarea')) {
    if (ignore(s) || (!barre && !dialogues.length && s.closest('[data-barre]')) || !visible(s) || s.parentElement.closest('svg, [data-dessin]') || (s.matches('svg') && getComputedStyle(s).pointerEvents === 'none')) continue
    const r = s.getBoundingClientRect()
    if (r.width > 1500 * S && !s.matches('input')) continue
    ajouter(s, r, s.matches('svg') ? `image ${Math.round(r.width / S)}px` : s.tagName.toLowerCase(), 'image')
  }
  const pb = []
  const L = tv && !barre ? 1920 : innerWidth, H = barre || dialogues.length ? innerHeight : tv ? 1080 : innerHeight
  const colle = tv && !barre && !dialogues.length ? 9 : 5
  const intentionnel = (a, b) => a.contains(b) || b.contains(a)
  for (let i = 0; i < atomes.length; i++) {
    const a = atomes[i]
    if (a.g < (tv ? 10 : 8) - (a.type === 'image' ? 8 : 0) || a.d > L - (tv ? 10 : 8) + (a.type === 'image' ? 8 : 0)) pb.push(`au bord ou hors écran (largeur) : ${a.nom}`)
    if (tv && (a.h < 8 || a.b > H - 8)) pb.push(`au bord ou hors écran (hauteur) : ${a.nom} ${Math.round(a.h)}..${Math.round(a.b)}`)
    for (let p = a.el; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p)
      if (a.type === 'texte' && p === a.el && c.textOverflow === 'ellipsis' && p.scrollWidth > p.clientWidth + 1) pb.push(`texte coupé : ${a.nom}`)
      const r = p.getBoundingClientRect()
      const q = { g: r.left / S, d: r.right / S, h: r.top / S, b: r.bottom / S }
      if (/hidden|clip/.test(c.overflowX) && (a.g < q.g - 2 || a.d > q.d + 2) && !pb.includes(`texte coupé : ${a.nom}`)) { pb.push(`coupé en largeur : ${a.nom}`); break }
      if (/hidden|clip/.test(c.overflowY) && (a.h < q.h - 2 || a.b > q.b + 2)) { pb.push(`coupé en hauteur : ${a.nom}`); break }
      if (/auto|scroll/.test(c.overflowY)) break
      // Texte qui touche le bord de sa propre boîte colorée.
      if (a.type === 'texte' && p.childElementCount < 6 && (c.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c.borderTopWidth) > 0) && r.width < 0.98 * innerWidth) {
        const m = Math.min(a.g - q.g, q.d - a.d), n = Math.min(a.h - q.h, q.b - a.b)
        if (m < (tv ? 10 : 5) || n < (tv ? 4 : 2)) pb.push(`collé au bord de sa boîte : ${a.nom} (${Math.round(m)}, ${Math.round(n)})`)
        break
      }
    }
    for (let j = i + 1; j < atomes.length; j++) {
      const b = atomes[j]
      if (intentionnel(a.el, b.el) && a.type !== 'texte') continue
      const x = Math.min(a.d, b.d) - Math.max(a.g, b.g), y = Math.min(a.b, b.b) - Math.max(a.h, b.h)
      if (x > 3 && y > 3) pb.push(`chevauchement : ${a.nom} et ${b.nom} (${Math.round(x)} x ${Math.round(y)})`)
      else if ((x > 3 && y > -colle && y <= 3) || (y > 3 && x > -colle && x <= 3)) pb.push(`collés : ${a.nom} et ${b.nom} (${Math.round(-Math.min(x, y))} px)`)
    }
  }
  // Au téléphone, rien ne doit être rogné en haut, et un écran de jeu tient sans défiler (sauf les listes de joueurs).
  if (!tv && !dialogues.length) {
    for (const a of atomes) if (a.h < 0 && scrollY === 0) pb.push(`rogné en haut : ${a.nom}`)
    const bas = document.querySelector('nav')?.getBoundingClientRect().top
    if (fixe && bas) for (const a of atomes) if (a.b > bas - 6) pb.push(`touche la barre du bas ou se cache dessous : ${a.nom}`)
  }
  if (barre && racine.scrollWidth > racine.clientWidth) pb.push('la barre déborde')
  if (!tv && document.documentElement.scrollWidth > innerWidth) pb.push('la page déborde en largeur')
  return [...new Set(pb)]
}

const nav = await chromium.launch()
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jeton = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id(99), role: 'authenticated', exp: 4102444800 })}.faux`
const session = { access_token: jeton, refresh_token: 'faux', token_type: 'bearer', expires_in: 360000, expires_at: 4102444800, user: { id: id(99), aud: 'authenticated', role: 'authenticated', is_anonymous: true, app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } }
const erreurs = []
async function ouvrir(route, vp) {
  const ctx = await nav.newContext({ viewport: vp, isMobile: route !== 'tv', hasTouch: route !== 'tv', locale: 'fr-FR' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => erreurs.push(`${route} : ${e.message}`))
  await p.routeWebSocket(/realtime/, () => {})
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
  await p.route(/\/(auth|rest)\/v1\//, (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    const u = r.request().url()
    const corps = u.includes('/auth/') ? session : u.includes('jn_etat') ? { ...p.etat, maintenant: Date.now() } : { ok: true }
    return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(corps) })
  })
  p.montrer = async (e) => { p.etat = e; await p.evaluate(() => window.dispatchEvent(new Event('focus'))) }
  return p
}
let total = 0
const dire = (ou, pb) => { if (pb.length) { total += pb.length; console.log(`\n${ou}`); pb.slice(0, 9).forEach((x) => console.log(`   ${x}`)); if (pb.length > 9) console.log(`   ... et ${pb.length - 9} autres`) } }
const composer = (J, x, k, vue) => {
  const { _fin, _moi, _pause, _annonce, _clic, ...o } = x
  const e = { ...base(J), ...o, etape: `${o.jeu ?? 'lobby'}:${o.phase ?? 'accueil'}:${k}`, fin: _fin ? Date.now() + _fin * 1000 : null }
  if (_annonce && vue === 'tv') e.killer = { ...e.killer, annonces: [{ id: k + 1, age: 1, ..._annonce }] }
  if (vue === 'play') e.moi = { id: J[0].id, prenom: J[0].prenom, avatar: J[0].avatar, vote: null, reponse: null, quiz: null, mime: null, secrets: [], killer: e.killer ? { vivant: true, cible: J[1].id, mission: MISSION, envoyee: null, recue: null } : null, ..._moi }
  if (vue === 'admin') e.admin = {
    joueurs: J.map((j, i) => ({ ...j, rejoint: i !== 3, absent: i === 2, vu: 5 })), demandes: [],
    questions: [{ ...pref, actif: true, jouee: true }, { ...cap, id: 'Q2', actif: false, jouee: false }],
    secrets: [{ id: id(50), texte: "J'ai déjà revendu un cadeau", auteur: J[0].id, exemple: false, envoye: false, actif: true, joue: false }, { id: id(51), texte: null, auteur: J[1].id, exemple: false, envoye: true, actif: true, joue: true }],
    quiz: Array.from({ length: 12 }, (_, i) => ({ id: `K${i}`, type: ['choix', 'vraifaux', 'curseur'][i % 3], texte: 'Combien de jours séparent Noël de la Saint-Valentin ?', options: i % 3 ? null : ['Un', 'Deux', 'Trois', 'Quatre'], bonne: 1, mini: 0, maxi: 100, unite: 'jours', double: i === 2, actif: i !== 4, jouee: i < 2 })) }
  return [e, _pause, _clic]
}

const travaux = []
// La barre de l'hôte sous l'image, sur un petit portable et un grand, puis ses fenêtres et l'écran de démarrage.
for (const [width, height] of [[1280, 720], [1440, 900]]) if (vues.test(`barre${width}`)) travaux.push(async () => {
  const J = salle(12, true)
  const p = await ouvrir('tv', { width, height })
  p.etat = { ...base(J), est_admin: false }
  await p.goto(`${BASE}#/tv`)
  await p.getByLabel("Code de l'hôte").waitFor()
  await p.waitForTimeout(500)
  dire(`DÉMARRAGE ${width}`, await p.evaluate(mesurer, { tv: true, barre: false }))
  await p.screenshot({ path: `${D}mp-barre-${width}-demarrage.png` })
  p.etat = base(J)
  await p.reload()
  await p.getByRole('button', { name: /Démarrer|Afficher sans/ }).first().click()
  let k = 0
  for (const [nom, x] of Object.entries(ECRANS(J))) {
    if (!filtre.test(`barre-${nom}`)) continue
    k += 10
    const [e] = composer(J, x, k, 'tv')
    if (nom === 'killer-partie' || nom === 'croustille-defense') e.admin = { demandes: [{ id: 1, chasseur: J[1].id, cible: J[2].id, mission: MISSION, statut: 'contestee' }] }
    await p.montrer(e)
    await p.waitForTimeout(900)
    dire(`BARRE ${width}, ${nom}`, await p.evaluate(mesurer, { tv: true, barre: true }))
    await p.screenshot({ path: `${D}mp-barre-${width}-${nom}.png` })
    for (const [ou, bouton] of nom === 'lobby' ? [['soiree', 'Nouvelle soirée'], ['fiche', `Fiche de ${J[0].prenom}`]] : nom === 'killer-partie' ? [['litige', 'Mission contestée']] : []) {
      await p.getByRole('button', { name: bouton }).click()
      await p.waitForTimeout(700)
      dire(`FENÊTRE ${width}, ${ou}`, await p.evaluate(mesurer, { tv: true }))
      await p.screenshot({ path: `${D}mp-barre-${width}-z-${ou}.png` })
      await p.keyboard.press('Escape')
      await p.waitForTimeout(500)
    }
  }
  await p.context().close()
})

const TAILLES = { petit: [360, 640], iphone: [390, 844] }
for (const [n, longs] of [[10, false], [3, true], [16, false], [18, true], [24, true]]) if (vues.test(`tv${n}`)) travaux.push(async () => {
  const J = salle(n, longs)
  const p = await ouvrir('tv', { width: 1920, height: 1158 })
  p.etat = base(J)
  await p.goto(`${BASE}#/tv`)
  await p.getByRole('button', { name: /Démarrer|Afficher sans/ }).first().click()
  let k = 1000 * n
  for (const [nom, x] of Object.entries(ECRANS(J))) {
    if (!filtre.test(`tv-${nom}`)) continue
    k += 10
    const [e, att, clic] = composer(J, x, k, 'tv')
    await p.montrer(e)
    if (clic) { await p.waitForTimeout(600); await p.getByRole('button', { name: clic }).click() }
    await p.waitForTimeout(att ?? 2000)
    dire(`TÉLÉ ${n} joueurs, ${nom}`, await p.evaluate(mesurer, { tv: true }))
    await p.screenshot({ path: `${D}mp-tv-${n}-${nom}.png` })
  }
  await p.context().close()
})
for (const [t, [width, height]] of Object.entries(TAILLES)) for (const vue of ['play', 'admin']) if (vues.test(`${vue}-${t}`)) travaux.push(async () => {
  const J = salle(t === 'petit' ? 24 : 10, t === 'petit')
  const p = await ouvrir(vue, { width, height })
  await p.addInitScript(() => localStorage.setItem('jeux-noel-code', '4821'))
  p.etat = { ...base(J), est_admin: false }
  await p.goto(`${BASE}#/${vue}`)
  const voir = async (nom) => { dire(`${vue === 'play' ? 'TÉLÉPHONE' : 'TÉLÉCOMMANDE'} ${width}x${height}, ${nom}`, await p.evaluate(mesurer, { tv: false, fixe: vue === 'play' && !/capable|secrets-reponse|attente|onglet|killer/.test(nom) })); await p.screenshot({ path: `${D}mp-${vue}-${t}-${nom}.png` }) }
  if (filtre.test(`${vue}-entree`)) { await p.waitForTimeout(900); await voir('entree'); if (vue === 'play') { await p.getByText('Retrouver mon profil').click(); await p.waitForTimeout(500); await voir('retrouver') } }
  let k = 0
  for (const [nom, x] of Object.entries(ECRANS(J))) {
    if (!filtre.test(`${vue}-${nom}`)) continue
    k += 10
    const [e, att] = composer(J, x, k, vue)
    await p.montrer(e)
    await p.waitForTimeout(vue === 'admin' ? 600 : Math.min(att ?? 1100, 4300))
    await voir(nom)
  }
  const onglets = vue === 'play' ? ['Moi'] : ['Joueurs', 'Questions', 'Secrets', 'Réglages']
  if (filtre.test(`${vue}-onglets`)) {
    const [e] = composer(J, {}, 9999, vue)
    await p.montrer(e)
    await p.waitForTimeout(500)
    for (const o of onglets) { await p.getByRole('button', { name: o, exact: true }).click(); await p.waitForTimeout(600); await voir(`onglet-${o}`) }
    if (vue === 'admin') { await p.getByRole('button', { name: 'Questions', exact: true }).click(); await p.getByRole('button', { name: 'Ajouter' }).click(); await p.waitForTimeout(600); await voir('editeur-quiz') }
  }
  await p.context().close()
})
await Promise.all(travaux.map((x) => x().catch((e) => { total++; console.log('ARRÊT', e.message.slice(0, 600)) })))
await nav.close()
if (erreurs.length) { total += erreurs.length; console.log([...new Set(erreurs)].join('\n')) }
console.log(`\n${total} problème(s) de mise en page`)
process.exitCode = total ? 1 : 0
