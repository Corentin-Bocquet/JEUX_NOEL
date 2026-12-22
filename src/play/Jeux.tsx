import { CheckCircle, Fire, HandPalm, LockSimple, Microphone, Play as IconePlay, Prohibit, Television, XCircle } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import { appeler } from '../lib/etat'
import { ajusterMots, COTES, EQUIPES, FORMES, JEUX, monCode, trouver, useReste, fr } from '../lib/outils'
import type { Etat, Jeu as NomJeu, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Bouton, Entree, Forme, Info, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { ReglesTel } from '../ui/Regles'
import { GrandQuizTel } from './GrandQuiz'

type P = { e: Etat; moi: Moi }

export function Calme({ children, humeur = 'content', neige = true }: { children?: ReactNode; humeur?: Parameters<typeof Pepin>[0]['humeur']; neige?: boolean }) {
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden px-6">
      {neige && <Neige n={12} />}
      <Entree className="relative grid justify-items-center gap-6 text-center">
        <Pepin humeur={humeur} taille={Math.min(190, Math.round(innerHeight * 0.225))} />
        {children}
      </Entree>
    </div>
  )
}

export const Titre = ({ children }: { children: ReactNode }) => <h1 className="text-3xl leading-tight font-black">{children}</h1>

/** Garde le dernier choix à l'écran sans attendre l'aller-retour serveur. */
export function useChoix(manche: number | null | undefined, serveur: string | null, envoyer: (c: string) => ReturnType<typeof appeler>) {
  const [local, setLocal] = useState<string | null>(null)
  const [erreur, setErreur] = useState('')
  useEffect(() => { setLocal(null); setErreur('') }, [manche])
  const choisir = async (c: string) => {
    navigator.vibrate?.(12)
    setLocal(c)
    setErreur('')
    const r = await envoyer(c)
    if (!r.ok) { setLocal(null); setErreur(r.erreur ?? '') }
  }
  return { choix: local ?? serveur, choisir, erreur }
}

export function Chrono({ e, duree }: { e: Etat; duree: number }) {
  const r = useReste(e.fin, duree)
  return (
    <div className="flex items-center gap-3">
      <BarreTemps fin={e.fin} duree={duree} hauteur={20} />
      <span className={`w-10 text-right text-2xl font-black tabular-nums ${r <= 5 ? 'text-rouge-t' : ''}`}>{r}</span>
    </div>
  )
}

export const Erreur = ({ t }: { t: string }) => (t ? <p role="alert" className="text-center font-extrabold text-rouge-t">{t}</p> : null)

