import { WifiSlash, SpeakerHigh } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { appeler, demarrer, useMagasin } from '../lib/etat'
import { useGage } from '../lib/gages'
import { adressePlay, JEUX, SUSPENSE_ELU, SUSPENSE_SACRE, SUSPENSE_VERDICT, useEveil } from '../lib/outils'
import { heure } from '../lib/etat'
import { chargerPerso, tendre, type Ambiance } from '../lib/musique'
import { activerSons, musique, sons } from '../lib/sons'
import type { Etat } from '../lib/types'
import { Congere, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Barre, FicheJoueur, HAUTEUR_BARRE } from './Barre'
import { Accueil, Lobby } from './Lobby'
import { Croustille } from './Croustille'
import { GrandQuiz } from './GrandQuiz'
import { Quiz } from './Quiz'
import { KillerTv, AnnonceKiller, useAnnonces } from './KillerTv'
import { MimesTv } from './MimesTv'
import { ReglageSon } from './ReglageSon'
import { Sacre } from './Sacre'
import { PhotoDeFamille } from './Fetes'
import { photo, usePhoto } from '../lib/photo'
import { Traineau } from './Scenettes'

/** Scène fixe de 1920x1080 mise à l'échelle : même rendu quel que soit l'écran. La barre de l'hôte a sa propre place, dessous. */
function Scene({ children, barre, fond = '#fff' }: { children: ReactNode; barre?: ReactNode; fond?: string }) {
  const bas = barre ? HAUTEUR_BARRE : 0
  const calc = () => Math.min(innerWidth / 1920, (innerHeight - bas) / 1080)
  const [k, setK] = useState(calc)
  useEffect(() => {
    const f = () => setK(calc())
    f()
    addEventListener('resize', f)
    return () => removeEventListener('resize', f)
  }, [bas]) // eslint-disable-line
  return (
    <div className="fixed inset-0 overflow-hidden bg-white">
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ bottom: bas, ['--k' as string]: k, background: fond, transition: 'background-color 300ms ease' }}>
        <div data-scene className="absolute left-1/2" style={{ width: 1920, height: 1080, ...(barre ? { bottom: 0, transformOrigin: '50% 100%', transform: `translateX(-50%) scale(${k})` } : { top: '50%', transform: `translate(-50%, -50%) scale(${k})` }) }}>{children}</div>
      </div>
      {barre || <div className="absolute right-3 bottom-3 z-40 rounded-2xl bg-white" data-pose><ReglageSon /></div>}
    </div>
  )
}

/** Premier clic de la soirée : il ouvre le son et le plein écran. La première fois, le code fait de cet écran celui de l'hôte. */
function Demarrage({ e, partir }: { e: Etat | null; partir: () => void }) {
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [att, setAtt] = useState(false)
  const lancer = () => {
    activerSons()
    sons.bravo()
    document.documentElement.requestFullscreen?.().catch(() => {})
    partir()
  }
  const bouton = 'relief flex items-center gap-5 rounded-[32px] bg-white px-16 py-8 text-5xl font-black text-vert-t uppercase disabled:opacity-60'
  const relief = { ['--tranche' as string]: '#CFE8B8', ['--prof' as string]: '10px' }
  return (
    <div className="absolute inset-0 grid place-items-center bg-vert">
      <Neige n={40} />
      <div className="relative grid justify-items-center gap-12 pb-10">
        <Pepin humeur={erreur ? 'surpris' : 'fete'} taille={340} />
        <h1 className="text-[120px] leading-none font-black text-white">Les jeux de Noël</h1>
        {!e ? <span className="h-[110px]" /> : e.est_admin ? (
          <button className={bouton} style={relief} onClick={lancer}><SpeakerHigh weight="fill" /> Démarrer</button>
        ) : (
          <>
            <form className="flex items-stretch gap-6" onSubmit={async (ev) => {
              ev.preventDefault()
              if (att || code.length < 6) return
              setAtt(true)
              const r = await appeler('jn_admin_entrer', { p_code: code })
              setAtt(false)
              if (r.ok) lancer()
              else { setErreur(r.erreur ?? 'Réessaie.'); setCode('') }
            }}>
              <input className="w-[440px] rounded-[32px] border-[6px] border-white bg-white px-8 text-center text-5xl font-black tracking-[0.2em] text-encre outline-none placeholder:tracking-normal placeholder:text-gris" style={{ fontSize: 48 }} aria-label="Code de l'hôte" placeholder="Code hôte" type="password" inputMode="numeric" autoComplete="off" maxLength={12} autoFocus value={code} onChange={(x) => { setErreur(''); setCode(x.target.value.replace(/\D/g, '')) }} />
              <button type="submit" disabled={code.length < 6 || att} className={bouton} style={relief}><SpeakerHigh weight="fill" /> Démarrer</button>
            </form>
            <div className="grid min-h-[60px] place-items-center">
              {erreur ? <p role="alert" className="rounded-2xl bg-white px-8 py-3 text-3xl font-black text-rouge-t">{erreur}</p>
                : <button className="px-6 py-3 text-3xl font-extrabold text-[#1F4D00]" onClick={lancer}>Afficher sans piloter</button>}
            </div>
          </>
        )}
      </div>
      <Congere hauteur={90} bords="gd" />
    </div>
  )
}

