import { AnimatePresence, motion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { adressePlay, JEUX } from '../lib/outils'
import type { Etat, Jeu } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { Congere, Neige } from '../ui/base'
import { Pepin } from '../ui/Pepin'

export function Lobby({ e }: { e: Etat }) {
  const n = e.joueurs.length
  // Les avatars rapetissent quand la salle se remplit, sans jamais déborder.
  const taille = n <= 6 ? 240 : n <= 10 ? 180 : n <= 15 ? 160 : n <= 20 ? 118 : 88
  return (
    <div className="absolute inset-0 flex">
      <div className="relative flex w-[760px] flex-col items-center justify-center gap-10 bg-vert">
        <Neige n={18} />
        <h1 className="relative text-center text-[84px] leading-[0.95] font-black text-white">Les jeux<br />de Noël</h1>
        <div className="relative rounded-[44px] bg-white p-10" style={{ boxShadow: '0 12px 0 #46A302' }}>
          <Congere haut hauteur={46} />
          <QRCodeSVG value={adressePlay()} size={480} level="M" fgColor="#3C3C3C" />
        </div>
        <Congere hauteur={60} />
      </div>
      <div className="relative flex-1">
        <Neige n={22} />
        <div className="absolute inset-x-16 top-14 flex items-center justify-between">
          <span className="text-[56px] font-black tabular-nums">{n} {n > 1 ? 'joueurs' : 'joueur'}</span>
          <div className="flex gap-3">
            {e.ordre.map((j) => <span key={j} className="rounded-xl px-5 py-2.5 text-[24px] font-black text-white" style={{ background: JEUX[j].couleur, boxShadow: `0 5px 0 ${JEUX[j].tranche}` }}>{JEUX[j].nom.replace('Le quiz des ', '').replace(/^Les |^Le /, '')}</span>)}
          </div>
        </div>
        {n === 0 && <div className="absolute inset-x-12 top-44 bottom-24 grid place-items-center"><Pepin humeur="dort" taille={480} /></div>}
        <div className="absolute inset-x-12 top-44 bottom-24 flex flex-wrap content-center items-center justify-center gap-x-8 gap-y-6">
          <AnimatePresence>
            {e.joueurs.map((j) => (
              <motion.div key={j.id} className="grid justify-items-center gap-2"
                initial={{ opacity: 0, transform: 'translateY(60px) scale(0.7)' }} animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }} exit={{ opacity: 0, transform: 'scale(0.8)' }}
                transition={{ type: 'spring', duration: 0.6, bounce: 0.35 }}>
                <Avatar a={j.avatar} taille={taille} gris={j.absent} />
                <span className="font-black" style={{ fontSize: Math.max(26, taille / 5) }}>{j.prenom}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <Congere hauteur={60} />
      </div>
    </div>
  )
}

export function Accueil({ jeu, n }: { jeu: Jeu; n: number }) {
  const j = JEUX[jeu]
  return (
    <div className="absolute inset-0 grid place-items-center" style={{ background: j.couleur }}>
      <Neige n={34} />
      <div className="relative grid justify-items-center gap-10">
        <Pepin humeur={jeu === 'secrets' ? 'malin' : jeu === 'croustille' ? 'surpris' : 'fete'} taille={420} />
        <h1 className="text-center text-[170px] leading-none font-black text-white">{j.nom}</h1>
        <span className="rounded-full bg-white/25 px-10 py-4 text-[40px] font-black text-white">{n} {n > 1 ? 'joueurs' : 'joueur'}</span>
      </div>
      <Congere hauteur={80} />
    </div>
  )
}
