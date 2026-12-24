import { DiceFive } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { appeler } from '../lib/etat'
import type { AvatarT, Etat, Moi } from '../lib/types'
import { Avatar, FONDS } from '../ui/Avatar'
import { Bouton, Congere, Neige } from '../ui/base'
import { useDes } from './des'
import { ChoixAvatar } from './EditeurAvatar'

/** À la première arrivée, tant que l'invité n'a pas validé. Un jeu qui démarre passe toujours devant ; l'écran revient ensuite au menu. */
export const enCreation = (e: Etat) => !!e.moi?.avatar.e && (e.jeu === 'lobby' || (e.phase === 'accueil' && e.jeu !== 'killer'))

/** Chaque retouche part vers le serveur : le personnage change en direct sur la télé. */
export function Personnage({ moi }: { moi: Moi }) {
  const calme = useReducedMotion()
  const [a, setA] = useState<AvatarT>(moi.avatar)
  const [n, setN] = useState(0)
  const [att, setAtt] = useState(false)
  const minuterie = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Un envoi à la fois, dans l'ordre : une retouche en retard ne peut pas annuler la validation.
  const file = useRef<Promise<unknown>>(Promise.resolve())
  const reste = useRef<AvatarT | null>(null)
  const envoyer = (x: AvatarT) => { clearTimeout(minuterie.current); reste.current = null; return (file.current = file.current.then(() => appeler('jn_avatar', { p_avatar: x }))) }
  const changer = (x: AvatarT) => {
    const y: AvatarT = { ...x, e: 1 }
    setA(y)
    setN((v) => v + 1)
    reste.current = y
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(() => void envoyer(y), 600)
  }
  const { montre, lancer, roule } = useDes(changer)
  const vu = montre ?? a
  useEffect(() => () => { if (reste.current) void envoyer(reste.current) }, []) // eslint-disable-line
  const valider = async () => {
    setAtt(true)
    const { e: _, ...net } = a
    await envoyer(net)
    setAtt(false)
  }
  return (
    <div className="mx-auto flex h-dvh max-w-lg flex-col overflow-hidden bg-white">
      <div className="relative flex min-h-0 flex-1 flex-col items-center overflow-hidden" style={{ background: FONDS[vu.f] ?? FONDS[0], transition: roule ? 'none' : 'background-color 250ms ease', paddingTop: 'calc(16px + env(safe-area-inset-top, 0px))' }}>
        <Neige n={14} />
        <h1 className="relative z-10 rounded-2xl bg-white px-5 py-2.5 text-center text-[24px] leading-tight font-black">Crée ton personnage</h1>
        <motion.div key={n} data-pose className="relative mt-auto flex h-[calc(100%-56px)] max-h-[340px] items-end" initial={n && !calme ? { transform: 'scale(0.94) translateY(4px)' } : false} animate={{ transform: 'scale(1) translateY(0px)' }} transition={{ type: 'spring', duration: 0.35, bounce: 0.45 }} style={{ transformOrigin: '50% 100%' }}>
          <Avatar a={vu} taille={Math.max(150, Math.min(330, innerHeight - 490))} cadre={false} />
        </motion.div>
        <Congere hauteur={20} />
        <button aria-label="Au hasard" onClick={lancer} className="relief absolute right-5 bottom-6 grid size-15 place-items-center rounded-2xl bg-white text-violet-t"><DiceFive size={36} weight="fill" className={roule ? 'de-roule' : ''} /></button>
      </div>
      <div className="grid shrink-0 gap-3 px-4 pt-2" style={{ paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))' }}>
        <ChoixAvatar a={a} changer={changer} />
        <Bouton className="min-h-[62px]! text-[21px]!" disabled={att || roule} onClick={() => void valider()}>{att ? 'Un instant' : "C'est moi !"}</Bouton>
      </div>
    </div>
  )
}