export function QrCoin({ taille = 132 }: { taille?: number }) {
  return (
    <div className="rounded-2xl border-[3px] border-trait bg-white p-2.5">
      <QRCodeSVG value={adressePlay()} size={taille} level="M" fgColor="#3C3C3C" />
    </div>
  )
}

/** La musique de chaque moment, et son niveau : elle baisse dès que quelqu'un doit parler. */
function decor(e: Etat): [Ambiance, number] {
  if (e.jeu === 'lobby' || e.phase === 'podium' || e.phase === 'fin') return ['accueil', 0.9]
  if (e.jeu === 'killer') return ['killer', 1]
  if (e.jeu === 'croustille') return ['croustille', e.phase === 'defense' ? 0.3 : 0.9]
  if (e.jeu === 'mimes') return ['mimes', e.phase === 'mime' ? 1 : 0.55]
  if (e.phase === 'reponse') return ['quiz', 1]
  if (e.phase === 'barre') return ['killer', 0.3]
  return e.jeu === 'secrets' ? ['killer', 1] : ['quiz', 0.55]
}

function useSonsDePhase(e: Etat | null) {
  const avant = useRef<{ etape: string; n: number; votes: number; verdict: boolean | null } | null>(null)
  useEffect(() => {
    if (!e) return
    const votes = e.croustille?.votants.length ?? (e.phase === 'jury' ? e.secrets?.proces?.votants.length : null) ?? e.secrets?.repondu.length ?? e.quiz?.repondu.length ?? 0
    const p = avant.current
    const verdict = e.mimes?.trouve ?? null
    avant.current = { etape: e.etape, n: e.joueurs.length, votes, verdict }
    if (!p) return
    if (e.joueurs.length > p.n) sons.arrivee()
    if (e.jeu === 'mimes' && e.phase === 'resultat') {
      if (verdict !== null && verdict !== p.verdict) (verdict ? sons.bravo : sons.rate)()
      return
    }
    if (p.etape === e.etape) {
      if (votes > p.votes) sons.pop()
      return
    }
    const c = `${e.jeu}:${e.phase}`
    if (c === 'croustille:vote' || c === 'secrets:secret' || c === 'quiz:question' || c === 'mimes:roue') sons.question()
    else if (c === 'secrets:reponse' || c === 'quiz:reponse' || c === 'mimes:mime') sons.gong()
    else if (c === 'croustille:revelation' && e.croustille?.question?.type === 'capable') sons.roulement(SUSPENSE_ELU / 1000 - 0.1)
    else if (c === 'croustille:revelation' || c === 'secrets:classement' || c === 'quiz:classement') sons.revelation()
    else if (c === 'lobby:sacre') sons.roulement(SUSPENSE_SACRE / 1000)
    else if (c === 'secrets:barre') sons.audience()
    else if (c === 'secrets:jury') sons.question()
    else if (c === 'secrets:verdict') sons.roulement(SUSPENSE_VERDICT / 1000)
    else if (c === 'croustille:defense') sons.audience()
    else if (c === 'croustille:liste') sons.question()
    else if (c === 'quiz:resultat') {
      // La trompette triste sort seulement quand la majorité s'est trompée.
      const { repartition: r, bonne, repondu } = e.quiz!
      ;(r && repondu.length && (r[bonne ?? 0] ?? 0) * 2 < repondu.length ? sons.rate : sons.bravo)()
    }
    else if (e.phase === 'podium' || c === 'mimes:fin' || c === 'croustille:fin') sons.fanfare()
    else if (c !== 'quiz:depart' && c !== 'secrets:resultat') sons.arrivee()
  }, [e])
  const [nom, normal] = e ? decor(e) : [null, 0]
  const niveau = useGage()?.etat === 'joue' ? 0 : normal
  useEffect(() => { musique(nom, niveau) }, [nom, niveau])
  useEffect(() => () => musique(null), [])
  // Pendant les réponses, la musique accélère et monte à mesure que le temps fond.
  const fin = e?.phase === 'reponse' ? e.fin : null
  const duree = (e?.durees.reponse ?? 20) * 1000
  useEffect(() => {
    if (!fin) return tendre(0)
    const f = () => tendre((1 - (fin - heure()) / duree - 0.3) / 0.7)
    f()
    const t = setInterval(f, 250)
    return () => { clearInterval(t); tendre(0) }
  }, [fin, duree])
}

