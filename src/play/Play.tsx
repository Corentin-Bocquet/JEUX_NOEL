import { Crosshair, GameController, UserCircle, WifiSlash } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { demarrer, useMagasin } from '../lib/etat'
import { noterPrenom, useEveil } from '../lib/outils'
import { Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { Inscription } from './Inscription'
import { Jeu } from './Jeux'
import { CarteKiller, DemandeRecue } from './Killer'
import { enCreation, Personnage } from './Personnage'
import { Profil } from './Profil'

const ONGLETS = [
  { id: 'jeu', nom: 'Jeu', I: GameController, c: '#46A302' },
  { id: 'killer', nom: 'Killer', I: Crosshair, c: '#E02F2F' },
  { id: 'profil', nom: 'Moi', I: UserCircle, c: '#1899D6' },
] as const

export default function Play() {
  const { etat: e, enLigne } = useMagasin()
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]['id']>('jeu')
  useEffect(() => demarrer('play'), [])
  useEveil()
  // Une nouvelle manche ramène tout le monde sur l'écran de jeu. Un retour au menu, lui, ne déplace personne :
  // sinon la fenêtre « Mission réussie » se ferme sous les doigts.
  const manche = `${e?.jeu}${e?.croustille?.manche ?? e?.secrets?.manche ?? e?.quiz?.manche ?? e?.mimes?.tour ?? ''}`
  const inscrit = !!e?.moi
  const prenom = e?.moi?.prenom
  useEffect(() => { if (prenom) noterPrenom(prenom) }, [prenom])
  useEffect(() => {
    if (!inscrit) setOnglet('jeu')
    else if (e?.jeu === 'killer') setOnglet('killer')
    else if (e?.jeu !== 'lobby') setOnglet('jeu')
    else if (!e?.killer) setOnglet((o) => (o === 'killer' ? 'jeu' : o))
  }, [manche, e?.jeu, inscrit])

  const bandeau = !enLigne && (
    <div className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-rouge-t pb-2 text-sm font-extrabold text-white" style={{ paddingTop: 'calc(8px + env(safe-area-inset-top, 0px))' }}>
      <WifiSlash weight="bold" /> Reconnexion
    </div>
  )
  if (!e) return <>{bandeau}<div className="grid min-h-dvh place-items-center"><Pepin humeur="dort" taille={150} /></div></>
  if (!e.moi) return <>{bandeau}<Inscription /></>

  if (enCreation(e)) return <>{bandeau}<Personnage key={e.moi.id} moi={e.moi} /><DemandeRecue e={e} moi={e.moi} /></>

  const alerte = e.killer?.statut === 'en_cours' && !!e.moi.killer?.vivant
  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col overflow-hidden bg-white">
      {bandeau}
      <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        {onglet === 'profil' && <Neige n={10} />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={onglet} className="relative flex w-full flex-1 flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
            {onglet === 'jeu' ? <Jeu e={e} moi={e.moi} /> : onglet === 'killer' ? <CarteKiller e={e} moi={e.moi} /> : <Profil e={e} moi={e.moi} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="flex shrink-0 gap-2 border-t-2 border-trait px-4 pt-2" style={{ paddingBottom: 'calc(8px + env(safe-area-inset-bottom, 0px))' }}>
        {ONGLETS.filter((x) => x.id !== 'killer' || !!e.killer || e.jeu === 'killer').map(({ id, nom, I, c }) => {
          const actif = onglet === id
          return (
            <button key={id} onClick={() => setOnglet(id)} aria-current={actif ? 'page' : undefined}
              className={`relative flex h-16 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 text-[14px] font-extrabold ${actif ? 'border-[#84D8FF] bg-bleu-c' : 'border-transparent'}`} style={{ color: actif ? c : '#6F6F6F' }}>
              <I size={27} weight={actif ? 'fill' : 'bold'} />{nom}
              {id === 'killer' && alerte && !actif && <span className="absolute top-1 right-[calc(50%-20px)] size-3 rounded-full border-2 border-white bg-rouge" />}
            </button>
          )
        })}
      </nav>
      <DemandeRecue e={e} moi={e.moi} />
    </div>
  )
}
