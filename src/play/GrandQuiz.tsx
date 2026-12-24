import { CheckCircle, Fire, Medal, Minus, Plus, Star, XCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { appeler } from '../lib/etat'
import { FORMES, trouver, fr } from '../lib/outils'
import type { Etat, LigneScore, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Confettis, Entree, Forme } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Vignette } from '../ui/Vignette'
import { Calme, Chrono, Erreur, Titre, useChoix } from './Jeux'

export const rangDe = (n: number) => (n === 1 ? '1er' : `${n}e`)
const forme = (type: string | null, i: number) => (type === 'vraifaux' ? (i ? 1 : 3) : i)

export function GrandQuizTel({ e, moi }: { e: Etat; moi: Moi }) {
  const q = e.quiz!
  const { choix, choisir, erreur } = useChoix(q.manche, moi.quiz ? String(moi.quiz.choix) : null, (x) => appeler('jn_quiz_repondre', { p_manche: q.manche, p_choix: Number(x) }))

  // Sur un petit téléphone, les textes longs doivent tenir au-dessus de la barre du bas.
  const long = (q.texte?.length ?? 0) > 80
  const bavard = !!q.options?.some((o) => o.length > 30)

  if (e.phase === 'depart') return <Calme humeur="fete"><Titre>Prêt ?</Titre></Calme>
  if (e.phase === 'question') {
    return (
      <Entree className="flex flex-1 flex-col items-center justify-center px-6 text-center" style={{ gap: long ? 20 : 32 }}>
        {q.double && <span className="inline-flex items-center gap-2 rounded-2xl bg-or px-5 py-2.5 text-xl font-black"><Star weight="fill" size={26} />Points doublés</span>}
        <h1 className="leading-[1.15] font-black" style={{ fontSize: long ? 26 : 34 }}>{fr(q.texte)}</h1>
        {q.image ? <Vignette nom={q.image} taille={long ? 150 : 190} tranche="#E5E5E5" /> : <Pepin humeur="malin" taille={130} />}
      </Entree>
    )
  }
  if (e.phase === 'reponse') {
    return (
      <div className="flex flex-1 flex-col gap-4 p-4">
        <Chrono e={e} duree={e.durees.reponse} />
        <h1 className="text-center leading-[1.2] font-black" style={{ fontSize: long ? 19 : 22 }}>{fr(q.texte)}</h1>
        <Erreur t={erreur} />
        {q.type === 'curseur' ? <Curseur key={q.manche} e={e} choix={choix} choisir={choisir} /> : (
          <div className={`grid flex-1 gap-3.5 ${q.type === 'vraifaux' ? 'grid-rows-2' : 'grid-cols-2 grid-rows-2'}`}>
            {q.options?.map((o, i) => {
              const f = FORMES[forme(q.type, i)]
              const pris = choix === String(i)
              return (
                <button key={i} disabled={!!choix} aria-pressed={pris} onClick={() => choisir(String(i))} className="relief relative grid min-w-0 content-center justify-items-center rounded-3xl p-3 text-white"
                  style={{ gap: bavard ? 6 : 12, background: f.couleur, ['--tranche' as string]: f.tranche, ['--prof' as string]: '7px', opacity: choix && !pris ? 0.28 : 1, transition: 'opacity 180ms, transform 100ms, box-shadow 100ms' }}>
                  <Forme i={forme(q.type, i)} taille={q.type === 'vraifaux' ? 72 : bavard ? 28 : 48} />
                  <span className="w-full text-center leading-[1.12] font-black" style={{ fontSize: q.type === 'vraifaux' ? 44 : bavard ? 'clamp(17px, 2.6dvh, 23px)' : Math.max(...o.split(' ').map((m) => m.length)) > 10 ? 20 : o.length > 18 ? 21 : 25 }}>{o}</span>
                  {pris && <CheckCircle size={36} weight="fill" className="absolute top-2.5 right-2.5" data-pose />}
                </button>
              )
            })}
          </div>
        )}
      </div>
    )
  }
  if (e.phase === 'resultat') return <Resultat e={e} moi={moi} />
  const l = q.classement ?? []
  if (e.phase === 'podium') return <Fin e={e} moi={moi} l={l} />
  return <Rang l={l} moi={moi} e={e} />
}

