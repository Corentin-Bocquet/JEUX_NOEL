import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { SUPABASE_CLE, SUPABASE_URL } from '../config'
import type { Etat, Retour } from './types'

// Les variables VITE_ ne servent qu'aux tests, contre une base locale.
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL
const cle = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) || SUPABASE_CLE
export const configure = Boolean(url && cle)

const sb: SupabaseClient | null = configure
  ? createClient(url!, cle!, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'jeux-noel' } })
  : null

export type Vue = 'tv' | 'play' | 'admin'
type Magasin = { etat: Etat | null; enLigne: boolean }

let magasin: Magasin = { etat: null, enLigne: true }
const abonnes = new Set<() => void>()
function publier(m: Partial<Magasin>) {
  magasin = { ...magasin, ...m }
  abonnes.forEach((f) => f())
}

/* ---------- heure serveur ---------- */
// On garde l'échantillon au plus petit aller-retour : c'est le plus précis.
let decalage = 0
let meilleurRtt = Infinity
let mesureLe = 0
function caler(serveur: number, t0: number, t1: number) {
  const rtt = t1 - t0
  if (rtt <= meilleurRtt || t1 - mesureLe > 60_000) {
    decalage = serveur - (t0 + t1) / 2
    meilleurRtt = rtt
    mesureLe = t1
  }
}
export const heure = () => Date.now() + decalage

/* ---------- session ---------- */
async function assurerSession() {
  const { data } = await sb!.auth.getSession()
  if (data.session) return
  const { error } = await sb!.auth.signInAnonymously()
  if (error) throw error
}

/* ---------- lecture de l'état ---------- */
let vue: Vue = 'play'
let enCours = false
let aRefaire = false
let echecs = 0
let direct = false
let minuterie: ReturnType<typeof setTimeout> | undefined

export async function rafraichir(): Promise<void> {
  if (!sb) return
  if (enCours) {
    aRefaire = true
    return
  }
  enCours = true
  clearTimeout(minuterie)
  try {
    await assurerSession()
    const t0 = Date.now()
    const { data, error } = await sb.rpc('jn_etat', { p_vue: vue }).abortSignal(AbortSignal.timeout(7000))
    if (error) {
      // Session refusée par le serveur (compte effacé) : on repart d'une session neuve.
      if (error.code === 'PGRST301' || error.code === 'PGRST303') await sb.auth.signOut({ scope: 'local' })
      throw error
    }
    if (!data?.ok) throw new Error(data?.erreur)
    caler(data.maintenant, t0, Date.now())
    echecs = 0
    publier({ etat: data as Etat, enLigne: true })
  } catch {
    echecs++
    if (echecs >= 2) publier({ enLigne: false })
  } finally {
    enCours = false
    if (aRefaire) {
      aRefaire = false
      void rafraichir()
    } else programmer()
  }
}

// Prochaine lecture : à l'échéance du chrono, sinon régulièrement en filet de sécurité.
function programmer() {
  clearTimeout(minuterie)
  let delai = echecs ? Math.min(1000 * 2 ** (echecs - 1), 5000) : direct ? 8000 : 2500
  const fin = magasin.etat?.fin
  if (fin && !echecs) {
    const reste = fin - heure()
    if (reste > -5000) delai = Math.min(delai, Math.max(500, reste + 450 + Math.random() * 250))
  }
  minuterie = setTimeout(() => void rafraichir(), delai)
}

let demarre = false
export function demarrer(v: Vue) {
  vue = v
  if (!sb || demarre) return
  demarre = true
  void (async () => {
    await rafraichir()
    sb.channel('pulse')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'jn_pulse' }, () => void rafraichir())
      .subscribe((s) => {
        direct = s === 'SUBSCRIBED'
        if (direct) void rafraichir()
      })
  })()
  const reveil = () => {
    if (document.visibilityState === 'visible') void rafraichir()
  }
  document.addEventListener('visibilitychange', reveil)
  window.addEventListener('focus', reveil)
  window.addEventListener('pageshow', reveil)
  window.addEventListener('online', reveil)
}

export function useMagasin(): Magasin {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f)
      return () => abonnes.delete(f)
    },
    () => magasin,
  )
}

/* ---------- actions ---------- */
// Toutes les actions sont rejouables sans danger : on réessaie si le réseau a flanché.
export async function appeler(fonction: string, args: Record<string, unknown> = {}): Promise<Retour> {
  if (!sb) return { ok: false, erreur: 'Serveur non configuré.' }
  for (let essai = 0; essai < 3; essai++) {
    try {
      await assurerSession()
      const { data, error } = await sb.rpc(fonction, args).abortSignal(AbortSignal.timeout(6000))
      if (!error) {
        void rafraichir()
        return data as Retour
      }
      if (error.code && !/^(PGRST00|57|53|08)/.test(error.code)) return { ok: false, erreur: 'Le serveur a refusé.' }
    } catch {
      /* réseau : on retente */
    }
    await new Promise((r) => setTimeout(r, 500 * (essai + 1)))
  }
  void rafraichir()
  return { ok: false, erreur: 'Pas de réseau. Réessaie.' }
}