export default function Tv() {
  const { etat: e, enLigne } = useMagasin()
  const [parti, setParti] = useState(false)
  const [fiche, setFiche] = useState<string | null>(null)
  const [fond, setFond] = useState('#fff')
  const image = useRef<HTMLDivElement>(null)
  const calme = useReducedMotion()
  useEffect(() => demarrer('tv'), [])
  useEffect(() => { void chargerPerso() }, [])
  useEveil()
  useSonsDePhase(parti ? e : null)
  const annonce = useAnnonces(parti ? e : null)
  // Un nouveau jeu commence : le traîneau passe.
  const [passage, setPassage] = useState(0)
  const dernier = useRef<string | null>(null)
  const jeu = parti ? e?.jeu ?? null : null
  useEffect(() => {
    if (jeu && dernier.current && jeu !== dernier.current && jeu !== 'lobby') setPassage((x) => x + 1)
    if (jeu === 'lobby') setPassage(0)
    if (jeu) dernier.current = jeu
  }, [jeu])
  const pose = usePhoto()
  const etape = e?.etape
  useEffect(() => () => photo(false), [etape])
  // Un petit son sous la souris de l'hôte, sur tous les boutons.
  useEffect(() => {
    const cible = (ev: Event) => (ev.target instanceof Element ? ev.target.closest('button:not(:disabled), a') : null)
    let vu: Element | null = null
    const survol = (ev: PointerEvent) => { const b = cible(ev); if (b && b !== vu && ev.pointerType === 'mouse') sons.survol(); vu = b }
    const clic = (ev: Event) => { if (cible(ev)) sons.clic() }
    addEventListener('pointerover', survol)
    addEventListener('click', clic)
    return () => { removeEventListener('pointerover', survol); removeEventListener('click', clic) }
  }, [])
  // Si la fenêtre n'est pas au format de la télé, les côtés prennent la couleur du décor : pas de bandes blanches.
  const pret = parti && !!e
  useEffect(() => {
    const c = image.current
    if (!c) return
    const lire = () => { const x = c.lastElementChild?.firstElementChild; if (x) setFond((x as HTMLElement).dataset.fond ?? getComputedStyle(x).backgroundColor) }
    lire()
    const o = new MutationObserver(lire)
    o.observe(c, { childList: true, subtree: true })
    return () => o.disconnect()
  }, [pret])

  if (!parti) return <Scene fond="#58CC02"><Demarrage e={e} partir={() => setParti(true)} /></Scene>

  if (!e) return <Scene><div className="grid h-full place-items-center"><Pepin humeur="dort" taille={320} /></div></Scene>

  // Une nouvelle manche ou un nouveau jeu change de décor ; les phases d'une même manche s'enchaînent sur place.
  const cle = e.jeu === 'croustille' ? `c${e.phase === 'accueil' || e.phase === 'fin' ? e.phase : e.croustille?.manche}${['liste', 'defense', 'bilan'].includes(e.phase) ? e.etape : ''}`
    : e.jeu === 'secrets' ? `s${['accueil', 'classement', 'podium'].includes(e.phase) ? e.phase : e.secrets?.manche}${['barre', 'jury', 'verdict'].includes(e.phase) ? 'p' : ''}`
    : e.jeu === 'quiz' ? `q${['accueil', 'depart', 'classement', 'podium', 'question'].includes(e.phase) ? e.phase : e.quiz?.manche}`
    : e.jeu === 'mimes' ? `m${e.phase}${e.mimes?.tour}` : e.jeu === 'lobby' && e.phase === 'sacre' ? 'sacre' : e.jeu

  return (
    <Scene fond={fond} barre={e.est_admin && <><Barre e={e} /><FicheJoueur e={e} id={fiche} fermer={() => setFiche(null)} /></>}>
      <div ref={image} className="contents">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cle} className="absolute inset-0"
          initial={{ opacity: 0, transform: calme ? 'none' : 'translateY(40px)' }} animate={{ opacity: 1, transform: calme ? 'none' : 'translateY(0px)' }} exit={{ opacity: 0, transform: calme ? 'none' : 'translateY(-30px)' }}
          transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}>
          {cle === 'sacre' ? <Sacre e={e} /> : e.jeu === 'lobby' ? <Lobby e={e} choisir={setFiche} />
            : e.jeu === 'killer' ? <KillerTv e={e} />
            : e.phase === 'accueil' ? <Accueil jeu={e.jeu} />
            : e.jeu === 'croustille' ? <Croustille e={e} />
            : e.jeu === 'quiz' ? <GrandQuiz e={e} />
            : e.jeu === 'secrets' ? <Quiz e={e} />
            : <MimesTv e={e} />}
        </motion.div>
      </AnimatePresence>
      </div>
      {passage > 0 && !calme && <Traineau key={passage} fini={() => setPassage(0)} />}
      <AnimatePresence>{pose && e.jeu === 'lobby' && <PhotoDeFamille key="photo" joueurs={e.joueurs} />}</AnimatePresence>
      <AnimatePresence>{annonce && <AnnonceKiller key={annonce.id} a={annonce} e={e} />}</AnimatePresence>
      {!enLigne && <div className="absolute top-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-rouge px-7 py-3 text-2xl font-black text-white"><WifiSlash weight="bold" /> Reconnexion</div>}
    </Scene>
  )
}

/** En-tête commun : nom du jeu, contenu central, QR code pour les retardataires. */
export function EnTete({ e, children }: { e: Etat; children?: ReactNode }) {
  const j = e.jeu === 'lobby' ? null : JEUX[e.jeu]
  return (
    <header className="absolute inset-x-0 top-0 flex h-[190px] items-start gap-10 px-14 pt-10">
      {j && <span className="flex h-[72px] shrink-0 items-center rounded-2xl px-8 text-[34px] font-black text-white" style={{ background: j.couleur, boxShadow: `0 6px 0 ${j.tranche}` }}>{j.nom}</span>}
      <div className="flex min-w-0 flex-1 items-center gap-8 pt-1">{children}</div>
      <QrCoin taille={108} />
    </header>
  )
}
