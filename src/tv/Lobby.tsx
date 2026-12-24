import { AnimatePresence, motion } from 'motion/react'
import { PencilSimple } from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { agir } from '../admin/agir'
import { adressePlay, JEUX } from '../lib/outils'
import type { Etat, Jeu } from '../lib/types'
import { Avatar, AvatarVivant } from '../ui/Avatar'
import { Congere, Entree, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'
import { ReglesTv, Vignette } from '../ui/Regles'
import { Cheminee } from './Fetes'
import { SapinMenu } from './Sapin'
import { useState } from 'react'

/** Le menu de la soirée : le QR code, les invités, et les jeux. Sur l'écran de l'hôte, tout se clique. */
export function Lobby({ e, choisir }: { e: Etat; choisir: (id: string) => void }) {
  const n = e.joueurs.length
  const hote = e.est_admin
  // Ceux qui étaient déjà là quand le menu s'affiche ne repassent pas par la cheminée.
  const [anciens] = useState(() => new Set(e.joueurs.map((j) => j.id)))
  // Les avatars rapetissent quand la salle se remplit, sans jamais déborder.
  const taille = n <= 6 ? 190 : n <= 10 ? 150 : n <= 15 ? 112 : n <= 18 ? 92 : 80
  const enCours = e.joueurs.filter((j) => j.avatar.e).length
  const chasse = e.killer?.statut === 'en_cours' ? e.killer.joueurs.filter((j) => j.vivant).length : 0
  return (
    <div className="absolute inset-0 flex" data-fond="linear-gradient(90deg, #58CC02 calc(50% - 280px * var(--k)), #fff 0)">
      <div className="relative flex w-[680px] shrink-0 flex-col items-center justify-center gap-9 bg-vert pb-8">
        <Neige n={18} />
        <h1 className="relative text-center text-[84px] leading-[0.95] font-black text-white">Les jeux<br />de Noël</h1>
        <div className="relative rounded-[44px] bg-white p-10" style={{ boxShadow: '0 12px 0 #46A302' }}>
          <Congere haut hauteur={46} />
          <QRCodeSVG value={adressePlay()} size={450} level="M" fgColor="#3C3C3C" />
        </div>
        <div className="relative flex items-center gap-6">
          <AvatarVivant taille={128} bord={7} />
          <span className="text-[50px] leading-[1.05] font-black text-white">Scanne et crée<br />ton personnage</span>
        </div>
        <Congere hauteur={60} bords="g" />
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col bg-white px-12 pt-12 pb-20">
        <Neige n={22} />
        <div className="relative flex h-[68px] items-center justify-between">
          <span className="text-[52px] leading-none font-black tabular-nums">{n} {n > 1 ? 'joueurs' : 'joueur'}</span>
          {enCours > 0 && <Entree className="flex items-center gap-4 rounded-2xl bg-violet-c px-6 py-3 text-[34px] leading-none font-black text-violet-t"><PencilSimple size={38} weight="fill" />{enCours} {enCours > 1 ? 'personnages' : 'personnage'} en création</Entree>}
        </div>
        <div className="relative flex min-h-0 flex-1 items-center gap-8">
        <SapinMenu n={n} largeur={300} />
        <div className="flex min-w-0 flex-1 flex-wrap content-center items-center justify-center gap-x-6 gap-y-4">
          {n === 0 && <span className="flex items-end gap-14"><AvatarVivant taille={190} depart={1} /><AvatarVivant taille={270} depart={3} /><AvatarVivant taille={190} depart={5} /></span>}
          <AnimatePresence>
            {e.joueurs.map((j) => (
              <motion.div key={j.id}
                initial={anciens.has(j.id) ? { opacity: 0, transform: 'translateY(60px) scale(0.7)' } : { opacity: 0, transform: 'translateY(0px) scale(1)' }} animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }} exit={{ opacity: 0, transform: 'scale(0.8)' }}
                transition={{ type: 'spring', duration: 0.6, bounce: 0.35 }}>
                <button disabled={!hote} aria-label={`Fiche de ${j.prenom}`} onClick={() => choisir(j.id)} className="grid justify-items-center gap-2 disabled:cursor-default">
                  <span className="relative">
                    <Cheminee taille={taille} joue={!anciens.has(j.id)}><Avatar a={j.avatar} taille={taille} gris={j.absent} /></Cheminee>
                    {j.avatar.e && <span data-pose className="pulse-doux absolute right-0 bottom-0 grid place-items-center rounded-full border-4 border-white bg-violet-f text-white" style={{ width: Math.max(38, taille * 0.32), height: Math.max(38, taille * 0.32) }}><PencilSimple size={Math.max(20, taille * 0.17)} weight="fill" /></span>}
                  </span>
                  <span className="leading-tight font-black" style={{ fontSize: Math.max(24, taille / 5) }}>{j.prenom}</span>
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        </div>
        <div className="relative grid grid-cols-5 gap-5">
          {e.ordre.map((j, i) => (
            <Entree key={j} i={i + 2} y={40}>
              <button disabled={!hote} onClick={() => agir('lancer', { jeu: j, etape: e.etape })} aria-label={JEUX[j].nom} className="relief relative flex w-full flex-col items-center gap-4 rounded-[32px] p-3 pb-5 text-white disabled:cursor-default" style={{ background: JEUX[j].couleur, ['--tranche' as string]: JEUX[j].tranche, ['--prof' as string]: '9px' }}>
                <span className="grid w-full place-items-center rounded-[22px] bg-white py-5"><Vignette jeu={j} i={MENU[j]} largeur={164} /></span>
                <span className="text-[31px] leading-none font-black whitespace-nowrap">{JEUX[j].court}</span>
                {j === 'killer' && chasse > 0 && <span data-pose className="absolute -top-5 left-1/2 -translate-x-1/2 rounded-full border-4 border-white bg-rouge-t px-4 py-1 text-[24px] leading-tight font-black whitespace-nowrap">{chasse} en jeu</span>}
              </button>
            </Entree>
          ))}
        </div>
        <Congere hauteur={50} bords="d" />
      </div>
    </div>
  )
}

/** L'image la plus parlante de chaque jeu. */
const MENU: Record<Jeu, 0 | 1 | 2 | 3> = { quiz: 0, croustille: 1, secrets: 1, killer: 3, mimes: 1 }

/** Avant chaque jeu : le titre, puis les règles en trois images. */
export function Accueil({ jeu }: { jeu: Jeu }) {
  const j = JEUX[jeu]
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-24 pb-10" style={{ background: j.couleur }}>
      <Neige n={34} />
      <div className="relative flex items-center gap-14">
        <Pepin humeur={jeu === 'secrets' ? 'malin' : jeu === 'croustille' ? 'surpris' : 'fete'} taille={250} />
        <h1 className="text-[150px] leading-none font-black text-white">{j.nom}</h1>
      </div>
      <div className="relative"><ReglesTv jeu={jeu} /></div>
      <Congere hauteur={70} bords="gd" />
    </div>
  )
}
