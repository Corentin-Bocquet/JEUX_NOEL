import { Crosshair, Eye, Skull, Trophy } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { appeler } from '../lib/etat'
import { JEUX, mission, trouver } from '../lib/outils'
import type { Etat, Moi } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Bouton, Feuille, Info } from '../ui/base'
import { Boule } from '../ui/Boule'
import { Pepin } from '../ui/Pepin'
import { ReglesTel } from '../ui/Regles'

type P = { e: Etat; moi: Moi }

function Carte({ e, moi }: P) {
  const [vue, setVue] = useState(false)
  const k = moi.killer!
  const cible = trouver(e.joueurs, k.cible)
  const cacher = () => setVue(false)
  // Une longue mission prend la place du visage, pour rester entière dans la carte.
  const longue = (k.mission?.length ?? 0) > 95
  // Si l'appli passe en arrière-plan doigt posé, la carte se retourne toute seule.
  useEffect(() => {
    document.addEventListener('visibilitychange', cacher)
    window.addEventListener('blur', cacher)
    return () => { document.removeEventListener('visibilitychange', cacher); window.removeEventListener('blur', cacher) }
  }, [])
  return (
    <div role="button" tabIndex={0} aria-label="Maintenir pour voir ma carte" className="relative min-h-[380px] w-full rounded-[28px] select-none" style={{ touchAction: 'none', WebkitTouchCallout: 'none' }}
      onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); setVue(true) }} onPointerUp={cacher} onPointerCancel={cacher} onLostPointerCapture={cacher} onContextMenu={(ev) => ev.preventDefault()}
      onKeyDown={(ev) => ev.key === ' ' && setVue(true)} onKeyUp={cacher} onBlur={cacher}>
      {/* Le recto n'existe dans la page que doigt posé. */}
      {vue && cible ? (
        <div className={`absolute inset-0 grid content-center justify-items-center ${longue ? 'gap-1.5' : 'gap-3'} rounded-[28px] border-4 border-rouge bg-white p-5 text-center`} data-carte="recto">
          <span className="text-xl leading-none font-black text-gris">Ta cible</span>
          <Avatar a={cible.avatar} taille={longue ? 76 : 120} />
          <span data-cible className={`font-black ${longue ? 'text-3xl' : 'text-4xl'}`}>{cible.prenom}</span>
          <span data-mission className={`leading-tight font-black text-rouge-t first-letter:uppercase inline-block ${longue ? 'mt-1 text-xl' : 'mt-2 text-2xl'}`} style={{ textWrap: 'balance' }}>{mission(k.mission, cible.prenom)}</span>
        </div>
      ) : (
        <div className="absolute inset-0 grid content-center justify-items-center gap-5 rounded-[28px] bg-[#C81E1E] text-white" style={{ boxShadow: '0 8px 0 #971212' }} data-carte="verso">
          <Crosshair size={130} weight="bold" />
          <span className="inline-flex items-center gap-2 rounded-2xl bg-white/20 px-5 py-2 text-xl font-black"><Eye weight="fill" size={26} />Maintiens</span>
        </div>
      )}
    </div>
  )
}

