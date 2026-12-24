import { Check, Gavel, HandPalm, MusicNotes } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CHANSONS, DUREE_GAGE, fermerGage, ouvrirGage, useGage } from '../lib/gages'
import { ajuster, fr, minutes, SUSPENSE_VERDICT, trouver, useApres, useReste } from '../lib/outils'
import { sons } from '../lib/sons'
import type { Etat, Joueur } from '../lib/types'
import { Avatar } from '../ui/Avatar'
import { BarreTemps, Confettis, Entree } from '../ui/base'
import { Bougie, MarteauGeant } from './Fetes'
import { frais, Sueur } from './Scenettes'

const BOIS = { clair: '#D9924A', moyen: '#B8712E', sombre: '#8F5420' }

/** Le procès : l'auteur du secret à la barre, le jury, puis le verdict. Le décor ne bouge pas, seule la moitié droite change. */
export function Tribunal({ e }: { e: Etat }) {
  const s = e.secrets!
  const p = s.proces
  const j = trouver(e.joueurs, s.auteur)
  const connu = useApres(e.debut, SUSPENSE_VERDICT) && e.phase === 'verdict'
  // L'écran ne tremble que si le marteau vient vraiment de tomber.
  const coup = connu && frais(e.debut, SUSPENSE_VERDICT + 900)
  const t = fr(s.texte)
  if (!j || !p) return null
  const fond = connu ? (p.coupable ? '#A81F1F' : '#377F02') : '#5F2E86'
  return (
    <div className="absolute -inset-x-[300px] inset-y-0 overflow-hidden text-white transition-colors duration-500" style={{ background: fond }}>
      <Colonnes />
      <div className={`absolute inset-0 ${coup ? 'secousse' : ''}`}>
      <div className="absolute bottom-0 left-[420px] w-[760px]">
        <Accuse j={j} tampon={connu ? !!p.coupable : null} fin={e.phase === 'barre' ? e.fin : null} />
      </div>
      <div className="absolute top-[70px] right-[390px] bottom-[70px] left-[1290px] flex flex-col justify-center gap-10">
        <Entree className="rounded-[40px] bg-white px-10 pt-7 pb-9 text-encre" style={{ boxShadow: '0 12px 0 #0000002e' }}>
          <span className="mb-3 flex items-center gap-3 text-[34px] leading-none font-black text-violet-f"><Gavel size={40} weight="fill" />Les faits</span>
          <p className="leading-[1.14] font-black" style={{ fontSize: t.length > 110 ? 42 : t.length > 60 ? 48 : 58, textWrap: 'balance' }}>{t}</p>
        </Entree>
        {e.phase === 'barre' ? <Horloge key={e.etape} e={e} /> : e.phase === 'jury' ? <Jury e={e} /> : connu ? <Peine e={e} /> : <h1 className="py-20 text-center text-[92px] leading-none font-black whitespace-nowrap">Le verdict...</h1>}
      </div>
      </div>
      {e.phase === 'verdict' && <MarteauGeant debut={e.debut} coup={SUSPENSE_VERDICT} />}
      {e.phase === 'barre' && <Objection e={e} l={p.objections} />}
      {connu && !p.coupable && <Confettis n={150} cle={s.manche ?? 0} />}
      {e.phase === 'verdict' && <Marteau connu={connu} coupable={!!p.coupable} />}
    </div>
  )
}

export function Colonnes() {
  return (
    <div aria-hidden data-dessin className="absolute inset-0">
      {[330, 1070, 1810, 2380].map((x, i) => <span key={x} className="absolute inset-y-0 block bg-white/8" style={{ left: x - (i === 0 ? 260 : 0), width: 120 }} />)}
      <span className="absolute inset-x-0 bottom-0 block h-[120px] bg-black/20" />
    </div>
  )
}

