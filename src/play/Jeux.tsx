import { CheckCircle, Fire, Gavel, HandPalm, Microphone, Play as IconePlay, Prohibit, Television, XCircle } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import { appeler } from '../lib/etat'
import { ajusterMots, COTES, elus, EQUIPES, JEUX, minutes, SUSPENSE, SUSPENSE_ELU, SUSPENSE_VOTES, SUSPENSE_VERDICT, trouver, useApres, useReste, fr } from '../lib/outils'
import type { Etat, Jeu as NomJeu, Joueur, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Bouton, Entree, Info, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Genre } from '../ui/Genre'
import { ReglesTel } from '../ui/Regles'
import { MonAvatar } from './EditeurAvatar'
import { Fin, GrandQuizTel, Rang } from './GrandQuiz'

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

/** Choisir quelqu'un parmi tous les joueurs. À peu de monde, des cases plus grandes. */
function Visages({ joueurs, choix, choisir, fige }: { joueurs: Joueur[]; choix: string | null; choisir: (id: string) => void; fige?: boolean }) {
  const large = joueurs.length <= 6
  return (
    <div className={`grid content-start gap-3 pb-2 ${large ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {joueurs.map((j) => {
        const pris = choix === j.id
        return (
          <button key={j.id} disabled={fige} aria-pressed={pris} onClick={() => choisir(j.id)} className={`relief relative grid min-w-0 content-start justify-items-center gap-2.5 rounded-2xl border-2 px-1.5 py-2.5 ${pris ? 'border-bleu bg-bleu-c' : 'border-trait bg-white'}`}
            style={{ ['--tranche' as string]: pris ? '#84D8FF' : '#E5E5E5', opacity: choix && !pris ? 0.5 : 1 }}>
            <Avatar a={j.avatar} taille={large ? 88 : 74} />
            <span className="grid min-h-9 w-full place-items-center text-center leading-[1.1] font-extrabold break-words" style={{ fontSize: ajusterMots(j.prenom, large ? 136 : 88, large ? 22 : 17) }}>{j.prenom}</span>
            {pris && <CheckCircle data-pose size={28} weight="fill" className="absolute -top-2 -right-2 rounded-full bg-white text-bleu-t" />}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- Ça croustille ---------- */
function Croustille({ e, moi }: P) {
  const c = e.croustille!
  const q = c.question
  const nomme = useApres(e.debut, SUSPENSE_ELU + 500)
  const compte = useApres(e.debut, SUSPENSE_VOTES)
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
          <Visages joueurs={presents} choix={choix} choisir={choisir} />
        )}
      </div>
    )
  }

  if (q.type === 'capable' && e.phase === 'revelation') return <Elu e={e} moi={moi} nomme={nomme} />

  if (e.phase === 'revelation' && !compte) return <Calme humeur="surpris"><Titre>Regarde la télé</Titre></Calme>

  const rang = c.defenses.findIndex((d) => d.joueur === moi.id)
  const mienne = c.defenses[rang]
  if (e.phase === 'defense' && mienne?.statut === 'en_cours') return <MaDefense e={e} />
  const mots = c.mots.length > 0 && (
    <div className="flex flex-wrap justify-center gap-3">
      {c.mots.map((m) => <span key={m} className="inline-flex items-center gap-2.5 rounded-xl bg-rouge-c px-4 py-2 text-xl leading-none font-black text-rouge-t"><Prohibit weight="bold" />{m}</span>)}
    </div>
  )
  // Personne ne sait avant la roue : toute la minorité tremble, l'élu comme les autres.
  if (['revelation', 'liste'].includes(e.phase) && c.defenses.length > 0) {
    const [a, b] = c.resultat?.camps ?? []
    const petit = a && b && (a.n === b.n ? [...a.votants, ...b.votants] : (a.n < b.n ? a : b).votants)
    if (petit?.includes(moi.id)) return <Calme humeur="surpris"><Titre>{a.n === b.n ? 'Égalité' : 'Tu es en minorité'}</Titre><span className="rounded-2xl bg-orange-c px-5 py-2 text-2xl font-black text-[#8A4B00]">{petit.length === 1 ? "C'est pour toi" : `1 chance sur ${petit.length}`}</span></Calme>
  }
  if (mienne?.statut === 'fait') return <Calme humeur="content"><Titre>C'est fait</Titre>{mots}</Calme>
  if (e.phase === 'revelation' || e.phase === 'liste') {
    return <Calme humeur={c.resultat?.unanime ? 'fete' : 'malin'}><Titre>{c.resultat?.unanime ? 'Tous d\'accord' : c.defenses.length === 0 ? 'Personne n\'y passe' : 'Sauvé'}</Titre></Calme>
  }
  const actif = trouver(e.joueurs, c.defenses.find((d) => d.statut === 'en_cours')?.joueur)
  return <Calme humeur="malin">{actif && <Titre>{actif.prenom} s'explique</Titre>}{mots}</Calme>
}

/** « Qui est le plus... » : la télé d'abord, puis chacun voit qui est désigné. Personne n'a à se défendre. */
function Elu({ e, moi, nomme }: P & { nomme: boolean }) {
  const { ids, voix } = elus(e.croustille!.resultat)
  if (!voix) return <Calme humeur="dort"><Titre>Personne n'a voté</Titre></Calme>
  if (!nomme) return <Calme humeur="surpris"><Titre>Regarde la télé</Titre></Calme>
  const l = ids.map((id) => trouver(e.joueurs, id)).filter((j) => !!j)
  const pour = <span className="rounded-2xl bg-orange-c px-5 py-2.5 text-2xl leading-none font-black text-[#8A4B00] tabular-nums">{voix} voix</span>
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden px-6">
      <Neige n={12} />
      <Entree className="relative grid justify-items-center gap-6 text-center">
        <span className="flex justify-center -space-x-5">{(ids.includes(moi.id) ? l.filter((j) => j.id === moi.id) : l.slice(0, 3)).map((j) => <span key={j.id} className="rounded-full border-4 border-white"><Avatar a={j.avatar} taille={l.length > 1 && !ids.includes(moi.id) ? 112 : 170} /></span>)}</span>
        <Titre>{ids.includes(moi.id) ? (ids.length > 1 ? 'Tu es dans le lot' : "C'est toi !") : l.length > 3 ? `${l.length} ex aequo` : l.map((j) => j.prenom).join(l.length > 2 ? ', ' : ' et ')}</Titre>
        {pour}
      </Entree>
    </div>
  )
}

function MaDefense({ e }: { e: Etat }) {
  const r = useReste(e.fin, e.durees.defense)
  const c = e.croustille!
  return (
    <div className="absolute inset-0 grid content-center justify-items-center gap-6 px-5 text-center text-white" style={{ background: r === 0 ? '#C81E1E' : '#D96C00' }}>
      <Microphone size={70} weight="fill" className="pulse-doux" />
      <h1 className="text-5xl leading-tight font-black">À toi la barre</h1>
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
  const revele = useApres(e.debut, SUSPENSE + 600)

  if (e.phase === 'secret') return <Calme humeur="malin" neige={false}><Titre>À qui est ce secret ?</Titre></Calme>
  if (e.phase === 'reponse' && s.options) {
    // L'auteur du secret voit exactement le même écran que les autres : rien ne le trahit.
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <Chrono e={e} duree={e.durees.reponse} />
        <h1 className="text-center text-2xl leading-tight font-black">À qui est ce secret ?</h1>
        <Erreur t={erreur} />
        <Visages joueurs={s.options.map((id) => trouver(e.joueurs, id)).filter((j) => !!j)} choix={choix} choisir={choisir} fige={!!choix} />
      </div>
    )
  }
  // La télé garde la primeur de la révélation : le téléphone attend qu'elle ait parlé.
  if (e.phase === 'resultat' && !revele) return <Calme humeur="surpris" neige={false}><Titre>Regarde la télé</Titre></Calme>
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
        {!juste && s.auteur && <span className="rounded-2xl bg-white px-6 py-3 text-2xl leading-tight font-black">C'était {trouver(e.joueurs, s.auteur)?.prenom}</span>}
      </div>
    )
  }
  if (s.proces) return <Proces e={e} moi={moi} />
  const l = s.classement ?? []
  return e.phase === 'podium' ? <Fin e={e} moi={moi} l={l} /> : <Rang e={e} moi={moi} l={l} />
}

/** À la barre : l'accusé voit son temps, les autres ont une objection chacun, puis tout le monde juge. */
function Proces({ e, moi }: P) {
  const s = e.secrets!
  const p = s.proces!
  const accuse = trouver(e.joueurs, s.auteur)
  const r = useReste(e.fin)
  const connu = useApres(e.debut, SUSPENSE_VERDICT + 400)
  const { choix, choisir, erreur } = useChoix(s.manche, moi.jugement ?? null, (x) => appeler('jn_juger', { p_manche: s.manche, p_choix: x }))
  const [envoyee, setEnvoyee] = useState(false)
  const moiMeme = s.auteur === moi.id
  const objecter = async () => { setEnvoyee(true); navigator.vibrate?.(40); if (!(await appeler('jn_juger', { p_manche: s.manche, p_choix: 'objection' })).ok) setEnvoyee(false) }

  if (e.phase === 'barre' && moiMeme) return (
    <div className="absolute inset-0 grid content-center justify-items-center gap-6 px-5 text-center text-white" style={{ background: r === 0 ? '#C81E1E' : '#8446B5' }}>
      <Microphone size={70} weight="fill" className="pulse-doux" />
      <h1 className="text-5xl leading-tight font-black">À toi la barre</h1>
      <span className="text-[110px] leading-none font-black tabular-nums">{minutes(r)}</span>
    </div>
  )
  if (e.phase === 'barre') {
    const faite = envoyee || p.objections.includes(moi.id)
    return (
      <div className="absolute inset-0 grid content-center justify-items-center gap-9 px-6 text-center">
        {accuse && <span className="flex items-center gap-4 text-3xl font-black"><Avatar a={accuse.avatar} taille={72} />{accuse.prenom}</span>}
        <button disabled={faite} onClick={objecter} className="relief grid size-[250px] place-content-center justify-items-center gap-3 rounded-full bg-rouge-t text-white disabled:opacity-45" style={{ ['--tranche' as string]: '#8E1212', ['--prof' as string]: '12px' }}>
          <Gavel size={84} weight="fill" />
          <span className="text-[34px] leading-none font-black">{faite ? 'C\'est dit' : fr('Objection !')}</span>
        </button>
      </div>
    )
  }
  if (e.phase === 'jury') {
    if (moiMeme) return <Calme humeur="surpris" neige={false}><Titre>Le jury délibère</Titre></Calme>
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <Chrono e={e} duree={20} />
        <h1 className="text-center text-3xl leading-tight font-black">{accuse?.prenom}</h1>
        <Erreur t={erreur} />
        {([['coupable', 'Coupable', '#C81E1E', '#8E1212', Gavel], ['gracie', 'Gracié', '#377F02', '#285C01', HandPalm]] as const).map(([c, nom, fond, tranche, I]) => (
          <button key={c} aria-pressed={choix === c} onClick={() => choisir(c)} className={`relief grid min-h-[130px] flex-1 place-content-center justify-items-center gap-3 rounded-[32px] text-white transition-opacity ${choix && choix !== c ? 'opacity-40' : ''}`} style={{ background: fond, ['--tranche' as string]: tranche, ['--prof' as string]: '8px' }}>
            <I size={70} weight="fill" /><span className="text-4xl leading-none font-black">{nom}</span>
          </button>
        ))}
      </div>
    )
  }
  if (!connu) return <Calme humeur="surpris" neige={false}><Titre>Regarde la télé</Titre></Calme>
  return (
    <div className="absolute inset-0 grid content-center justify-items-center gap-6 px-6 text-center" style={{ background: p.coupable ? '#FFDFE0' : '#D7FFB8', color: p.coupable ? '#A81414' : '#2F6B02' }}>
      {accuse && <Avatar a={accuse.avatar} taille={130} />}
      <h1 className="text-5xl font-black">{p.coupable ? 'Coupable' : 'Gracié'}</h1>
      {p.peine && <span className="rounded-2xl bg-white px-6 py-4 text-2xl leading-tight font-black">{fr(p.peine)}</span>}
    </div>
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

  // La télé garde le suspense : personne ne sait qui passe avant que la roue s'arrête.
  if (e.phase === 'roue') return <Calme humeur="surpris">{E && <span className="rounded-2xl px-5 py-2 text-3xl font-black text-white" style={{ background: E.couleur }}>{E.nom}</span>}<Titre>{m.equipe === eq ? 'Et si ça tombait sur toi ?' : 'La roue tourne'}</Titre></Calme>
  const attend = e.phase === 'resultat' && m.trouve === null

  if (m.mimeur === moi.id && moi.mime) {
    return (
      <div className="flex flex-1 flex-col gap-5 p-5" style={{ background: E?.clair }}>
        {e.phase === 'mime' && <Chrono e={e} duree={e.durees.mime} />}
        <div className="grid flex-1 content-center justify-items-center gap-5 text-center">
          {m.genre ? <Genre g={m.genre} className="rounded-2xl px-5 py-2.5 text-2xl leading-none" /> : <HandPalm size={64} weight="fill" style={{ color: E?.couleur }} />}
          <h1 className={`${moi.mime.length > 34 ? 'text-4xl' : 'text-5xl'} leading-tight font-black break-words`}>{moi.mime}</h1>
          <span className={`rounded-2xl px-5 py-2.5 text-xl leading-tight font-black ${attend ? 'bg-rouge-t text-white' : 'bg-white text-gris'}`}>{attend ? 'Temps écoulé' : 'Fais-le deviner sans parler'}</span>
        </div>
        {e.phase === 'pret' && <Bouton disabled={occupe} onClick={() => { setOccupe(true); void appeler('jn_mime_demarrer').then((r) => !r.ok && setOccupe(false)) }}><IconePlay weight="fill" />Je commence</Bouton>}
      </div>
    )
  }
  return (
    <Calme humeur={e.phase === 'fin' ? 'fete' : 'content'}>
      {E && <span className="rounded-2xl px-5 py-2 text-3xl font-black text-white" style={{ background: E.couleur }}>{E.nom}</span>}
      {mimeur && (e.phase === 'pret' || e.phase === 'mime') && <><Titre>{m.equipe === eq ? `Que mime ${mimeur.prenom} ?` : `Chut, ${mimeur.prenom} mime`}</Titre><Genre g={m.genre} className="rounded-2xl px-5 py-3 text-3xl leading-none" /><span className="text-xl leading-snug font-extrabold text-gris">{m.equipe === eq ? 'Crie ta réponse' : `C'est aux ${EQUIPES[(m.equipe ?? 1) - 1].nom.replace('Les ', '')} de deviner`}</span></>}
      {attend && <Titre>Temps écoulé</Titre>}
      {e.phase === 'resultat' && m.mot && <><Titre>{m.mot}</Titre><span className="rounded-2xl px-5 py-2.5 text-xl leading-none font-black text-white" style={{ background: m.trouve ? '#377F02' : '#C81E1E' }}>{m.trouve ? 'Trouvé' : 'Pas trouvé'}</span></>}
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

function Attente({ moi }: { moi: Moi }) {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden px-6 py-6">
      <Neige n={14} />
      <Entree className="relative grid flex-1 content-center justify-items-center gap-7 text-center">
        <MonAvatar moi={moi} taille={184} />
        <h1 className="text-[34px] leading-[1.12] font-black">{moi.prenom}, tu es dedans</h1>
        <span className="inline-flex items-center gap-3 rounded-2xl bg-vert-c px-5 py-3 text-xl leading-none font-black text-[#2F6B02]"><Television size={30} weight="fill" />Regarde la télé</span>
      </Entree>
    </div>
  )
}

export function Jeu({ e, moi }: P) {
  const jeu = e.jeu
  return (
    <div className="relative flex flex-1 flex-col">
      {jeu !== 'lobby' && jeu !== 'killer' && e.phase === 'accueil' ? <Presentation jeu={jeu} />
        : jeu === 'quiz' ? <GrandQuizTel e={e} moi={moi} />
        : jeu === 'croustille' ? <Croustille e={e} moi={moi} /> : jeu === 'secrets' ? <Quiz e={e} moi={moi} /> : jeu === 'mimes' ? <Mimes e={e} moi={moi} />
        : <Attente moi={moi} />}
    </div>
  )
}
