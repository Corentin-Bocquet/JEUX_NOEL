import { ArrowCounterClockwise, CaretRight, Check, Crosshair, Eye, Gavel, HouseLine, Plus, Shuffle, Skull, Trophy, X } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { ajusterMots, EQUIPES, JEUX, trouver, useReste, fr, mission, longueurs, TEMPS_BARRE } from '../lib/outils'
import type { Etat, Jeu, VueAdmin } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info, Plaque, type Ton } from '../ui/base'
import { agir } from './agir'

type P = { e: Etat; a: VueAdmin }

/** Le gros bouton du bas : une seule action à la fois, protégée contre le double appui. */
function Suite({ e, nom, ton = 'vert', extra, apres, action = 'suite' }: { e: Etat; nom: string; ton?: Ton; extra?: Record<string, unknown>; apres?: () => void; action?: string }) {
  const [att, setAtt] = useState(false)
  useEffect(() => setAtt(false), [e.etape])
  return (
    <Bouton ton={ton} disabled={att} className="min-h-20! text-[22px]!" onClick={async () => {
      setAtt(true)
      const r = await agir(action, { etape: e.etape, ...extra })
      setAtt(false)
      if (r.ok) apres?.()
    }}>{nom}<CaretRight weight="bold" size={26} /></Bouton>
  )
}

function Temps({ e }: { e: Etat }) {
  const r = useReste(e.fin)
  if (!e.fin) return null
  return (
    <div className="flex items-center gap-2">
      <span className={`min-w-14 text-center text-4xl font-black tabular-nums ${r <= 5 ? 'text-rouge-t' : ''}`}>{r}</span>
      <Bouton petit plein={false} ton="blanc" onClick={() => agir('rallonge')}><Plus weight="bold" />15 s</Bouton>
    </div>
  )
}

function Killer({ e, a }: P) {
  const [vues, setVues] = useState<number[]>([])
  const [stop, setStop] = useState(false)
  const [lancer, setLancer] = useState(false)
  const k = e.killer
  const encours = k?.statut === 'en_cours'
  const presents = e.joueurs.filter((j) => !j.absent).length
  return (
    <section className="rounded-3xl border-2 border-trait p-4">
      <div className="flex items-center gap-2">
        <Crosshair size={28} weight="bold" className="text-rouge-t" /><h2 className="text-xl font-black">Killer</h2><Info texte={JEUX.killer.regles} />
        <span className="ml-auto">{encours ? <Plaque clair="#FFDFE0" couleur="#C81E1E">{k!.joueurs.filter((j) => j.vivant).length} en jeu</Plaque> : <Plaque>{k ? 'Fini' : 'Pas lancé'}</Plaque>}</span>
      </div>
      {a.demandes.map((d) => {
        const vu = vues.includes(d.id)
        return (
          <div key={d.id} className="mt-3 grid gap-2 rounded-2xl bg-orange-c p-3">
            <div className="flex items-center justify-between gap-2 font-extrabold">
              <span>{d.statut === 'contestee' ? 'Mission contestée' : 'Mission à confirmer'}</span>
              {/* L'hôte joue aussi : les noms restent masqués tant qu'il ne les demande pas. */}
              {!vu && <Bouton petit plein={false} ton="blanc" onClick={() => setVues([...vues, d.id])}><Eye weight="bold" />Voir</Bouton>}
            </div>
            {vu && <>
              <p className="text-lg leading-tight font-black">{trouver(e.joueurs, d.chasseur)?.prenom} contre {trouver(e.joueurs, d.cible)?.prenom} : {mission(d.mission, trouver(e.joueurs, d.cible)?.prenom)}</p>
              <div className="grid grid-cols-2 gap-2"><Bouton petit ton="rouge" onClick={() => agir('killer.trancher', { id: d.id, oui: true })}><Skull weight="fill" />Éliminé</Bouton><Bouton petit ton="blanc" onClick={() => agir('killer.trancher', { id: d.id, oui: false })}>Refuser</Bouton></div>
            </>}
          </div>
        )
      })}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {encours ? <>
          <Bouton petit ton="blanc" onClick={() => agir('lancer', { jeu: 'killer' })}>Sur la télé</Bouton>
          <Bouton petit ton="blanc" onClick={() => setStop(true)}>Arrêter</Bouton>
        </> : <Bouton petit ton="rouge" className="col-span-2" disabled={presents < 3} onClick={() => setLancer(true)}>{presents < 3 ? 'Il faut 3 joueurs' : k ? 'Relancer' : 'Lancer'}</Bouton>}
      </div>
      <Feuille ouverte={lancer} fermer={() => setLancer(false)} titre={`Lancer avec ${presents} joueurs ?`}>
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('killer.lancer')).ok) setLancer(false) }}>Lancer le Killer</Bouton><Bouton ton="blanc" onClick={() => setLancer(false)}>Attendre</Bouton></div>
      </Feuille>
      <Feuille ouverte={stop} fermer={() => setStop(false)} titre="Arrêter le Killer ?">
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('killer.arreter')).ok) setStop(false) }}>Arrêter</Bouton><Bouton ton="blanc" onClick={() => setStop(false)}>Continuer</Bouton></div>
      </Feuille>
    </section>
  )
}

