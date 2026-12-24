import { Camera, ArrowCounterClockwise, ArrowsOut, CaretRight, Check, Confetti, GearSix, HouseLine, Play, Plus, Shuffle, Stop, Trophy, Warning, X } from '@phosphor-icons/react'
import { photo, usePhoto } from '../lib/photo'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { agir, Bulle } from '../admin/agir'
import { arreterGage, lancerGage, useGage } from '../lib/gages'
import { fr, JEUX, longueurs, TEMPS_BARRE, trouver, mission } from '../lib/outils'
import type { Etat } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info, type Ton } from '../ui/base'
import { ReglageSon } from './ReglageSon'

/** Hauteur réservée sous l'image : la barre ne recouvre jamais le jeu. */
export const HAUTEUR_BARRE = 78

type Action = { nom: string; action?: string; extra?: Record<string, unknown>; ton?: Ton; bloque?: boolean }

const accusePresent = (e: Etat) => trouver(e.joueurs, e.secrets?.auteur)?.absent === false

/** L'étape suivante, toujours une seule, selon le jeu et la phase. */
function etapeSuivante(e: Etat): Action | null {
  const retour: Action = { nom: 'Retour aux jeux', action: 'lobby' }
  const presents = e.joueurs.filter((j) => !j.absent).length
  const parle = (d?: { joueur: string }) => trouver(e.joueurs, d?.joueur)?.prenom ?? 'suivant'
  if (e.jeu === 'lobby' && e.phase === 'sacre') return retour
  if (e.jeu === 'killer') {
    if (e.killer?.statut === 'en_cours') return retour
    return presents < 2 ? { nom: 'Il faut 2 joueurs', bloque: true } : { nom: e.killer ? 'Relancer' : 'Distribuer les missions', action: 'killer.lancer', ton: 'rouge' }
  }
  if (e.jeu === 'quiz') {
    const q = e.quiz!
    if (e.phase === 'accueil') return presents ? { nom: "C'est parti" } : { nom: 'Personne n\'a scanné', bloque: true }
    if (e.phase === 'depart') return { nom: 'Première question' }
    if (e.phase === 'question') return { nom: 'Ouvrir les réponses' }
    if (e.phase === 'reponse') return { nom: 'Révéler', ton: 'bleu' }
    if (e.phase === 'resultat') return { nom: q.restantes === 0 ? 'Podium' : 'Classement' }
    if (e.phase === 'classement') return { nom: q.restantes === 1 ? 'Dernière question' : 'Question suivante' }
    return retour
  }
  if (e.jeu === 'croustille') {
    const c = e.croustille!
    if (e.phase === 'accueil') return { nom: 'Première question' }
    if (e.phase === 'vote') return { nom: 'Révéler', ton: 'bleu' }
    if (e.phase === 'revelation') return { nom: c.defenses.length ? 'La roue' : 'Question suivante' }
    if (e.phase === 'liste') return { nom: 'À la barre' }
    if (e.phase === 'defense') { const s = c.defenses.find((d) => d.statut === 'attente'); return { nom: s ? `Au tour de ${parle(s)}` : 'Validé' } }
    if (e.phase === 'bilan') return { nom: 'Question suivante' }
    return retour
  }
  if (e.jeu === 'secrets') {
    if (e.phase === 'accueil') return presents < 2 ? { nom: 'Il faut 2 joueurs', bloque: true } : e.secrets!.restants ? { nom: 'Premier secret' } : { nom: 'Aucun secret', bloque: true }
    if (e.phase === 'secret') return { nom: 'Ouvrir les réponses' }
    if (e.phase === 'reponse') return { nom: 'Révéler', ton: 'bleu' }
    if (e.phase === 'resultat' && accusePresent(e)) return { nom: 'À la barre', action: 'barre.ouvrir', ton: 'violet' }
    if (e.phase === 'barre') return { nom: 'Au jury' }
    if (e.phase === 'jury') return { nom: 'Verdict', ton: 'bleu' }
    if (e.phase === 'resultat' || e.phase === 'verdict') return { nom: 'Classement' }
    if (e.phase === 'classement') return { nom: e.secrets!.restants > 0 ? 'Secret suivant' : 'Podium' }
    return retour
  }
  if (e.jeu === 'mimes') {
    if (e.phase === 'accueil') return presents < 2 ? { nom: 'Il faut 2 joueurs', bloque: true } : { nom: 'Former les équipes' }
    if (e.phase === 'equipes') return { nom: 'Premier mime' }
    if (e.phase === 'pret') return { nom: 'Lancer le chrono' }
    if (e.phase === 'roue') return { nom: 'Passer la roue', ton: 'bleu' }
    // Trouvé ou pas : deux boutons de même poids, plus bas. La barre d'espace ne tranche jamais à la place de l'hôte.
    if (e.phase === 'mime' || (e.phase === 'resultat' && e.mimes!.trouve === null)) return null
    if (e.phase === 'resultat') return { nom: 'Mime suivant', extra: { trouve: e.mimes!.trouve } }
    return retour
  }
  return null
}