export function CarteKiller({ e, moi }: P) {
  const [sure, setSure] = useState(false)
  const [erreur, setErreur] = useState('')
  const k = e.killer
  const m = moi.killer
  const vivants = k?.joueurs.filter((j) => j.vivant).length ?? 0
  const entete = (
    <div className="flex items-center gap-1">
      <h1 className="text-3xl font-black">{JEUX.killer.nom}</h1><Info texte={JEUX.killer.regles} />
      {k?.statut === 'en_cours' && <span className="ml-auto rounded-xl bg-rouge-c px-3 py-1 text-lg font-black text-rouge-t">{vivants} en jeu</span>}
    </div>
  )
  if (!k || !m) return <div className="p-5">{entete}{k?.statut === 'en_cours'
    ? <div className="grid place-items-center gap-6 pt-24"><Pepin humeur="dort" taille={180} /><span className="text-2xl font-black text-gris">La chasse est déjà lancée</span></div>
    : <div className="grid gap-6 pt-7"><ReglesTel jeu="killer" /><span className="mx-auto rounded-2xl bg-fond px-5 py-3 text-xl leading-none font-black text-gris">Pas encore lancé</span></div>}</div>
  if (k.statut === 'fini') {
    const g = trouver(e.joueurs, k.gagnant)
    return (
      <div className="p-5">{entete}
        <div className="grid justify-items-center gap-4 pt-16 text-center">
          <Trophy size={90} weight="fill" className="text-[#D89B00]" />
          {g && <Avatar a={g.avatar} taille={130} />}
          <h2 className="text-4xl font-black">{g ? (g.id === moi.id ? 'Tu as gagné' : g.prenom) : 'Partie arrêtée'}</h2>
        </div>
      </div>
    )
  }
  if (!m.vivant) return <div className="p-5">{entete}<div className="grid justify-items-center gap-7 pt-16"><Boule a={moi.avatar} taille={210} cassee delai={0.7} /><h2 className="mt-3 flex items-center gap-3 rounded-2xl bg-rouge-c px-6 py-3 text-4xl leading-none font-black text-rouge-t"><Skull size={40} weight="fill" />Éliminé</h2></div></div>
  return (
    <div className="grid gap-6 p-5">
      {entete}
      <Carte e={e} moi={moi} />
      {m.envoyee ? (
        <div className="rounded-2xl bg-orange-c p-4 text-center text-xl font-black text-[#8A4B00]">{m.envoyee === 'attente' ? 'Ta cible doit confirmer' : 'L\'hôte va trancher'}</div>
      ) : (
        <Bouton ton="rouge" onClick={() => { setErreur(''); setSure(true) }}>Mission réussie</Bouton>
      )}
      <Feuille ouverte={sure} fermer={() => setSure(false)} titre="Mission réussie ?">
        {erreur && <p role="alert" className="mb-3 font-extrabold text-rouge-t">{erreur}</p>}
        <div className="grid gap-2">
          <Bouton ton="rouge" onClick={async () => { const r = await appeler('jn_killer_reussie', { p_cible: m.cible }); if (r.ok) setSure(false); else setErreur(r.erreur ?? '') }}>Oui, c'est fait</Bouton>
          <Bouton ton="blanc" onClick={() => setSure(false)}>Pas encore</Bouton>
        </div>
      </Feuille>
    </div>
  )
}

/** La cible confirme, quel que soit l'écran où elle se trouve. */
export function DemandeRecue({ e, moi }: P) {
  const d = e.killer?.statut === 'en_cours' ? moi.killer?.recue : null
  // Jamais par-dessus un chrono : la demande attend la fin du vote ou de la défense.
  const occupe = !!e.fin && ['vote', 'reponse', 'defense', 'mime', 'barre', 'jury'].includes(e.phase)
  const chasseur = trouver(e.joueurs, d?.chasseur)
  const [att, setAtt] = useState(false)
  useEffect(() => setAtt(false), [d?.id])
  const repondre = async (ok: boolean) => { setAtt(true); const r = await appeler('jn_killer_repondre', { p_demande: d!.id, p_ok: ok }); if (!r.ok) setAtt(false) }
  return (
    <Feuille ouverte={!!d && !occupe} titre="Tu t'es fait avoir ?">
      {d && (
        <div className="grid gap-4">
          <div className="flex items-center gap-4 rounded-2xl bg-rouge-c p-4">
            {chasseur && <Avatar a={chasseur.avatar} taille={72} />}
            <div className="min-w-0"><div className="text-2xl font-black">{chasseur?.prenom}</div><div className="text-lg leading-tight font-extrabold text-rouge-t first-letter:uppercase">{mission(d.mission, moi.prenom)}</div></div>
          </div>
          <div className="grid gap-2">
            <Bouton ton="rouge" disabled={att} onClick={() => repondre(true)}>Oui, je suis éliminé</Bouton>
            <Bouton ton="blanc" disabled={att} onClick={() => repondre(false)}>Non, c'est faux</Bouton>
          </div>
        </div>
      )}
    </Feuille>
  )
}
