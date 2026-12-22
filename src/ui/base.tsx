import { Info as IconeInfo, X } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactNode, type Ref } from 'react'
import { heure } from '../lib/etat'

const TONS = {
  vert: ['#58CC02', '#46A302', '#fff'],
  bleu: ['#1CB0F6', '#1899D6', '#fff'],
  rouge: ['#FF4B4B', '#E02F2F', '#fff'],
  orange: ['#FF9600', '#DC7F00', '#fff'],
  violet: ['#A35FD4', '#8446B5', '#fff'],
  blanc: ['#fff', '#E5E5E5', '#1379AD'],
  neutre: ['#fff', '#E5E5E5', '#3C3C3C'],
} as const
export type Ton = keyof typeof TONS

export function Bouton({ ton = 'vert', petit, plein = true, className = '', style, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { ton?: Ton; petit?: boolean; plein?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const [fond, tranche, texte] = p.disabled ? ['#E5E5E5', '#D2D2D2', '#777'] : TONS[ton]
  const clair = (ton === 'blanc' || ton === 'neutre') && !p.disabled
  return (
    <button
      {...p}
      className={`relief flex items-center justify-center gap-2 rounded-2xl font-extrabold uppercase tracking-wide ${petit ? 'min-h-11 px-4 text-[14px]' : 'min-h-14 px-6 text-[17px]'} ${plein ? 'w-full' : ''} ${clair ? 'border-2 border-trait' : ''} ${className}`}
      style={{ background: fond, color: texte, ['--tranche' as string]: tranche, ...style }}
    >
      {children}
    </button>
  )
}

/** Grande barre de progression ; se vide toute seule jusqu'à l'échéance, sans re-rendu. */
export function BarreTemps({ fin, duree, hauteur = 28 }: { fin: number | null; duree: number; hauteur?: number }) {
  const r = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!r.current || !fin) return
    const reste = Math.max(0, fin - heure())
    const x = Math.min(1, reste / (duree * 1000))
    const a = r.current.animate([{ transform: `translateX(${(x - 1) * 100}%)` }, { transform: 'translateX(-100%)' }], { duration: reste, fill: 'forwards', easing: 'linear' })
    return () => a.cancel()
  }, [fin, duree])
  return (
    <div className="w-full overflow-hidden rounded-full bg-trait" style={{ height: hauteur }}>
      <div ref={r} className="relative h-full w-full rounded-full" style={{ background: 'linear-gradient(90deg, #2BE4F0, #1CB0F6 60%, #2B7BE9)' }}>
        <div className="absolute rounded-full bg-white/35" style={{ left: hauteur / 2, right: hauteur / 2, top: hauteur * 0.24, height: hauteur * 0.24 }} />
      </div>
    </div>
  )
}

export function Neige({ n = 26 }: { n?: number }) {
  const flocons = useMemo(() => Array.from({ length: n }, () => ({
    x: Math.random() * 100, t: 4 + Math.random() * 9, d: 9 + Math.random() * 12, r: -Math.random() * 20, dx: (Math.random() - 0.5) * 90,
  })), [n])
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {flocons.map((f, i) => (
        <i key={i} className="flocon absolute top-0 rounded-full bg-neige" style={{ left: `${f.x}%`, width: f.t, height: f.t, ['--dx' as string]: `${f.dx}px`, animation: `neige ${f.d}s linear ${f.r}s infinite` }} />
      ))}
    </div>
  )
}

/** Congère : bande de neige, en bas d'écran ou posée sur le haut d'un panneau. */
/** bords : la neige continue sur les côtés quand la fenêtre est plus large que l'image de la télé. */
export function Congere({ haut = false, hauteur = 40, bords }: { haut?: boolean; hauteur?: number; bords?: 'g' | 'd' | 'gd' }) {
  const g = bords?.includes('g') ? 300 : 0, d = bords?.includes('d') ? 300 : 0
  return (
    <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="pointer-events-none absolute" style={{ left: -g, width: `calc(100% + ${g + d}px)`, height: hauteur, ...(haut ? { top: -hauteur * 0.45 } : { bottom: -1 }) }} aria-hidden>
      {haut
        ? <path d="M6 30C0 8 40 2 90 6c120 8 180-6 320-4s180 10 330 4 260-6 360 0c60 4 96 2 94 22-2 18-24 26-40 14-14-10-30-10-44 4-20 20-50 14-60-6-160 6-300-6-470 0S180 34 130 40c-10 14-30 16-46 6C70 36 60 34 46 44 30 54 10 50 6 30z" fill="#D9F8FF" />
        : <path d="M0 30C80 6 170 10 260 24s170 18 270 2 180-20 290-4 160 24 240 10 100-14 140-6v34H0z" fill="#CFF6FF" />}
    </svg>
  )
}