const Icone = ({ nom, children, ...p }: { nom: string; children: ReactNode; onClick: () => void }) => (
  <button {...p} aria-label={nom} title={nom} className="grid size-12 shrink-0 place-items-center rounded-2xl text-gris hover:bg-fond">{children}</button>
)

export function Barre({ e }: { e: Etat }) {
  const [att, setAtt] = useState(false)
  const [feuille, setFeuille] = useState<null | 'quitter' | 'soiree' | 'litige' | 'killer'>(null)
  const [mots, setMots] = useState(['', ''])
  const gros = useRef<HTMLButtonElement>(null)
  useEffect(() => { setAtt(false); setMots(['', '']) }, [e.etape])
  // Après le verdict, « Mime suivant » prend la place du bouton : un double clic ne doit pas l'atteindre.
  const verdict = e.mimes?.trouve
  useEffect(() => {
    if (verdict == null) return
    setAtt(true)
    const t = setTimeout(() => setAtt(false), 700)
    return () => clearTimeout(t)
  }, [verdict])
  const s = etapeSuivante(e)
  const pose = usePhoto()
  const litige = e.admin?.demandes[0]
  const fermer = () => setFeuille(null)
  useEffect(() => { if (feuille === 'litige' && !litige) setFeuille(null) }, [feuille, litige])

  const avancer = async () => {
    if (!s || s.bloque || att) return
    setAtt(true)
    const defense = e.jeu === 'croustille' && e.phase === 'defense'
    await agir(s.action ?? 'suite', { etape: e.etape, ...s.extra, ...(defense ? { mots: mots.map((m) => m.trim()).filter(Boolean) } : null) })
    setAtt(false)
  }

  // Espace ou flèche droite : étape suivante, comme une télécommande de diapositives.
  useEffect(() => {
    const f = (ev: KeyboardEvent) => {
      if ((ev.key !== ' ' && ev.key !== 'ArrowRight' && ev.key !== 'PageDown') || ev.repeat || document.querySelector('[role=dialog]')) return
      if (ev.target instanceof HTMLElement && ev.target.closest('input, button, a')) return
      ev.preventDefault()
      gros.current?.click()
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  const gage = useGage()
  const c = e.croustille
  const place = c && e.phase === 'defense' && c.defenses.some((d) => d.statut === 'attente') ? 4 - c.mots.length : 0
  const petit = (nom: ReactNode, action: string, extra?: Record<string, unknown>) => <Bouton petit plein={false} ton="blanc" className="shrink-0 whitespace-nowrap" onClick={() => agir(action, { etape: e.etape, ...extra })}>{nom}</Bouton>
  const libre = ['accueil', 'fin', 'podium'].includes(e.phase)

  return (
    <>
      {/* Après un clic, le bouton lâche le focus : la barre d'espace garde toujours le même rôle. */}
      <div data-barre className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t-2 border-trait bg-white px-5" style={{ height: HAUTEUR_BARRE }} onClick={(ev) => (ev.target as HTMLElement).closest('button')?.blur()}>
        {e.jeu === 'lobby' ? (
          <>
            <Bouton petit plein={false} ton="blanc" className="shrink-0 whitespace-nowrap" onClick={() => setFeuille('soiree')}><Confetti size={22} weight="bold" />Nouvelle soirée</Bouton>
            <a href="#/admin" target="_blank" rel="noreferrer" className="relief flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-2 border-trait bg-white px-4 text-[14px] font-extrabold tracking-wide text-bleu-t uppercase"><GearSix size={22} weight="bold" />Préparer</a>
          </>
        ) : (
          <>
            <Icone nom="Retour aux jeux" onClick={() => (libre ? void agir('lobby') : setFeuille('quitter'))}><HouseLine size={28} weight="bold" /></Icone>
            <span className="shrink-0 text-xl font-black whitespace-nowrap">{JEUX[e.jeu].nom}</span>
            <Info texte={JEUX[e.jeu].regles} />
          </>
        )}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-3">
          {e.jeu === 'lobby' && e.phase !== 'sacre' && !!e.soiree?.[0]?.total && <Bouton petit plein={false} ton="orange" className="shrink-0 whitespace-nowrap" onClick={() => agir('sacre', { etape: e.etape })}><Trophy size={22} weight="fill" />Trophée de la soirée</Bouton>}
          {e.jeu === 'lobby' && e.joueurs.filter((j) => !j.absent).length > 1 && <Bouton petit plein={false} ton="blanc" className="shrink-0 whitespace-nowrap" onClick={() => photo(!pose)}><Camera size={22} weight="fill" />{pose ? 'Fermer la photo' : 'Photo de famille'}</Bouton>}
          {litige && <Bouton petit plein={false} ton="orange" className="shrink-0 whitespace-nowrap" onClick={() => setFeuille('litige')}><Warning size={22} weight="fill" />Mission contestée</Bouton>}
          {e.jeu === 'quiz' && e.phase === 'accueil' && (
            <div role="group" aria-label="Nombre de questions" className="flex shrink-0 items-center gap-2"><span className="mr-1 font-extrabold text-gris">Questions</span>
              {longueurs(e.admin?.quiz).map((n, i, l) => <Bouton key={n} petit plein={false} className="min-w-13 text-lg!" ton={e.quiz!.nombre === n || (i === l.length - 1 && e.quiz!.nombre > n) ? 'vert' : 'blanc'} aria-pressed={e.quiz!.nombre === n} onClick={() => agir('gq.nombre', { nombre: n })}>{n}</Bouton>)}
            </div>
          )}
          {[0, 1].slice(0, Math.max(0, place)).map((i) => <input key={i} className="champ w-36! min-w-0 py-2.5!" aria-label={`Mot interdit ${i + 1}`} placeholder="Mot interdit" maxLength={24} autoComplete="off" value={mots[i]} onChange={(x) => setMots(i === 0 ? [x.target.value, mots[1]] : [mots[0], x.target.value])} />)}
          {!!e.fin && ['vote', 'reponse', 'defense', 'mime', 'barre'].includes(e.phase) && petit(<><Plus weight="bold" />15 s</>, 'rallonge')}
          {e.jeu === 'croustille' && !['accueil', 'fin', 'bilan', 'defense'].includes(e.phase) && !(e.phase === 'revelation' && !c!.defenses.length) && petit('Passer', 'croustille.question')}
          {e.jeu === 'quiz' && ['resultat', 'classement'].includes(e.phase) && e.quiz!.restantes > 0 && petit('Finir', 'gq.podium')}
          {e.jeu === 'secrets' && e.phase === 'resultat' && accusePresent(e) && <>
            <div role="group" aria-label="Temps à la barre" className="flex shrink-0 items-center gap-2">
              {TEMPS_BARRE.map(([n, nom]) => <Bouton key={n} petit plein={false} className="min-w-13 text-base! whitespace-nowrap normal-case!" ton={e.durees.barre === n ? 'vert' : 'blanc'} aria-pressed={e.durees.barre === n} onClick={() => agir('barre.duree', { secondes: n })}>{nom}</Bouton>)}
            </div>
            {petit('Classement', 'suite')}
          </>}
          {e.jeu === 'secrets' && e.phase === 'verdict' && gage && <>
            {petit(<><Shuffle weight="bold" />Autre gage</>, 'peine.autre')}
            {gage.chanson && <Bouton petit plein={false} ton={gage.etat === 'joue' ? 'rouge' : 'violet'} className="min-w-36 shrink-0 whitespace-nowrap" onClick={gage.etat === 'joue' ? arreterGage : lancerGage}>{gage.etat === 'joue' ? <Stop weight="fill" size={20} /> : <Play weight="fill" size={20} />}{gage.etat === 'joue' ? 'Arrêter' : gage.etat === 'erreur' ? 'Réessayer' : 'Musique'}</Bouton>}
          </>}
          {e.jeu === 'secrets' && ['barre', 'jury'].includes(e.phase) && petit('Passer', 'barre.passer')}
          {e.jeu === 'secrets' && (e.phase === 'classement' || (e.phase === 'resultat' && !accusePresent(e))) && e.secrets!.restants > 0 && petit('Finir', 'quiz.podium')}
          {e.jeu === 'mimes' && e.phase === 'equipes' && petit(<><Shuffle weight="bold" />Mélanger</>, 'mimes.melanger')}
          {e.jeu === 'mimes' && (e.phase === 'pret' || (e.phase === 'resultat' && e.mimes!.trouve !== null)) && petit('Finir', 'mimes.fin')}
          {e.jeu === 'mimes' && e.phase === 'resultat' && e.mimes!.trouve !== null && petit(<><ArrowCounterClockwise weight="bold" />{e.mimes!.trouve ? 'En fait, pas trouvé' : 'En fait, trouvé'}</>, 'mimes.verdict', { trouve: !e.mimes!.trouve })}
          {e.jeu === 'mimes' && (e.phase === 'mime' || (e.phase === 'resultat' && e.mimes!.trouve === null)) && [false, true].map((x) => (
            <Bouton key={String(x)} plein={false} ton={x ? 'vert' : 'rouge'} className="min-w-52 shrink-0 text-[19px]! whitespace-nowrap" onClick={() => agir('mimes.verdict', { etape: e.etape, trouve: x })}>{x ? <Check weight="bold" size={24} /> : <X weight="bold" size={24} />}{x ? 'Trouvé' : 'Pas trouvé'}</Bouton>
          ))}
          {e.jeu === 'killer' && e.killer?.statut !== 'en_cours' && <a href="#/admin/missions" target="_blank" rel="noreferrer" className="relief flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-2 border-trait bg-white px-4 text-[14px] font-extrabold tracking-wide text-bleu-t uppercase"><GearSix size={22} weight="bold" />Missions</a>}
          {e.jeu === 'killer' && e.killer?.statut === 'en_cours' && <Bouton petit plein={false} ton="blanc" onClick={() => setFeuille('killer')}>Arrêter</Bouton>}
          {s && <Bouton ref={gros} plein={false} ton={s.ton} disabled={att || s.bloque} className="min-w-64 shrink-0 text-[19px]! whitespace-nowrap" onClick={avancer}>{s.nom}{!s.bloque && <CaretRight weight="bold" size={22} />}</Bouton>}
          <ReglageSon />
          <Icone nom="Plein écran" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {})}><ArrowsOut size={26} weight="bold" /></Icone>
        </div>
      </div>
      <Bulle />

      <Feuille ouverte={feuille === 'quitter'} fermer={fermer} titre="Quitter ce jeu ?">
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('lobby')).ok) fermer() }}>Retour aux jeux</Bouton><Bouton ton="blanc" onClick={fermer}>Rester</Bouton></div>
      </Feuille>
      <Feuille ouverte={feuille === 'soiree'} fermer={fermer} titre="Nouvelle soirée ?">
        <p className="mb-4 text-lg leading-snug font-bold text-gris">Les joueurs et les scores sont effacés. Tes secrets et tes questions restent.</p>
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('soiree.nouvelle', { confirmation: 'EFFACER' })).ok) fermer() }}>Repartir de zéro</Bouton><Bouton ton="blanc" onClick={fermer}>Annuler</Bouton></div>
      </Feuille>
      <Feuille ouverte={feuille === 'killer'} fermer={fermer} titre="Arrêter le Killer ?">
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('killer.arreter')).ok) fermer() }}>Arrêter</Bouton><Bouton ton="blanc" onClick={fermer}>Continuer</Bouton></div>
      </Feuille>
      <Feuille ouverte={feuille === 'litige' && !!litige} fermer={fermer} titre="Mission contestée">
        {litige && (
          <div className="grid gap-4">
            <p className="text-xl leading-snug font-black">{fr(`${trouver(e.joueurs, litige.chasseur)?.prenom} dit avoir eu ${trouver(e.joueurs, litige.cible)?.prenom} : ${mission(litige.mission, trouver(e.joueurs, litige.cible)?.prenom)}`)}</p>
            <div className="grid grid-cols-2 gap-2"><Bouton ton="rouge" onClick={() => agir('killer.trancher', { id: litige.id, oui: true })}>Éliminé</Bouton><Bouton ton="blanc" onClick={() => agir('killer.trancher', { id: litige.id, oui: false })}>Refusé</Bouton></div>
          </div>
        )}
      </Feuille>
    </>
  )
}

/** Un clic sur un avatar du menu : un invité parti, ou un profil de test en trop. */
export function FicheJoueur({ e, id, fermer }: { e: Etat; id: string | null; fermer: () => void }) {
  const j = trouver(e.joueurs, id)
  return (
    <Feuille ouverte={!!j} fermer={fermer} titre={j?.prenom}>
      {j && (
        <div className="grid gap-4">
          <div className="grid place-items-center"><Avatar a={j.avatar} taille={120} gris={j.absent} /></div>
          <div className="grid gap-2">
            <Bouton ton="blanc" onClick={async () => { if ((await agir('joueur.absent', { id: j.id, absent: !j.absent })).ok) fermer() }}>{j.absent ? 'De retour' : 'Absent un moment'}</Bouton>
            <Bouton ton="rouge" onClick={async () => { if ((await agir('joueur.retirer', { id: j.id })).ok) fermer() }}>Retirer de la soirée</Bouton>
          </div>
        </div>
      )}
    </Feuille>
  )
}