function Curseur({ e, choix, choisir }: { e: Etat; choix: string | null; choisir: (c: string) => void }) {
  const q = e.quiz!
  const [mini, maxi] = [q.mini ?? 0, q.maxi ?? 100]
  const [v, setV] = useState(Math.round((mini + maxi) / 2))
  const val = choix !== null ? Number(choix) : v
  const bouger = (d: number) => { navigator.vibrate?.(8); setV((x) => Math.min(maxi, Math.max(mini, x + d))) }
  const rond = 'relief grid size-[68px] shrink-0 place-items-center rounded-2xl border-2 border-trait bg-white text-encre disabled:opacity-30'
  return (
    <div className="flex flex-1 flex-col justify-between gap-6">
      <div className="grid flex-1 content-center gap-9">
        <div className="flex items-center justify-between gap-2">
          <button aria-label="Moins" className={rond} disabled={!!choix} onClick={() => bouger(-1)}><Minus size={34} weight="bold" /></button>
          <span className="grid min-w-0 justify-items-center"><span className="text-[68px] leading-none font-black tabular-nums">{val}</span>{q.unite && <span className="mt-2 text-2xl leading-none font-black text-gris">{q.unite}</span>}</span>
          <button aria-label="Plus" className={rond} disabled={!!choix} onClick={() => bouger(1)}><Plus size={34} weight="bold" /></button>
        </div>
        <div className="grid gap-1 px-1">
          <input type="range" aria-label="Ma réponse" className="curseur" min={mini} max={maxi} value={val} disabled={!!choix} onChange={(x) => setV(Number(x.target.value))} />
          <div className="flex justify-between text-xl font-black text-gris tabular-nums"><span>{mini}</span><span>{maxi}</span></div>
        </div>
      </div>
      <Bouton className="min-h-[72px]! text-[22px]!" disabled={!!choix} onClick={() => choisir(String(v))}>{choix ? <><CheckCircle weight="fill" size={28} />Envoyé</> : 'Valider'}</Bouton>
    </div>
  )
}

function Resultat({ e, moi }: { e: Etat; moi: Moi }) {
  const q = e.quiz!
  const r = moi.quiz
  const l = q.classement ?? []
  const i = l.findIndex((x) => x.id === moi.id)
  const serie = l[i]?.serie ?? 0
  const juste = !!r?.juste
  const curseur = q.type === 'curseur'
  const pile = curseur && r?.choix === q.bonne
  const bonne = q.bonne === null ? '' : curseur ? `${q.bonne}${q.unite ? ` ${q.unite}` : ''}` : q.options?.[q.bonne] ?? ''
  const points = r?.points ?? 0
  return (
    <div className="absolute inset-0 grid content-center justify-items-center gap-6 px-6 text-center" style={{ background: juste ? '#D7FFB8' : '#FFDFE0', color: juste ? '#2F6B02' : '#A81414' }}>
      {juste ? <CheckCircle size={124} weight="fill" /> : <XCircle size={124} weight="fill" />}
      <h1 className="text-[42px] leading-none font-black">{!r ? 'Trop tard' : pile ? 'Pile dessus' : juste ? (curseur ? 'Tout près' : 'Bien vu') : curseur ? 'Trop loin' : 'Raté'}</h1>
      {points > 0 && <span className="text-[64px] leading-none font-black tabular-nums">+{points}</span>}
      {(!juste || curseur) && <span className="rounded-2xl bg-white px-6 py-3 text-2xl leading-tight font-black">Réponse : {bonne}</span>}
      {juste && serie >= 2 && <span className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-2xl leading-none font-black text-[#A85500]"><Fire weight="fill" size={30} />{serie} d'affilée</span>}
    </div>
  )
}

export function Rang({ e, l, moi }: { e: Etat; l: LigneScore[]; moi: Moi }) {
  const i = l.findIndex((x) => x.id === moi.id)
  if (i < 0) return <Calme humeur="content"><Titre>Tu joues dès la prochaine</Titre></Calme>
  const devant = l[i - 1]
  const j = trouver(e.joueurs, devant?.id)
  return (
    <Calme humeur={i === 0 ? 'fete' : 'content'}>
      <span className="text-[84px] leading-none font-black">{rangDe(i + 1)}</span>
      <span className="rounded-2xl bg-vert-c px-6 py-3 text-3xl leading-none font-black text-[#2F6B02] tabular-nums">{l[i].total} pts</span>
      {j && <span className="flex items-center gap-3 text-xl font-black text-gris"><Avatar a={j.avatar} taille={48} />{devant.total === l[i].total ? `À égalité avec ${j.prenom}` : `${devant.total - l[i].total} pts derrière ${j.prenom}`}</span>}
    </Calme>
  )
}

const METAUX = ['#D89B00', '#8494A3', '#B8722F']
export function Fin({ e, l, moi }: { e: Etat; l: LigneScore[]; moi: Moi }) {
  // La télé dévoile le podium marche par marche : le téléphone ne vend pas la mèche.
  const [pret, setPret] = useState(false)
  useEffect(() => { const t = setTimeout(() => setPret(true), 3600); return () => clearTimeout(t) }, [])
  const i = l.findIndex((x) => x.id === moi.id)
  if (!pret || i < 0) return <Calme humeur="surpris"><Titre>Le podium</Titre></Calme>
  return (
    <>
      <Calme humeur={i < 3 ? 'fete' : 'content'}>
        {i < 3 && <Medal size={92} weight="fill" style={{ color: METAUX[i] }} />}
        <span className="text-[84px] leading-none font-black">{rangDe(i + 1)}</span>
        <span className="text-2xl font-black text-gris tabular-nums">sur {l.length}</span>
        <span className="rounded-2xl bg-vert-c px-6 py-3 text-3xl leading-none font-black text-[#2F6B02] tabular-nums">{l[i].total} pts</span>
      </Calme>
      {i < 3 && <Confettis n={90} cle={e.etape} />}
    </>
  )
}