export function Confettis({ n = 160, cle = 0 }: { n?: number; cle?: string | number }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const calme = useReducedMotion()
  useEffect(() => {
    const c = toile.current
    if (!c || calme) return
    const L = (c.width = c.offsetWidth)
    const H = (c.height = c.offsetHeight)
    const g = c.getContext('2d')!
    const couleurs = ['#58CC02', '#1CB0F6', '#FF4B4B', '#FF9600', '#CE82FF', '#FFC800']
    const k = H / 1000
    const m = Array.from({ length: n }, (_, i) => {
      const gauche = i % 2 === 0
      const v = (900 + Math.random() * 900) * k
      const a = (gauche ? -1 : -2.14) + (Math.random() - 0.5) * 0.8
      return { x: gauche ? -10 : L + 10, y: H * 0.75, vx: Math.cos(a) * v * (L / H > 1 ? 1.2 : 0.6), vy: Math.sin(a) * v, t: (9 + Math.random() * 12) * Math.max(k, 0.7), r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, c: couleurs[i % 6] }
    })
    let raf = 0
    let avant = performance.now()
    const depart = avant
    const pas = (now: number) => {
      const dt = Math.min(0.04, (now - avant) / 1000)
      avant = now
      g.clearRect(0, 0, L, H)
      for (const p of m) {
        p.vy += 1100 * k * dt
        p.vx *= 1 - 0.9 * dt
        if (p.vy > 260 * k) p.vy = 260 * k
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.r += p.vr * dt
        g.save()
        g.translate(p.x, p.y)
        g.rotate(p.r)
        g.scale(1, Math.cos(p.r * 1.7))
        g.fillStyle = p.c
        g.fillRect(-p.t / 2, -p.t / 3, p.t, p.t / 1.5)
        g.restore()
      }
      if (now - depart < 7000) raf = requestAnimationFrame(pas)
      else g.clearRect(0, 0, L, H)
    }
    raf = requestAnimationFrame(pas)
    return () => cancelAnimationFrame(raf)
  }, [n, cle, calme])
  return <canvas ref={toile} className="pointer-events-none absolute inset-0 z-40 h-full w-full" aria-hidden />
}

/** Panneau qui monte du bas, comme le bandeau de réponse. */
export function Feuille({ ouverte, fermer, children, titre }: { ouverte: boolean; fermer?: () => void; children: ReactNode; titre?: string }) {
  const calme = useReducedMotion()
  const sortir = useRef(fermer)
  sortir.current = fermer
  useEffect(() => {
    if (!ouverte) return
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') sortir.current?.() }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [ouverte])
  return (
    <AnimatePresence>
      {ouverte && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={fermer}>
          <motion.div
            role="dialog" aria-modal aria-label={titre}
            className="max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5"
            style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))' }}
            initial={{ transform: calme ? 'none' : 'translateY(100%)' }} animate={{ transform: 'translateY(0%)' }} exit={{ transform: calme ? 'none' : 'translateY(100%)' }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {(titre || fermer) && (
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-xl font-black">{titre}</h2>
                {fermer && <button onClick={fermer} aria-label="Fermer" className="-mr-2 grid size-11 place-items-center rounded-full text-gris"><X size={26} weight="bold" /></button>}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Info({ texte, taille = 26, clair = false }: { texte: string; taille?: number; clair?: boolean }) {
  const [o, setO] = useState(false)
  return (
    <>
      <button aria-label="Règles" onClick={(e) => { e.stopPropagation(); setO(true) }} className={`grid size-11 shrink-0 place-items-center rounded-full ${clair ? 'text-white' : 'text-gris'}`}>
        <IconeInfo size={taille} weight="bold" />
      </button>
      <Feuille ouverte={o} fermer={() => setO(false)} titre="Règles">
        <p className="pb-2 text-lg leading-snug font-bold text-gris" style={{ textWrap: 'pretty' }}>{texte}</p>
      </Feuille>
    </>
  )
}

export function Forme({ i, taille = 40, couleur = '#fff' }: { i: number; taille?: number; couleur?: string }) {
  const d = [
    'M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z',
    'M50 90C18 66 6 48 10 30 14 12 38 8 50 28 62 8 86 12 90 30c4 18-8 36-40 60z',
    'M66 8A44 44 0 1 0 92 66 36 36 0 0 1 66 8z',
    'M50 6l24 30H63l20 26H66l14 18H20l14-18H17l20-26H26zM43 80h14v14H43z',
  ][i % 4]
  return <svg viewBox="0 0 100 100" width={taille} height={taille} aria-hidden style={{ flexShrink: 0 }}><path d={d} fill={couleur} stroke={couleur} strokeWidth="5" strokeLinejoin="round" /></svg>
}

/** Apparition standard : léger décalage + fondu, décalés entre voisins. */
export function Entree({ children, i = 0, className, style, y = 14 }: { children: ReactNode; i?: number; className?: string; style?: CSSProperties; y?: number }) {
  const calme = useReducedMotion()
  return (
    <motion.div className={className} style={style}
      initial={{ opacity: 0, transform: calme ? 'none' : `translateY(${y}px) scale(0.96)` }}
      animate={{ opacity: 1, transform: calme ? 'none' : 'translateY(0px) scale(1)' }}
      transition={{ duration: 0.38, delay: i * 0.05, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function Plaque({ children, couleur, clair, className = '' }: { children: ReactNode; couleur?: string; clair?: string; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-sm font-extrabold ${className}`} style={{ background: clair ?? '#F0F0F0', color: couleur ?? '#5C5C5C' }}>{children}</span>
}