/* ---------- Ça croustille ---------- */
function Croustille({ e, moi }: P) {
  const c = e.croustille!
  const q = c.question
  const { choix, choisir, erreur } = useChoix(c.manche, moi.vote, (x) => appeler('jn_voter', { p_manche: c.manche, p_choix: x }))

  if (!q) return <Calme humeur="malin"><Titre>{JEUX.croustille.nom}</Titre></Calme>
  if (e.phase === 'fin') return <Calme humeur="fete"><Titre>C'est fini</Titre></Calme>

  if (e.phase === 'vote') {
    const presents = e.joueurs.filter((j) => !j.absent)
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <Chrono e={e} duree={e.durees.vote} />
        <h1 className="text-center text-2xl leading-tight font-black">{q.type === 'prefere' ? 'Tu préfères' : fr(q.texte)}</h1>
        <Erreur t={erreur} />
        {q.type === 'prefere' ? (
          <div className="grid flex-1 grid-rows-2 gap-4">
            {(['A', 'B'] as const).map((k) => {
              const pris = choix === k
              const { c: f, t } = COTES[k === 'A' ? 0 : 1]
              return (
                <button key={k} aria-pressed={pris} onClick={() => choisir(k)} className="relief relative grid place-items-center rounded-3xl p-5 text-center text-2xl leading-tight font-black text-white"
                  style={{ background: f, ['--tranche' as string]: t, ['--prof' as string]: '7px', opacity: choix && !pris ? 0.45 : 1, transition: 'opacity 180ms, transform 100ms, box-shadow 100ms' }}>
                  <span>{k === 'A' ? q.a : q.b}</span>
                  {pris && <CheckCircle data-pose size={38} weight="fill" className="absolute -top-3 -right-1 rounded-full bg-white text-vert-f" />}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="grid grid-cols-3 content-start gap-3 pb-2">
            {presents.map((j) => {
              const pris = choix === j.id
              return (
                <button key={j.id} aria-pressed={pris} onClick={() => choisir(j.id)} className={`relief relative grid min-w-0 content-start justify-items-center gap-2.5 rounded-2xl border-2 px-1.5 py-2.5 ${pris ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`}
                  style={{ ['--tranche' as string]: pris ? '#84D8FF' : '#E5E5E5', opacity: choix && !pris ? 0.6 : 1 }}>
                  <Avatar a={j.avatar} taille={74} />
                  <span className="grid min-h-9 w-full place-items-center text-center leading-[1.1] font-extrabold break-words" style={{ fontSize: ajusterMots(j.prenom, 88, 17) }}>{j.prenom}</span>
                  {pris && <CheckCircle data-pose size={28} weight="fill" className="absolute -top-2 -right-2 rounded-full bg-white text-bleu-t" />}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const rang = c.defenses.findIndex((d) => d.joueur === moi.id)
  const mienne = c.defenses[rang]
  if (e.phase === 'defense' && mienne?.statut === 'en_cours') return <MaDefense e={e} />
  const mots = c.mots.length > 0 && (
    <div className="flex flex-wrap justify-center gap-3">
      {c.mots.map((m) => <span key={m} className="inline-flex items-center gap-2.5 rounded-xl bg-rouge-c px-4 py-2 text-xl leading-none font-black text-rouge-t"><Prohibit weight="bold" />{m}</span>)}
    </div>
  )
  if (mienne?.statut === 'attente') {
    const avant = c.defenses.slice(0, rang).filter((d) => d.statut !== 'fait').length
    return <Calme humeur="surpris"><Titre>Prépare ta défense</Titre><span className="rounded-2xl bg-orange-c px-5 py-2 text-2xl font-black text-[#8A4B00]">{avant === 0 ? 'Tu es le prochain nom' : `Encore ${avant} avant toi`}</span>{mots}</Calme>
  }
  if (mienne?.statut === 'fait') return <Calme humeur="content"><Titre>C'est fait</Titre>{mots}</Calme>
  if (e.phase === 'revelation' || e.phase === 'liste') {
    return <Calme humeur={c.resultat?.unanime ? 'fete' : 'malin'}><Titre>{c.resultat?.unanime ? 'Tous d\'accord' : c.defenses.length === 0 ? 'Personne n\'y passe' : 'Sauvé'}</Titre></Calme>
  }
  const actif = trouver(e.joueurs, c.defenses.find((d) => d.statut === 'en_cours')?.joueur)
  return <Calme humeur="malin">{actif && <Titre>{actif.prenom} se défend</Titre>}{mots}</Calme>
}

function MaDefense({ e }: { e: Etat }) {
  const r = useReste(e.fin, e.durees.defense)
  const c = e.croustille!
  return (
    <div className="absolute inset-0 grid content-center justify-items-center gap-6 px-5 text-center text-white" style={{ background: r === 0 ? '#C81E1E' : '#D96C00' }}>
      <Microphone size={70} weight="fill" className="pulse-doux" />
      <h1 className="text-5xl font-black">À toi</h1>
      <span className="text-[120px] leading-none font-black tabular-nums">{r}</span>
      {c.mots.length > 0 && <div className="flex flex-wrap justify-center gap-3">{c.mots.map((m) => <span key={m} className="inline-flex items-center gap-2.5 rounded-xl bg-white px-4 py-2.5 text-2xl leading-none font-black text-rouge-t"><Prohibit weight="bold" />{m}</span>)}</div>}
    </div>
  )
}

/* ---------- Quiz ---------- */
function Quiz({ e, moi }: P) {
  const s = e.secrets!
  const { choix, choisir, erreur } = useChoix(s.manche, moi.reponse?.choix ?? null, (x) => appeler('jn_repondre', { p_manche: s.manche, p_choix: x }))
  const ligne = s.classement?.find((l) => l.id === moi.id)
  const rang = s.classement ? s.classement.findIndex((l) => l.id === moi.id) + 1 : 0

  if (e.phase === 'secret') return <Calme humeur="malin" neige={false}><Titre>À qui est ce secret ?</Titre></Calme>
  if (e.phase === 'reponse' && s.options) {
    // L'auteur du secret voit exactement le même écran que les autres : rien ne le trahit.
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <Chrono e={e} duree={e.durees.reponse} />
        <Erreur t={erreur} />
        <div className="grid flex-1 grid-cols-2 grid-rows-2 gap-3">
          {s.options.map((id, i) => {
            const j = trouver(e.joueurs, id)
            const pris = choix === id
            return (
              <button key={id} disabled={!!choix} aria-pressed={pris} onClick={() => choisir(id)} className="relief relative grid min-w-0 content-center justify-items-center gap-4 rounded-3xl p-3 text-white"
                style={{ background: FORMES[i].couleur, ['--tranche' as string]: FORMES[i].tranche, ['--prof' as string]: '7px', opacity: choix && !pris ? 0.3 : 1, transition: 'opacity 180ms, transform 100ms, box-shadow 100ms' }}>
                <Forme i={i} taille={64} />
                <span className="w-full text-center leading-[1.1] font-black break-words" style={{ fontSize: ajusterMots(j?.prenom, 128, 26) }}>{j?.prenom}</span>
                {pris && <CheckCircle data-pose size={34} weight="fill" className="absolute top-3 right-3" />}
              </button>
            )
          })}
        </div>
      </div>
    )
  }
  if (e.phase === 'resultat') {
    const auteur = s.auteur === moi.id
    if (auteur) return <Calme humeur="fete" neige={false}><Titre>C'était toi</Titre></Calme>
    const juste = !!moi.reponse?.juste
    return (
      <div className="absolute inset-0 grid content-center justify-items-center gap-5 px-6 text-center" style={{ background: juste ? '#D7FFB8' : '#FFDFE0', color: juste ? '#2F6B02' : '#A81414' }}>
        {juste ? <CheckCircle size={120} weight="fill" /> : <XCircle size={120} weight="fill" />}
        <h1 className="text-4xl font-black">{juste ? 'Bien vu' : moi.reponse ? 'Raté' : 'Trop tard'}</h1>
        {juste && <span className="text-6xl font-black tabular-nums">+{moi.reponse?.points}</span>}
        {juste && (ligne?.serie ?? 0) >= 2 && <span className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2 text-xl font-black text-[#A85500]"><Fire weight="fill" size={28} />{ligne!.serie} d'affilée</span>}
        {!juste && s.auteur && <span className="text-2xl font-black">{trouver(e.joueurs, s.auteur)?.prenom}</span>}
      </div>
    )
  }
  return (
    <Calme humeur={rang === 1 ? 'fete' : 'content'}>
      {rang > 0 && ligne ? <><span className="text-7xl font-black">{rang}<sup className="text-3xl">{rang === 1 ? 'er' : 'e'}</sup></span><span className="rounded-2xl bg-violet-c px-5 py-2 text-2xl font-black text-violet-t tabular-nums">{ligne.total} pts</span></> : <Titre>{e.phase === 'podium' ? 'C\'est fini' : JEUX.secrets.nom}</Titre>}
    </Calme>
  )
}

/* ---------- Mimes ---------- */
function Mimes({ e, moi }: P) {
  const m = e.mimes!
  const eq = m.equipes.find((x) => x.id === moi.id)?.equipe
  const E = eq ? EQUIPES[eq - 1] : null
  const mimeur = trouver(e.joueurs, m.mimeur)
  const [occupe, setOccupe] = useState(false)
  useEffect(() => setOccupe(false), [e.etape])

  if (m.mimeur === moi.id && moi.mime && (e.phase === 'pret' || e.phase === 'mime')) {
    return (
      <div className="flex flex-1 flex-col gap-5 p-5" style={{ background: E?.clair }}>
        {e.phase === 'mime' && <Chrono e={e} duree={e.durees.mime} />}
        <div className="grid flex-1 content-center justify-items-center gap-5 text-center">
          <HandPalm size={64} weight="fill" style={{ color: E?.couleur }} />
          <h1 className="text-5xl leading-tight font-black break-words">{moi.mime}</h1>
        </div>
        {e.phase === 'pret' && <Bouton disabled={occupe} onClick={() => { setOccupe(true); void appeler('jn_mime_demarrer').then((r) => !r.ok && setOccupe(false)) }}><IconePlay weight="fill" />Je commence</Bouton>}
      </div>
    )
  }
  return (
    <Calme humeur={e.phase === 'fin' ? 'fete' : 'content'}>
      {E && <span className="rounded-2xl px-5 py-2 text-3xl font-black text-white" style={{ background: E.couleur }}>{E.nom}</span>}
      {mimeur && (e.phase === 'pret' || e.phase === 'mime') && <Titre>{m.equipe === eq ? `Devine ${mimeur.prenom}` : `${mimeur.prenom} mime`}</Titre>}
      {e.phase === 'resultat' && m.mot && <Titre>{m.mot}</Titre>}
      {!E && !mimeur && <Titre>{JEUX.mimes.nom}</Titre>}
    </Calme>
  )
}

/** Avant chaque jeu : les règles en trois images, les mêmes que sur la télé. */
function Presentation({ jeu }: { jeu: NomJeu }) {
  const j = JEUX[jeu]
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 px-6 py-5 text-white" style={{ background: j.couleur }}>
        <h1 className="flex-1 text-[30px] leading-tight font-black">{j.nom}</h1><Info texte={j.regles} clair taille={30} />
      </div>
      <div className="grid flex-1 content-center px-5 py-6"><ReglesTel jeu={jeu} /></div>
    </div>
  )
}

function Attente({ moi, versMoi }: { moi: Moi; versMoi: () => void }) {
  const code = monCode()
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden px-6 py-6">
      <Neige n={14} />
      <Entree className="relative grid flex-1 content-center justify-items-center gap-7 text-center">
        <Avatar a={moi.avatar} taille={184} />
        <h1 className="text-[34px] leading-[1.12] font-black">{moi.prenom}, tu es dedans</h1>
        <span className="inline-flex items-center gap-3 rounded-2xl bg-vert-c px-5 py-3 text-xl leading-none font-black text-[#2F6B02]"><Television size={30} weight="fill" />Regarde la télé</span>
        {code && <span className="text-lg font-extrabold text-gris">Ton code : <b className="text-2xl font-black text-encre tabular-nums">{code}</b></span>}
      </Entree>
      {moi.secrets.length === 0 && <Bouton ton="violet" className="relative" onClick={versMoi}><LockSimple size={24} weight="fill" />Écrire un secret</Bouton>}
    </div>
  )
}

export function Jeu({ e, moi, versMoi }: P & { versMoi: () => void }) {
  const jeu = e.jeu
  return (
    <div className="relative flex flex-1 flex-col">
      {jeu !== 'lobby' && jeu !== 'killer' && e.phase === 'accueil' ? <Presentation jeu={jeu} />
        : jeu === 'quiz' ? <GrandQuizTel e={e} moi={moi} />
        : jeu === 'croustille' ? <Croustille e={e} moi={moi} /> : jeu === 'secrets' ? <Quiz e={e} moi={moi} /> : jeu === 'mimes' ? <Mimes e={e} moi={moi} />
        : <Attente moi={moi} versMoi={versMoi} />}
    </div>
  )
}