const cleMots = 'jeux-noel-mots'
function useBrouillonMots(etape: string) {
  const lire = (): [string, string] => { try { const x = JSON.parse(sessionStorage.getItem(cleMots) ?? ''); return x.e === etape ? x.m : ['', ''] } catch { return ['', ''] } }
  const [m, setM] = useState<[string, string]>(lire)
  useEffect(() => setM(lire()), [etape]) // eslint-disable-line
  return [m, (x: [string, string]) => { setM(x); sessionStorage.setItem(cleMots, JSON.stringify({ e: etape, m: x })) }] as const
}

function Croustille({ e }: { e: Etat }) {
  const c = e.croustille!
  const [mots, setMots] = useBrouillonMots(e.etape)
  const q = c.question
  const presents = e.joueurs.filter((j) => !j.absent)
  const actif = c.defenses.find((d) => d.statut === 'en_cours')
  const suivant = c.defenses.find((d) => d.statut === 'attente')
  const j = trouver(e.joueurs, actif?.joueur)
  const place = 4 - c.mots.length
  return (
    <div className="grid grid-cols-1 gap-5">
      {q && e.phase !== 'accueil' && e.phase !== 'fin' && <div className="rounded-2xl bg-fond p-4 text-lg leading-tight font-black">{q.type === 'prefere' ? <>{q.a} <span className="text-orange-f">ou</span> {q.b}</> : fr(q.texte)}</div>}
      {e.phase === 'vote' && <div className="flex items-center justify-between"><span className="text-4xl font-black tabular-nums">{c.votants.length}<span className="text-2xl text-gris"> / {presents.length}</span></span><Temps e={e} /></div>}
      {e.phase === 'defense' && j && <>
        <div className="flex items-center gap-3"><Avatar a={j.avatar} taille={60} /><span className="min-w-0 flex-1 leading-[1.1] font-black" style={{ fontSize: ajusterMots(j.prenom, 100, 28) }}>{j.prenom}</span><Temps e={e} /></div>
        {suivant && place > 0 && (
          <div className="grid gap-2">
            <div className="flex items-center gap-1"><h3 className="font-black">Mots interdits</h3><Info texte="Un ou deux mots que le prochain défenseur n'aura pas le droit de prononcer. Quatre au maximum par question." /></div>
            <div className="grid grid-cols-2 gap-2">
              {[0, 1].slice(0, place).map((i) => <input key={i} className="champ" aria-label={`Mot interdit ${i + 1}`} placeholder={`Mot ${i + 1}`} maxLength={24} autoCapitalize="none" enterKeyHint="done" value={mots[i]} onChange={(x) => setMots(i === 0 ? [x.target.value, mots[1]] : [mots[0], x.target.value])} />)}
            </div>
          </div>
        )}
      </>}
      {c.mots.length > 0 && <div className="flex flex-wrap gap-2">{c.mots.map((m) => <button key={m} aria-label={`Retirer ${m}`} onClick={() => agir('croustille.mot_retirer', { mot: m })} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-rouge-c px-3 text-lg font-black text-rouge-t">{m}<X weight="bold" size={18} /></button>)}</div>}
      {e.phase === 'accueil' && <Suite e={e} nom="Première question" ton="orange" />}
      {e.phase === 'vote' && <Suite e={e} nom="Révéler" ton="bleu" />}
      {e.phase === 'revelation' && <Suite e={e} nom={c.defenses.length ? 'Défenses' : 'Question suivante'} />}
      {e.phase === 'liste' && <Suite e={e} nom="Premier nom" />}
      {e.phase === 'defense' && <Suite e={e} nom={suivant ? `Au tour de ${trouver(e.joueurs, suivant.joueur)?.prenom ?? '...'}` : 'Validé'} extra={{ mots: mots.map((m) => m.trim()).filter(Boolean) }} />}
      {e.phase === 'bilan' && <Suite e={e} nom="Question suivante" />}
      {e.phase === 'fin' && <Suite e={e} nom="Retour au lobby" />}
      {!['accueil', 'fin', 'bilan'].includes(e.phase) && <Bouton ton="blanc" onClick={() => agir('croustille.question', { etape: e.etape })}>Passer la question</Bouton>}
    </div>
  )
}

function Quiz({ e }: { e: Etat }) {
  const s = e.secrets!
  const presents = e.joueurs.filter((j) => !j.absent)
  const auteur = trouver(e.joueurs, s.auteur)
  const jouables = s.restants
  return (
    <div className="grid grid-cols-1 gap-5">
      {s.texte && e.phase !== 'accueil' && e.phase !== 'podium' && <div className="rounded-2xl bg-violet-c p-4 text-lg leading-tight font-black">{fr(s.texte)}</div>}
      {e.phase === 'accueil' && <div className="flex justify-center"><Plaque clair="#F3E3FF" couleur="#8A3FC4" className="text-lg!">{jouables} secret{jouables > 1 ? 's' : ''}</Plaque></div>}
      {e.phase === 'reponse' && <div className="flex items-center justify-between"><span className="text-4xl font-black tabular-nums">{s.repondu.length}<span className="text-2xl text-gris"> / {presents.length}</span></span><Temps e={e} /></div>}
      {auteur && ['resultat', 'barre', 'jury', 'verdict'].includes(e.phase) && <div className="flex items-center gap-3"><Avatar a={auteur.avatar} taille={64} /><span className="min-w-0 flex-1 text-2xl font-black">{auteur.prenom}</span>{(e.phase === 'barre' || e.phase === 'jury') && <Temps e={e} />}</div>}
      {e.phase === 'accueil' && <Suite e={e} nom="Premier secret" ton="violet" />}
      {e.phase === 'secret' && <Suite e={e} nom="Ouvrir les réponses" ton="violet" />}
      {e.phase === 'reponse' && <Suite e={e} nom="Révéler" ton="bleu" />}
      {e.phase === 'resultat' && auteur && !auteur.absent && <>
        <div role="group" aria-label="Temps à la barre" className="grid grid-cols-4 gap-2">{TEMPS_BARRE.map(([n, nom]) => <Bouton key={n} petit className="px-1! text-base! whitespace-nowrap normal-case!" ton={e.durees.barre === n ? 'vert' : 'blanc'} aria-pressed={e.durees.barre === n} onClick={() => agir('barre.duree', { secondes: n })}>{nom}</Bouton>)}</div>
        <Bouton ton="violet" onClick={() => agir('barre.ouvrir', { etape: e.etape })}><Gavel weight="fill" />À la barre</Bouton>
      </>}
      {e.phase === 'barre' && <Suite e={e} nom="Au jury" />}
      {e.phase === 'jury' && <Suite e={e} nom="Verdict" ton="bleu" />}
      {(e.phase === 'resultat' || e.phase === 'verdict') && <Suite e={e} nom="Classement" />}
      {(e.phase === 'barre' || e.phase === 'jury') && <Bouton ton="blanc" onClick={() => agir('barre.passer', { etape: e.etape })}>Passer</Bouton>}
      {e.phase === 'classement' && <Suite e={e} nom={s.restants > 0 ? 'Secret suivant' : 'Podium'} />}
      {e.phase === 'podium' && <Suite e={e} nom="Retour au lobby" />}
      {(e.phase === 'classement' || e.phase === 'resultat') && s.restants > 0 && <Bouton ton="blanc" onClick={() => agir('quiz.podium', { etape: e.etape })}><Trophy weight="bold" />Finir maintenant</Bouton>}
    </div>
  )
}


function GrandQuiz({ e }: P) {
  const q = e.quiz!
  const presents = e.joueurs.filter((j) => !j.absent)
  const finie = q.restantes === 0
  return (
    <div className="grid grid-cols-1 gap-5">
      {q.texte && ['question', 'reponse', 'resultat'].includes(e.phase) && <div className="rounded-2xl bg-vert-c p-4 text-lg leading-tight font-black">{fr(q.texte)}</div>}
      {e.phase === 'accueil' && (
        <div className="grid gap-2.5"><h2 className="font-black">Combien de questions ?</h2>
          <div className="grid grid-cols-4 gap-2">{longueurs(e.admin?.quiz).map((n, i, l) => <Bouton key={n} petit className="text-xl!" ton={q.nombre === n || (i === l.length - 1 && q.nombre > n) ? 'vert' : 'blanc'} aria-pressed={q.nombre === n} onClick={() => agir('gq.nombre', { nombre: n })}>{n}</Bouton>)}</div>
        </div>
      )}
      {e.phase === 'reponse' && <div className="flex items-center justify-between"><span className="text-4xl font-black tabular-nums">{q.repondu.length}<span className="text-2xl text-gris"> / {presents.length}</span></span><Temps e={e} /></div>}
      {e.phase === 'accueil' && <Suite e={e} nom="C'est parti" />}
      {e.phase === 'depart' && <Suite e={e} nom="Première question" />}
      {e.phase === 'question' && <Suite e={e} nom="Ouvrir les réponses" />}
      {e.phase === 'reponse' && <Suite e={e} nom="Révéler" ton="bleu" />}
      {e.phase === 'resultat' && <Suite e={e} nom={finie ? 'Podium' : 'Classement'} />}
      {e.phase === 'classement' && <Suite e={e} nom={q.restantes === 1 ? 'Dernière question' : 'Question suivante'} />}
      {e.phase === 'podium' && <Suite e={e} nom="Retour au lobby" />}
      {(e.phase === 'classement' || e.phase === 'resultat') && !finie && <Bouton ton="blanc" onClick={() => agir('gq.podium', { etape: e.etape })}><Trophy weight="bold" />Finir maintenant</Bouton>}
    </div>
  )
}

function Mimes({ e }: { e: Etat }) {
  const m = e.mimes!
  const mimeur = trouver(e.joueurs, m.mimeur)
  const attend = e.phase === 'resultat' && m.trouve === null
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-2 gap-3">
        {EQUIPES.map((q, i) => (
          <div key={q.nom} className="rounded-2xl p-3 text-center" style={{ background: q.clair }}>
            <div className="font-black" style={{ color: q.tranche }}>{q.nom}</div><div className="text-4xl font-black tabular-nums">{m.scores[i]}</div>
          </div>
        ))}
      </div>
      {mimeur && e.phase !== 'roue' && <div className="flex items-center gap-3"><Avatar a={mimeur.avatar} taille={60} /><span className="min-w-0 flex-1 leading-[1.1] font-black" style={{ fontSize: ajusterMots(mimeur.prenom, 100, 26) }}>{mimeur.prenom}</span>{e.phase === 'mime' && <Temps e={e} />}</div>}
      {e.phase === 'resultat' && m.mot && <div className="rounded-2xl bg-fond p-4 text-center text-2xl font-black">{m.mot}</div>}
      {e.phase === 'accueil' && <Suite e={e} nom="Former les équipes" ton="bleu" />}
      {e.phase === 'equipes' && <><Suite e={e} nom="Premier mime" ton="bleu" /><Bouton ton="blanc" onClick={() => agir('mimes.melanger', { etape: e.etape })}><Shuffle weight="bold" />Mélanger</Bouton></>}
      {e.phase === 'pret' && <Suite e={e} nom="Lancer le chrono" ton="bleu" />}
      {e.phase === 'roue' && <Suite e={e} nom="Passer la roue" ton="bleu" />}
      {(e.phase === 'mime' || attend) && <>
        <Bouton onClick={() => agir('mimes.verdict', { etape: e.etape, trouve: true })}>Trouvé</Bouton>
        <Bouton ton="rouge" onClick={() => agir('mimes.verdict', { etape: e.etape, trouve: false })}>Pas trouvé</Bouton>
      </>}
      {e.phase === 'resultat' && !attend && <>
        <Suite e={e} nom="Mime suivant" extra={{ trouve: m.trouve }} />
        <Bouton ton="blanc" onClick={() => agir('mimes.verdict', { etape: e.etape, trouve: !m.trouve })}>{m.trouve ? 'En fait, pas trouvé' : 'En fait, trouvé'}</Bouton>
        <Bouton ton="blanc" onClick={() => agir('mimes.fin', { etape: e.etape })}>Finir la partie</Bouton>
      </>}
      {(e.phase === 'pret' || e.phase === 'mime') && <Bouton ton="blanc" onClick={() => agir('mimes.fin', { etape: e.etape })}>Finir la partie</Bouton>}
      {e.phase === 'fin' && <Suite e={e} nom="Retour au lobby" />}
    </div>
  )
}

export function Telecommande({ e, a }: P) {
  const [quitter, setQuitter] = useState(false)
  const jeu = e.jeu
  const lancer = (j: Jeu) => agir('lancer', { jeu: j, etape: e.etape })
  return (
    <div className="grid grid-cols-1 gap-5">
      {jeu === 'lobby' ? (
        <>
          <div className="flex items-center gap-2"><h1 className="flex-1 text-3xl font-black">On joue à quoi ?</h1><Plaque clair="#D7FFB8" couleur="#2F6B02">{e.joueurs.filter((j) => !j.absent).length} joueurs</Plaque></div>
          <div className="grid gap-3">
            {e.ordre.filter((j) => j !== 'killer').map((j) => (
              <button key={j} onClick={() => lancer(j)} className="relief flex min-h-20 items-center gap-3 rounded-3xl px-5 text-left text-2xl font-black text-white" style={{ background: JEUX[j].couleur, ['--tranche' as string]: JEUX[j].tranche, ['--prof' as string]: '6px' }}>
                <span className="flex-1">{JEUX[j].nom}</span><CaretRight size={28} weight="bold" />
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-1">
            <h1 className="min-w-0 text-2xl font-black">{JEUX[jeu].nom}</h1><Info texte={JEUX[jeu].regles} />
            {jeu !== 'killer' && !['fin', 'podium'].includes(e.phase) && <button aria-label="Retour au lobby" onClick={() => setQuitter(true)} className="ml-auto grid size-11 place-items-center text-gris"><HouseLine size={28} weight="bold" /></button>}
          </div>
          {jeu === 'quiz' ? <GrandQuiz e={e} a={a} /> : jeu === 'croustille' ? <Croustille e={e} /> : jeu === 'secrets' ? <Quiz e={e} /> : jeu === 'mimes' ? <Mimes e={e} /> : <Bouton ton="blanc" onClick={() => agir('lobby')}><ArrowCounterClockwise weight="bold" />Retour au lobby</Bouton>}
        </>
      )}
      <Killer e={e} a={a} />
      <Feuille ouverte={quitter} fermer={() => setQuitter(false)} titre="Quitter ce jeu ?">
        <div className="grid gap-2"><Bouton ton="rouge" onClick={async () => { if ((await agir('lobby')).ok) setQuitter(false) }}><Check weight="bold" />Retour au lobby</Bouton><Bouton ton="blanc" onClick={() => setQuitter(false)}>Rester</Bouton></div>
      </Feuille>
    </div>
  )
}
