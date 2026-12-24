import { Check, DeviceMobile, X } from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { agir } from '../admin/agir'
import { ajuster, EQUIPES, tailleCommune, trouver } from '../lib/outils'
import type { Etat } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Confettis, Congere, Entree } from '../ui/base'
import { Genre } from '../ui/Genre'
import { Pepin } from '../ui/Pepin'
import { Chiffre } from './Croustille'
import { Bougie, Corde, Rideau } from './Fetes'
import { Roue } from './Roue'
import { frais } from './Scenettes'

export function MimesTv({ e }: { e: Etat }) {
  const m = e.mimes!
  const calme = useReducedMotion()
  // Le rideau ne tombe que quand le verdict arrive sous nos yeux, pas sur une télé rechargée.
  const [vu, setVu] = useState(e.phase === 'resultat' && !frais(e.debut, 1500) ? m.trouve : null)
  const [rideau, setRideau] = useState(0)
  if (e.phase === 'resultat' && vu !== m.trouve) { setVu(m.trouve); setRideau(m.trouve && !calme ? rideau + 1 : 0) }
  const eq = m.equipe ? EQUIPES[m.equipe - 1] : null
  const j = trouver(e.joueurs, m.mimeur)

  if (e.phase === 'equipes' || e.phase === 'fin') {
    const fin = e.phase === 'fin'
    const [a, b] = m.scores
    return (
      <div className="absolute inset-0 grid grid-cols-2" data-fond="linear-gradient(90deg, #46A302 50%, #1899D6 50%)">
        {EQUIPES.map((q, i) => {
          const l = m.equipes.filter((x) => x.equipe === i + 1)
          const corps = tailleCommune(l.map((x) => trouver(e.joueurs, x.id)?.prenom), l.length > 8 ? 168 : 235, l.length > 8 ? 34 : 42)
          const gagne = fin && (i ? b > a : a > b)
          return (
            <div key={q.nom} className={`relative flex flex-col items-center gap-9 pt-16 ${gagne ? 'reflet' : ''}`} style={{ background: q.couleur, opacity: fin && !gagne && a !== b ? 0.55 : 1 }}>
              <h1 className="text-[100px] leading-none font-black text-white">{q.nom}</h1>
              {fin && <span className="rounded-[40px] bg-white px-16 py-4 text-[170px] leading-none font-black tabular-nums" style={{ color: q.couleur }}>{m.scores[i]}</span>}
              <div className="flex flex-wrap justify-center gap-y-7 px-14">
                {l.map(({ id }, k) => {
                  const x = trouver(e.joueurs, id)
                  const t = l.length > 8 ? (fin ? 88 : 108) : fin ? 124 : 160
                  return x && <Entree key={id} i={k * 2 + i} y={50} className="grid content-start justify-items-center gap-4" style={{ width: l.length > 8 ? 200 : 270 }}><Avatar a={x.avatar} taille={t} /><span className="text-center leading-[1.05] font-black text-white" style={{ fontSize: corps }}>{x.prenom}</span></Entree>
                })}
              </div>
              <Congere hauteur={70} bords={i ? 'd' : 'g'} />
            </div>
          )
        })}
        {!fin && <span className="combo absolute bottom-20 left-1/2 -translate-x-1/2 text-[190px] leading-none">VS</span>}
        {fin && a === b && <span className="combo absolute bottom-10 left-1/2 -translate-x-1/2 text-[120px] leading-none whitespace-nowrap">Égalité</span>}
        {fin && a === b && a > 0 && <Corde debut={e.debut} delai={1300} />}
        {fin && <Confettis n={220} />}
      </div>
    )
  }

  if (e.phase === 'roue') return <Roue e={e} />
  // Le chrono n'est qu'une indication : c'est l'hôte qui dit si c'est trouvé, et le mot reste caché jusque-là.
  const attend = e.phase === 'resultat' && m.trouve === null
  const verdict = (trouve: boolean) => () => void agir('mimes.verdict', { etape: e.etape, trouve })

  const score = (
    <div className="flex shrink-0 gap-4">
      {EQUIPES.map((q, i) => <span key={q.nom} className="rounded-2xl px-7 py-3 text-[40px] leading-none font-black text-white tabular-nums" style={{ background: q.couleur, boxShadow: `0 6px 0 ${q.tranche}` }}>{q.nom.replace('Les ', '')} {m.scores[i]}</span>)}
    </div>
  )
  if (e.phase === 'resultat' && m.trouve) return (
    <div className="absolute inset-0" style={{ background: eq?.clair }}>
      <Rideau key={rideau} joue={rideau > 0}>
        <div className="absolute inset-x-14 top-12 flex justify-end">{score}</div>
        <div className="absolute inset-x-0 top-[150px] bottom-0 grid place-content-center justify-items-center gap-9">
          {j ? <span data-pose className="salue block rounded-full border-[12px] border-white" style={{ animationDelay: '1.5s' }}><Avatar a={j.avatar} taille={320} /></span> : <Pepin humeur="fete" taille={300} />}
          <h1 className="max-w-[1500px] text-center text-[120px] leading-[1.02] font-black">{m.mot}</h1>
          {eq && <span className="rounded-3xl px-12 py-4 text-[54px] leading-tight font-black text-white" data-verdict style={{ background: eq.couleur }}>{`Un point pour ${eq.nom.replace('Les', 'les')}`}</span>}
        </div>
        <Confettis n={120} cle={m.tour ?? 0} />
      </Rideau>
    </div>
  )
  return (
    <div className="absolute inset-0" style={{ background: eq?.clair }}>
      <div className="absolute inset-x-14 top-12 flex items-center justify-between gap-10">
        {e.phase === 'mime' ? <><BarreTemps fin={e.fin} duree={e.durees.mime} hauteur={52} /><Chiffre fin={e.fin} max={e.durees.mime} /></> : <span />}
        {score}
      </div>
      <div className="absolute inset-x-0 top-[150px] bottom-0 grid place-content-center justify-items-center gap-8">
        {attend ? (
          <Entree className="grid justify-items-center gap-10">
            <span className="flex items-center gap-10"><Bougie s={0} taille={76} /><span className="rounded-3xl bg-rouge-t px-12 py-4 text-[54px] leading-tight font-black text-white">Temps écoulé</span></span>
            {j && <Avatar a={j.avatar} taille={270} />}
            <h1 className="text-[130px] leading-none font-black">Alors, trouvé ?</h1>
            {e.est_admin && (
              <div className="flex gap-12 pt-2">
                <button onClick={verdict(false)} className="relief flex h-[170px] w-[560px] items-center justify-center gap-6 rounded-[44px] bg-rouge-f text-[66px] font-black text-white" style={{ ['--tranche' as string]: '#A81414', ['--prof' as string]: '14px' }}><X size={84} weight="bold" />Pas trouvé</button>
                <button onClick={verdict(true)} className="relief flex h-[170px] w-[560px] items-center justify-center gap-6 rounded-[44px] bg-vert-f text-[66px] font-black text-white" style={{ ['--tranche' as string]: '#377F02', ['--prof' as string]: '14px' }}><Check size={84} weight="bold" />Trouvé</button>
              </div>
            )}
          </Entree>
        ) : e.phase === 'resultat' ? (
          <>
            <Pepin humeur="surpris" taille={300} />
            <h1 className="max-w-[1600px] text-center text-[130px] leading-[1.02] font-black">{m.mot}</h1>
            {eq && <span className="rounded-3xl px-12 py-4 text-[54px] leading-tight font-black text-white" data-verdict style={{ background: '#C81E1E' }}>Pas trouvé</span>}
          </>
        ) : (
          <>
            {j && <Avatar a={j.avatar} taille={e.phase === 'mime' ? 440 : 340} />}
            <h1 className="text-center leading-none font-black" style={{ fontSize: ajuster(j?.prenom, 1700, 190) }}>{j?.prenom}</h1>
            <div className="flex items-center justify-center gap-8 pt-2">
              <Genre g={m.genre} className="rounded-3xl px-12 py-5 text-[68px] leading-tight" />
              {eq && <span className="rounded-3xl px-12 py-5 text-[54px] leading-[85px] font-black text-white" style={{ background: eq.couleur }}>{e.phase === 'mime' ? `${eq.nom}, devinez !` : `${eq.nom} vont deviner`}</span>}
            </div>
            {e.phase === 'pret' && <span className="flex items-center gap-4 text-[42px] leading-tight font-black" style={{ color: eq?.tranche }}><DeviceMobile size={56} weight="fill" />Ton mot est sur ton téléphone</span>}
          </>
        )}
      </div>
    </div>
  )
}
