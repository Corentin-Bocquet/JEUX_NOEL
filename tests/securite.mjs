// Le petit malin de la soirée : il ouvre la console et tente de tricher.
import { admin, attendre, bilan, CODE, faux, hote, inscrire, lancer, page, rpc, TEL, verifier } from './outils.mjs'
const nav = await lancer()
const tel = await page(nav, 'hôte', 'admin', TEL)
await hote(tel)
await admin(tel, 'reset', { confirmation: 'EFFACER', tout: true })
const noms = ['Ana', 'Bob', 'Cléo', 'Dan', 'Eve']
const J = await Promise.all(noms.map((n) => page(nav, n, 'play', TEL)))
const codes = await Promise.all(J.map((p, i) => inscrire(p, noms[i])))
const [ana, bob, cleo, dan, eve] = J
const etat = (p, vue = 'play') => rpc(p, 'jn_etat', { p_vue: vue })
const id = {}
for (const p of J) id[p.nom] = (await etat(p)).moi.id

console.log('\nAccès direct')
const http = (p, chemin, o = {}) => p.evaluate(async ([c, { url, cle }, o]) => {
  const s = JSON.parse(localStorage.getItem('jeux-noel'))
  const r = await fetch(url + c, { ...o, headers: { apikey: cle, authorization: `Bearer ${o.anon ? cle : s.access_token}`, 'content-type': 'application/json', ...o.h } })
  return { code: r.status, corps: await r.text() }
}, [chemin, p.srv, o])
for (const t of ['votes', 'secrets', 'killer_cartes', 'joueurs', 'partie', 'admins', 'quiz_questions', 'quiz_reponses', 'quiz_scores']) {
  const a = await http(ana, `/rest/v1/${t}?select=*`)
  const b = await http(ana, `/rest/v1/${t}?select=*`, { h: { 'accept-profile': 'jeux' } })
  verifier(`table ${t} inaccessible`, a.code >= 400 && b.code >= 400, `${a.code} ${b.code}`)
}
verifier('compteur public non modifiable', (await http(ana, '/rest/v1/jn_pulse?id=eq.1', { method: 'PATCH', body: '{"v":1}' })).code >= 400)
verifier('sans session, aucune fonction', (await http(ana, '/rest/v1/rpc/jn_etat', { method: 'POST', body: '{"p_vue":"play"}', anon: true })).code >= 400)

console.log('\nTélécommande')
for (const [a, x] of [['suite', {}], ['reset', { confirmation: 'EFFACER', tout: true }], ['secret.voir', {}], ['killer.retirer', { id: id.Bob }], ['gq.rejouer', {}], ['gq.supprimer', { id: 'V01' }], ['gq.podium', {}], ['soiree.nouvelle', { confirmation: 'EFFACER' }], ['mimes.verdict', { trouve: true }], ['mission.sauver', { texte: 'Triche pour voir' }], ['secret.image', {}]]) verifier(`« ${a} » refusé à un invité`, (await admin(ana, a, x)).erreur === 'Accès refusé.')
verifier('les vues hôte et télé ne donnent rien à un invité', (await etat(ana, 'admin')).admin === null && (await etat(ana, 'tv')).admin === null)

verifier('un invité ne voit pas la liste des missions', !JSON.stringify([await etat(ana), await etat(ana, 'tv')]).includes('chaussettes'))
await admin(tel, 'mission.sauver', { texte: 'Mission de test' })
let mi = (await etat(tel, 'admin')).admin.missions
const mt = mi.find((x) => x.texte === 'Mission de test')
await admin(tel, 'mission.sauver', { id: mt.id, texte: 'Mission retouchée' })
await admin(tel, 'mission.actif', { id: mt.id, actif: false })
mi = (await etat(tel, 'admin')).admin.missions
verifier('l\'hôte ajoute, modifie et coupe une mission', mi.some((x) => x.id === mt.id && x.texte === 'Mission retouchée' && !x.actif))
await admin(tel, 'mission.supprimer', { id: mt.id })
verifier('et la supprime', !(await etat(tel, 'admin')).admin.missions.some((x) => x.id === mt.id))
verifier('image de secret : un script est refusé', !(await admin(tel, 'secret.sauver', { texte: 'x essai', image: 'data:text/html;base64,AAAA' })).ok)

