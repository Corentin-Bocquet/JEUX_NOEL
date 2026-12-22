// Outils communs aux tests : navigateurs, captures, attentes.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium } = createRequire(import.meta.url)('playwright')

export const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173/'
export const CODE = process.env.CODE_HOTE
if (!CODE) { console.error('Il manque CODE_HOTE (code de la télécommande). Attention : le test efface les parties et les joueurs.'); process.exit(1) }
export const NOMS = ['Zoé', 'Noa', 'Lina', 'Tom', 'Emma', 'Hugo', 'Jade', 'Max', 'Rose', 'Léo']
const DOSSIER = new URL('./captures/', import.meta.url).pathname
mkdirSync(DOSSIER, { recursive: true })

export const lancer = () => chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
export const erreurs = []
export async function page(nav, nom, route, vp, etat) {
  const ctx = await nav.newContext({ viewport: vp, isMobile: route !== 'tv', hasTouch: route !== 'tv', locale: 'fr-FR', storageState: etat })
  ctx.setDefaultTimeout(10000)
  const p = await ctx.newPage()
  p.on('pageerror', (e) => erreurs.push(`${nom} : ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && !/WebSocket|ERR_INTERNET|Failed to load|ERR_ABORTED/.test(m.text()) && erreurs.push(`${nom} : ${m.text()}`))
  // Adresse et clé publique relevées dans les requêtes de l'appli elle-même.
  p.on('request', (r) => { if (!p.srv && r.url().includes('/rest/v1/') && r.method() === 'POST') p.srv = { url: r.url().split('/rest/v1/')[0], cle: r.headers().apikey } })
  await p.goto(`${BASE}#/${route}`)
  p.nom = nom
  return p
}
export const TEL = { width: 390, height: 844 }
export const cliche = (p, nom) => p.screenshot({ path: `${DOSSIER}${nom}.png` })
export const pause = (ms) => new Promise((r) => setTimeout(r, ms))

let bons = 0
export const rates = []
export function verifier(quoi, ok, detail = '') {
  if (ok) { bons++; console.log(`  ok   ${quoi}`) } else { rates.push(quoi); console.log(`  RATÉ ${quoi} ${detail}`) }
}
export async function attendre(f, ms = 8000) {
  const fin = Date.now() + ms
  let v
  while (Date.now() < fin) { try { v = await f(); if (v) return v } catch { /* pas encore */ } await pause(100) }
  return v
}
export function bilan() {
  verifier('aucune erreur dans les navigateurs', erreurs.length === 0, '\n' + [...new Set(erreurs)].join('\n'))
  console.log(`\n${bons} réussis, ${rates.length} ratés`)
  process.exitCode = rates.length ? 1 : 0
}
/** Appel direct au serveur avec la session d'une page, comme le ferait un petit malin. */
export const rpc = (p, fonction, args = {}) => p.evaluate(async ([f, a, { url, cle }]) => {
  const s = JSON.parse(localStorage.getItem('jeux-noel'))
  const r = await fetch(`${url}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: cle, authorization: `Bearer ${s.access_token}`, 'content-type': 'application/json' }, body: JSON.stringify(a) })
  return r.json()
}, [fonction, args, p.srv])

/** Prénom, puis personnage. Renvoie le code de secours, choisi par l'appli et relu à l'écran. */
export async function inscrire(p, prenom) {
  await p.getByPlaceholder('Ton prénom').fill(prenom)
  await p.getByRole('button', { name: 'Jouer', exact: true }).click()
  // Un profil retrouvé, ou une arrivée en plein jeu, passe directement au jeu.
  await p.getByRole('button', { name: "C'est moi !" }).or(p.getByRole('button', { name: 'Moi', exact: true })).first().waitFor()
  if (await p.getByRole('button', { name: "C'est moi !" }).count()) await p.getByRole('button', { name: "C'est moi !" }).click()
  await p.getByRole('button', { name: 'Moi', exact: true }).waitFor()
  return p.evaluate(() => localStorage.getItem('jeux-noel-code'))
}
/** Un code à 4 chiffres forcément faux. */
export const faux = (code) => String(1000 + ((Number(code) - 1000 + 1) % 9000))
export async function hote(p) {
  await p.getByLabel("Code de l'hôte").fill(CODE)
  await p.getByRole('button', { name: 'Entrer' }).click()
  await p.getByRole('heading', { name: 'On joue à quoi' }).or(p.getByRole('button', { name: 'Retour au lobby' })).first().waitFor()
}
export const admin = (p, action, args = {}) => rpc(p, 'jn_admin', { p_action: action, p: args })