export function Accuse({ j, tampon, fin = null }: { j: Joueur; tampon: boolean | null; fin?: number | null }) {
  const calme = useReducedMotion()
  const r = useReste(fin, 11)
  const danse = useGage()?.etat === 'joue' && !calme
  return (
    <div className="relative grid justify-items-center">
      <motion.div className="relative z-0 -mb-[34px]" initial={{ transform: calme ? 'none' : 'translateY(320px)' }} animate={{ transform: 'translateY(0px)' }} transition={{ type: 'spring', duration: 0.9, bounce: 0.3, delay: 0.25 }}>
        <span className={`block rounded-full border-[14px] border-white ${danse ? 'danse' : ''}`}><Avatar a={j.avatar} taille={470} /></span>{r > 0 && r <= 10 && <Sueur />}
      </motion.div>
      <div data-pose className="relative z-10 w-full" style={{ height: 390 }}>
        <span className="absolute inset-x-0 top-0 block h-[62px] rounded-[20px]" style={{ background: BOIS.clair, boxShadow: `0 10px 0 ${BOIS.sombre}` }} />
        <div className="absolute inset-x-[44px] top-[72px] bottom-0 grid place-items-center px-8" style={{ background: BOIS.moyen }}>
          <span className="grid h-[180px] w-full place-items-center rounded-[28px] px-6" style={{ background: BOIS.sombre }}>
            <span className="leading-none font-black whitespace-nowrap" style={{ fontSize: ajuster(j.prenom, 520, 120) }}>{j.prenom}</span>
          </span>
        </div>
      </div>
      {tampon !== null && (
        <motion.span data-pose className="absolute top-[345px] z-20 rounded-[32px] border-[14px] bg-white px-10 py-5 text-[116px] leading-none font-black whitespace-nowrap uppercase"
          style={{ color: tampon ? '#C81E1E' : '#377F02', borderColor: 'currentColor' }}
          initial={{ opacity: 0, transform: calme ? 'rotate(-10deg)' : 'scale(2.4) rotate(-22deg)' }} animate={{ opacity: 1, transform: 'scale(1) rotate(-10deg)' }} transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}>{tampon ? 'Coupable' : 'Gracié'}</motion.span>
      )}
    </div>
  )
}

export function Horloge({ e }: { e: Etat }) {
  const s = useReste(e.fin)
  const avant = useRef(s)
  // La durée affichée suit les rallonges de l'hôte.
  const duree = e.fin && e.debut ? Math.max(1, Math.round((e.fin - e.debut) / 1000)) : e.durees.barre
  useEffect(() => {
    if (s < avant.current) {
      if (s === 0) sons.gong()
      else if (s <= 10) sons.tic(s % 2 === 0)
    }
    avant.current = s
  }, [s])
  return (
    <Entree i={4} className="grid gap-7 rounded-[40px] bg-white px-10 py-9 text-center" style={{ boxShadow: '0 12px 0 #0000002e' }}>
      {s === 0 ? <span className="flex items-center justify-center gap-8"><Bougie s={0} /><span className="py-[30px] text-[76px] leading-none font-black whitespace-nowrap text-rouge-t">Temps écoulé</span></span>
        : <span className="flex items-center justify-center gap-10">{s <= 5 && <Bougie s={s} />}<span className={`text-[144px] leading-none font-black tabular-nums ${s <= 10 ? 'pulse-doux text-rouge-t' : 'text-encre'}`}>{minutes(s)}</span></span>}
      <BarreTemps fin={e.fin} duree={duree} hauteur={44} />
    </Entree>
  )
}