console.log('\nÇa croustille')
await admin(tel, 'croustille.question', { id: 'P01' })
let m = (await etat(ana)).croustille.manche
await rpc(bob, 'jn_voter', { p_manche: m, p_choix: 'B' })
let e = await etat(ana)
verifier('on voit que Bob a voté, pas son choix', e.croustille.votants.includes(id.Bob) && e.croustille.resultat === null && !JSON.stringify(e.croustille).includes('"B"'))
verifier('la vue télé ne révèle rien non plus', (await etat(ana, 'tv')).croustille.resultat === null)
verifier('choix farfelu refusé', !(await rpc(ana, 'jn_voter', { p_manche: m, p_choix: 'C' })).ok)
for (let i = 0; i < 3; i++) await rpc(ana, 'jn_voter', { p_manche: m, p_choix: 'A' })
await rpc(cleo, 'jn_voter', { p_manche: m, p_choix: 'B' })
await admin(tel, 'suite')
e = await etat(ana)
verifier('voter trois fois ne compte qu\'une voix', e.croustille.resultat.total === 3)
verifier('vote après la clôture refusé', !(await rpc(dan, 'jn_voter', { p_manche: m, p_choix: 'A' })).ok)
// Deux appuis simultanés sur « Suite » n'avancent que d'une étape.
const etape = e.etape
await Promise.all([1, 2, 3, 4].map(() => admin(tel, 'suite', { etape })))
verifier('rafale d\'appuis : une seule étape', (await etat(ana)).phase === 'liste')
await admin(tel, 'lobby')

console.log('\nQuiz')
await rpc(dan, 'jn_secret_envoyer', { p_texte: 'Je dors avec un doudou lapin' })
verifier('le secret de Dan est invisible des autres', !JSON.stringify(await etat(ana)).includes('doudou'))
verifier('absent de la télé de l\'hôte, vue par tous', !JSON.stringify(await etat(tel, 'tv')).includes('doudou'))
verifier('et masqué dans la vue hôte', !JSON.stringify(await etat(tel, 'admin')).includes('doudou'))
const sid = (await etat(dan)).moi.secrets[0].id
await rpc(ana, 'jn_secret_retirer', { p_id: sid })
verifier('impossible de supprimer le secret d\'un autre', (await etat(dan)).moi.secrets.length === 1)
await admin(tel, 'lancer', { jeu: 'secrets' })
await admin(tel, 'suite')
e = await etat(ana)
verifier('pendant la lecture : ni auteur ni propositions', e.secrets.auteur === null && e.secrets.options === null)
await admin(tel, 'suite')
e = await etat(ana)
m = e.secrets.manche
verifier('pendant les réponses : auteur absent des données', e.secrets.auteur === null && e.secrets.repartition === null)
verifier('même la vue hôte ne donne pas l\'auteur', (await etat(tel, 'admin')).secrets.auteur === null)
await rpc(ana, 'jn_repondre', { p_manche: m, p_choix: id.Dan })
verifier('sa propre réponse ne dit pas si elle est juste', !('juste' in (await etat(ana)).moi.reponse))
await rpc(bob, 'jn_repondre', { p_manche: m, p_choix: e.secrets.options.find((x) => x !== id.Dan) })
await rpc(bob, 'jn_repondre', { p_manche: m, p_choix: id.Dan })
await rpc(dan, 'jn_repondre', { p_manche: m, p_choix: id.Dan })
await admin(tel, 'suite')
e = await etat(ana)
const gain = (n) => e.secrets.classement.find((l) => l.id === id[n]).gain
verifier('bonne réponse payée, réponse changée ignorée, auteur à zéro', gain('Ana') >= 500 && gain('Bob') === 0 && gain('Dan') === 0, `${gain('Ana')} ${gain('Bob')} ${gain('Dan')}`)
await admin(tel, 'lobby')