/** Une objection coupe la parole deux secondes, puis on rend la barre à l'accusé. */
function Objection({ e, l }: { e: Etat; l: string[] }) {
  const calme = useReducedMotion()
  const vues = useRef(l.length)
  const [qui, setQui] = useState<{ id: string; n: number } | null>(null)
  useEffect(() => {
    if (l.length > vues.current) { setQui({ id: l[l.length - 1], n: l.length }); sons.objection() }
    vues.current = l.length
  }, [l.length]) // eslint-disable-line
  useEffect(() => {
    if (!qui) return
    const t = setTimeout(() => setQui(null), 2200)
    return () => clearTimeout(t)
  }, [qui])
  const j = trouver(e.joueurs, qui?.id)
  return (
    <AnimatePresence>
      {j && (
        <motion.div key={qui!.n} data-pose data-objection className="absolute inset-0 z-30 grid place-items-center bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <motion.div className="flex items-center gap-12 rounded-[56px] bg-rouge-t px-20 py-12" style={{ boxShadow: '0 16px 0 #7A1010' }} initial={{ transform: calme ? 'none' : 'scale(1.5) rotate(-9deg)' }} animate={{ transform: 'scale(1) rotate(-4deg)' }} transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}>
            <span className="rounded-full border-[10px] border-white"><Avatar a={j.avatar} taille={230} /></span>
            <span className="grid gap-4"><span className="text-[170px] leading-none font-black whitespace-nowrap">{fr('Objection !')}</span><span className="text-[64px] leading-none font-black">{j.prenom}</span></span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const Carte = ({ children }: { children: ReactNode }) => <div className="grid gap-8 rounded-[40px] bg-white px-10 py-9 text-center text-encre" style={{ boxShadow: '0 12px 0 #0000002e' }}>{children}</div>

function Jury({ e }: { e: Etat }) {
  const s = e.secrets!
  const jures = e.joueurs.filter((j) => j.id !== s.auteur && (!j.absent || s.proces!.votants.includes(j.id)))
  const r = useReste(e.fin, 20)
  const t = jures.length <= 6 ? 100 : jures.length <= 12 ? 84 : 66
  return (
    <Entree i={2}>
      <Carte>
        <h1 className="text-[64px] leading-none font-black whitespace-nowrap">{fr('Coupable ou gracié ?')}</h1>
        <div className="flex items-center gap-6"><BarreTemps fin={e.fin} duree={20} hauteur={36} /><span className={`w-[80px] shrink-0 text-right text-[60px] leading-none font-black tabular-nums ${r <= 5 ? 'text-rouge-t' : 'text-bleu-t'}`}>{r}</span></div>
        <div className="flex flex-wrap justify-center gap-4">
          {jures.map((j) => {
            const ok = s.proces!.votants.includes(j.id)
            return (
              <span key={j.id} className="relative transition-opacity duration-300" style={{ opacity: ok ? 1 : 0.4 }}>
                <Avatar a={j.avatar} taille={t} />
                {ok && <span data-pose className="absolute -top-1 -right-1 grid size-8 place-items-center rounded-full border-[3px] border-white bg-vert-f text-white"><Check size={18} weight="bold" /></span>}
              </span>
            )
          })}
        </div>
      </Carte>
    </Entree>
  )
}

function Peine({ e }: { e: Etat }) {
  const p = e.secrets!.proces!
  const contre = p.contre ?? 0, pour = p.pour ?? 0
  const t = fr(p.peine)
  const coupable = !!p.coupable
  // Le gage reste « fermé » pour la barre de l'hôte jusqu'à ce qu'il soit à l'écran.
  useEffect(() => { if (coupable) ouvrirGage(p.musique ?? null); return fermerGage }, [coupable, p.peine, p.musique])
  return (
    <Entree i={3}>
      <Carte>
        <div className="flex items-center justify-center gap-14 text-[58px] leading-none font-black tabular-nums">
          <span className="flex items-center gap-4 text-rouge-t"><Gavel size={62} weight="fill" />{contre}</span>
          <span className="flex items-center gap-4 text-vert-t"><HandPalm size={62} weight="fill" />{pour}</span>
        </div>
        {p.coupable && p.peine
          ? <div className="grid gap-4"><span className="text-[38px] leading-none font-black text-gris">Le gage</span><p className="leading-[1.12] font-black" style={{ fontSize: t.length > 70 ? 43 : t.length > 45 ? 50 : 60, textWrap: 'balance' }}>{t}</p>{p.musique && <Chanson nom={p.musique} />}</div>
          : <p className="text-[54px] leading-[1.12] font-black" style={{ textWrap: 'balance' }}>{contre + pour === 0 ? 'Le jury dormait' : contre === pour ? 'Le doute profite à l\'accusé' : 'La famille pardonne'}</p>}
      </Carte>
    </Entree>
  )
}

/** Le titre, puis le compte à rebours de lecture, puis les 30 secondes de danse. */
function Chanson({ nom }: { nom: string }) {
  const g = useGage()
  const c = CHANSONS[nom]
  const avant = useReste(g?.depart ?? null)
  const calme = useReducedMotion()
  if (!c) return null
  const joue = g?.etat === 'joue'
  return (
    <div className="mt-2 grid gap-4 rounded-[28px] bg-violet-c px-7 py-6">
      <div className="flex items-center gap-4 text-violet-t">
        <MusicNotes size={48} weight="fill" className={`shrink-0 ${joue ? 'pulse-doux' : ''}`} />
        <span className="min-w-0 flex-1 text-left text-[36px] leading-[1.1] font-black">{c.titre}<span className="block text-[26px] leading-[1.2] font-extrabold">{c.artiste}</span></span>
        {!!g?.depart && <span className="text-[60px] leading-none font-black tabular-nums">{avant}</span>}
      </div>
      <span className="block h-[18px] overflow-hidden rounded-full bg-white">
        {joue && <motion.span className="block h-full origin-left rounded-full bg-violet-f" initial={{ transform: 'scaleX(1)' }} animate={{ transform: 'scaleX(0)' }} transition={{ duration: calme ? 0 : DUREE_GAGE, ease: 'linear' }} />}
      </span>
    </div>
  )
}

function Marteau({ connu, coupable }: { connu: boolean; coupable: boolean }) {
  const avant = useRef(connu)
  useEffect(() => {
    if (connu && !avant.current) { sons.marteau(); (coupable ? sons.rate : sons.fanfare)() }
    avant.current = connu
  }, [connu, coupable])
  return null
}