console.log('\nGrand quiz')
for (const f of ['etat_base', 'admin_base', 'etat_quiz', 'admin_quiz', 'secrets_jouables', 'gq_question', 'vue_gq']) verifier(`fonction interne ${f} inaccessible`, (await http(ana, `/rest/v1/rpc/${f}`, { method: 'POST', body: '{}' })).code >= 400 && (await http(ana, `/rest/v1/rpc/${f}`, { method: 'POST', body: '{}', h: { 'content-profile': 'jeux' } })).code >= 400)
await admin(tel, 'lancer', { jeu: 'quiz' })
await admin(tel, 'suite')
verifier('pendant le décompte : pas de question en avance', !(await etat(ana)).quiz.texte)
await admin(tel, 'suite')
e = await etat(ana)
verifier('pendant la lecture : ni choix ni bonne réponse', e.phase === 'question' && !e.quiz.options && e.quiz.bonne === null && !e.quiz.explication)
verifier('répondre avant l\'ouverture est refusé', !(await rpc(ana, 'jn_quiz_repondre', { p_manche: e.quiz.manche, p_choix: 0 })).ok)
await admin(tel, 'suite')
e = await etat(ana)
m = e.quiz.manche
const vraie = (await etat(tel, 'admin')).admin.quiz.find((x) => x.texte === e.quiz.texte)
if (vraie.options) vraie.bonne = e.quiz.options.indexOf(vraie.options[vraie.bonne])
const [ok, ko] = vraie.type === 'curseur' ? [vraie.bonne, vraie.mini] : [vraie.bonne, (vraie.bonne + 1) % vraie.options.length]
for (const vue of ['play', 'tv', 'admin']) { const x = await etat(ana, vue); verifier(`bonne réponse absente de la vue ${vue} d'un invité`, x.quiz.bonne === null && !x.quiz.explication && x.quiz.repartition === null && x.quiz.valeurs === null && !x.admin) }
verifier('réponse hors limites refusée', !(await rpc(ana, 'jn_quiz_repondre', { p_manche: m, p_choix: 99999 })).ok && !(await rpc(ana, 'jn_quiz_repondre', { p_manche: m, p_choix: -99999 })).ok)
await rpc(ana, 'jn_quiz_repondre', { p_manche: m, p_choix: ok })
verifier('sa propre réponse ne dit pas si elle est juste', !('juste' in (await etat(ana)).moi.quiz) && !('points' in (await etat(ana)).moi.quiz))
await rpc(bob, 'jn_quiz_repondre', { p_manche: m, p_choix: ko })
await rpc(bob, 'jn_quiz_repondre', { p_manche: m, p_choix: ok })
await admin(tel, 'suite')
e = await etat(ana)
const gq = (n) => e.quiz.classement.find((l) => l.id === id[n])?.gain ?? 0
verifier('juste payé, réponse changée ignorée', gq('Ana') >= 500 && gq('Bob') === 0, `${gq('Ana')} ${gq('Bob')}`)
verifier('répondre après la clôture est refusé', !(await rpc(cleo, 'jn_quiz_repondre', { p_manche: m, p_choix: ok })).ok)
await admin(tel, 'lobby')
await admin(tel, 'gq.rejouer')

console.log('\nKiller')
await admin(tel, 'killer.lancer')
const [a, b] = [await etat(ana), await etat(bob)]
verifier('je vois ma carte, personne d\'autre ne la voit', !!a.moi.killer.mission && !JSON.stringify(b).includes(a.moi.killer.mission))
verifier('rien dans les vues télé et hôte', ![await etat(eve, 'tv'), await etat(tel, 'admin')].some((x) => /mission":"/.test(JSON.stringify(x))))
verifier('accusation sur la mauvaise cible refusée', !(await rpc(ana, 'jn_killer_reussie', { p_cible: id[noms.find((n) => id[n] !== a.moi.killer.cible && n !== 'Ana')] })).ok)
await rpc(ana, 'jn_killer_reussie', { p_cible: a.moi.killer.cible })
const victime = J.find((p) => id[p.nom] === a.moi.killer.cible)
const dem = (await etat(victime)).moi.killer.recue
const tiers = J.find((p) => p !== ana && p !== victime)
verifier('un tiers ne peut pas confirmer à la place de la cible', !(await rpc(tiers, 'jn_killer_repondre', { p_demande: dem.id, p_ok: true })).ok)
verifier('le chasseur non plus', !(await rpc(ana, 'jn_killer_repondre', { p_demande: dem.id, p_ok: true })).ok)
const r = await Promise.all([1, 2, 3].map(() => rpc(victime, 'jn_killer_repondre', { p_demande: dem.id, p_ok: true })))
verifier('triple confirmation : une seule élimination', r.filter((x) => x.ok).length === 1 && (await etat(ana)).killer.joueurs.filter((x) => x.vivant).length === 4)
verifier('relancer le Killer en cours est refusé', !(await admin(tel, 'killer.lancer')).ok)

console.log('\nCodes')
const voleur = await page(nav, 'voleur', 'play', TEL)
await attendre(() => voleur.evaluate(() => localStorage.getItem('jeux-noel')))
let dernier
for (let i = 0; i < 8; i++) dernier = await rpc(voleur, 'jn_retrouver', { p_prenom: 'Ana', p_code: faux(codes[0]) })
verifier('code à 4 chiffres : bloqué après 6 essais', /Trop d'essais/.test(dernier.erreur))
verifier('même avec le bon code ensuite', !(await rpc(voleur, 'jn_retrouver', { p_prenom: 'Ana', p_code: codes[0] })).ok)
for (let i = 0; i < 8; i++) dernier = await rpc(voleur, 'jn_admin_entrer', { p_code: String(100000 + i) })
verifier('code de l\'hôte : bloqué après 6 essais', /Trop d'essais/.test(dernier.erreur))
verifier('le vrai hôte n\'est pas bloqué', (await rpc(eve, 'jn_admin_entrer', { p_code: CODE })).ok)
const bric = await rpc(eve, 'jn_rejoindre', { p_prenom: '<img src=x onerror=alert(1)>', p_avatar: {}, p_code: '1234' })
verifier('prénom piégé refusé', !bric.ok || (await etat(eve)).moi.prenom === 'Eve')
await admin(tel, 'reset', { confirmation: 'EFFACER', tout: true })
await nav.close()
bilan()
