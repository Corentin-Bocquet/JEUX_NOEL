export const LAMPES = ['#FF4B4B', '#FFC800', '#1CB0F6', '#FF86D0', '#FF9600']

const n1 = (v: number) => Math.round(v * 10) / 10
type Etage = { haut: number; bas: number; d: number; pointes: number }
/** Du pied vers la cime : chaque étage recouvre le précédent. */
const ETAGES: Etage[] = [
  { haut: 690, bas: 992, d: 508, pointes: 11 },
  { haut: 540, bas: 838, d: 424, pointes: 9 },
  { haut: 408, bas: 688, d: 342, pointes: 8 },
  { haut: 296, bas: 540, d: 256, pointes: 6 },
  { haut: 206, bas: 396, d: 166, pointes: 4 },
]
const VERTS = [['#2B7A12', '#236710'], ['#318A14', '#287512'], ['#389A17', '#2D8314'], ['#40AA1A', '#349117'], ['#4ABB1E', '#3C9F19']]

/** Le bas d'un étage : une rangée de branches qui retombent en pointe, relevées sur les côtés. */
function bord({ bas, d, pointes }: Etage, dy = 0, serre = 1) {
  const l = (2 * d * serre) / pointes
  const y = (x: number) => bas + dy - 46 * (x / d) ** 2
  let p = ''
  for (let i = 0; i < pointes; i++) {
    const a = d * serre - i * l, c = a - l / 2, b = a - l
    p += `Q${n1(a - l * 0.06)} ${n1(y(c) - 14)} ${n1(c)} ${n1(y(c))}Q${n1(b + l * 0.06)} ${n1(y(c) - 14)} ${n1(b)} ${n1(y(b) - 40)}`
  }
  return { depart: `${n1(d * serre)} ${n1(y(d * serre) - 40)}`, p }
}
function forme(e: Etage, dy = 0) {
  const { depart, p } = bord(e, dy), h = e.bas - e.haut
  return `M0 ${e.haut + dy}C${n1(e.d * 0.16)} ${n1(e.haut + dy + h * 0.42)} ${n1(e.d * 0.58)} ${n1(e.haut + dy + h * 0.66)} ${depart}${p}C${n1(-e.d * 0.58)} ${n1(e.haut + dy + h * 0.66)} ${n1(-e.d * 0.16)} ${n1(e.haut + dy + h * 0.42)} 0 ${e.haut + dy}Z`
}

function Branches({ e, i, lampes }: { e: Etage; i: number; lampes?: number }) {
  const [clair, sombre] = VERTS[i]
  const f = forme(e), dessus = ETAGES[i + 1]
  const rangs = [0.34, 0.62].map((t) => bord({ ...e, bas: e.bas - (e.bas - e.haut) * t * 0.78, d: e.d * (1 - t * 0.72), pointes: Math.max(2, e.pointes - Math.round(t * 5)) }, 0, 0.86))
  const n = e.pointes - 1
  return (
    <g>
      <clipPath id={`sapin-${i}`}><path d={f} /></clipPath>
      {/* Le givre dépasse sous le vert. */}
      <path d={f} fill="#E4FAFF" stroke="#E4FAFF" strokeWidth="14" strokeLinejoin="round" />
      <g clipPath={`url(#sapin-${i})`}>
        <path d={forme(e, -15)} fill={clair} stroke={clair} strokeWidth="6" strokeLinejoin="round" />
        <path d={forme(e, -15)} fill={sombre} clipPath="url(#sapin-droite)" />
        {rangs.map((r, k) => <path key={k} d={`M${r.depart}${r.p}`} fill="none" stroke={i > 2 ? '#7AD94B' : '#5CBB33'} strokeOpacity={0.5} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />)}
        {/* L'ombre portée de l'étage du dessus. */}
        {dessus && <path d={forme(dessus, 26)} fill="#164A08" fillOpacity=".5" stroke="#164A08" strokeOpacity="0" />}
      </g>
      {/* La guirlande de l'étage, sous les boules des joueurs. */}
      <path d={`M${-e.d * 0.86} ${e.bas - 74}Q0 ${e.bas + 14} ${e.d * 0.86} ${e.bas - 74}`} fill="none" stroke="#174D08" strokeWidth="5" strokeLinecap="round" />
      {Array.from({ length: n }, (_, z) => {
        const u = (z + 0.5) / n, x = e.d * 0.86 * (2 * u - 1), y = e.bas - 74 + 2 * 88 * u * (1 - u)
        return <Ampoule key={z} x={x} y={y} i={z + i} eteinte={lampes !== undefined && z >= lampes} neuve={lampes !== undefined} />
      })}
    </g>
  )
}

export const Ampoule = ({ x, y, i, eteinte = false, neuve = false }: { x: number; y: number; i: number; eteinte?: boolean; neuve?: boolean }) => (
  <g transform={`translate(${n1(x)} ${n1(y)})`}>
    <g key={String(eteinte)} className={neuve && !eteinte ? 'allumee' : undefined} transform={neuve ? 'scale(2.2)' : undefined}>
      <rect x="-5" y="-3" width="10" height="9" rx="2" fill="#174D08" />
      <path className={eteinte ? undefined : 'lampe'} style={{ animationDelay: `${(i % 5) * -0.5}s` }} d="M-7 6h14c5 8 1 19-7 23-8-4-12-15-7-23z" fill={eteinte ? '#1D5A0C' : LAMPES[i % 5]} />
      {!eteinte && <path d="M-3 11q-2 5 0 9" stroke="#fff" strokeOpacity=".8" strokeWidth="2.6" strokeLinecap="round" fill="none" />}
    </g>
  </g>
)

/** Étoile à facettes : une moitié claire, une moitié foncée par branche. */
function Etoile({ eteinte = false }: { eteinte?: boolean }) {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (-90 + i * 36) * Math.PI / 180, r = i % 2 ? 26 : 60; return [n1(r * Math.cos(a)), n1(r * Math.sin(a))] })
  return (
    <g transform="translate(960 220) scale(.84)">
      <path d={`M${p.map((q) => q.join(' ')).join('L')}Z`} fill={eteinte ? '#D5D5D5' : '#FFC800'} stroke={eteinte ? '#B4B4B4' : '#E08A00'} strokeWidth="12" strokeLinejoin="round" />
      {p.map((q, i) => <path key={i} d={`M0 0L${q.join(' ')}L${p[(i + 1) % 10].join(' ')}Z`} fill={eteinte ? (i % 2 ? '#EDEDED' : '#D5D5D5') : i % 2 ? '#FFE05C' : '#FFB800'} />)}
    </g>
  )
}

const PAQUETS = [[70, 850, 190, 180, '#1CB0F6', '#1489C4', '#fff'], [228, 912, 150, 118, '#FF4B4B', '#D33131', '#FFC800'], [1556, 900, 160, 130, '#CE82FF', '#A55BDB', '#fff'], [1684, 838, 180, 192, '#FF9600', '#D87500', '#fff']] as const
/** Au pied du sapin, de chaque côté. */
const Cadeaux = () => PAQUETS.map(([x, y, l, h, c, o, r]) => {
  const m = x + l / 2
  return (
    <g key={x}>
      <rect x={x} y={y} width={l} height={h} rx="14" fill={c} />
      <path d={`M${x + l * 0.74} ${y}h${l * 0.26 - 14}q14 0 14 14v${h - 28}q0 14-14 14h${-l * 0.26 + 14}z`} fill={o} />
      <rect x={m - 13} y={y} width="26" height={h} fill={r} />
      <rect x={x - 8} y={y + 34} width={l + 16} height="12" fill="#00000026" />
      <rect x={x - 9} y={y} width={l + 18} height="38" rx="10" fill={c} /><path d={`M${x + l * 0.74} ${y}h${l * 0.26 - 1}q10 0 10 10v18q0 10-10 10h${-l * 0.26 + 1}z`} fill={o} />
      <rect x={m - 13} y={y} width="26" height="38" fill={r} />
      <g stroke={r === '#fff' ? '#D9E3EA' : '#E08A00'} strokeWidth="4" fill={r} strokeLinejoin="round">
        <path d={`M${m} ${y - 2}c-10-34-46-50-58-34-12 18 20 38 58 34z`} /><path d={`M${m} ${y - 2}c10-34 46-50 58-34 12 18-20 38-58 34z`} />
        <rect x={m - 13} y={y - 18} width="26" height="24" rx="8" />
      </g>
    </g>
  )
})

/** Le sapin du Killer et ses cadeaux, en 1920 x 1080. Les boules des joueurs viennent par-dessus. */
export function Sapin() {
  return (
    <>
      <Cadeaux />
      <clipPath id="sapin-droite"><path d="M36 0C70 400 20 700 150 1080H700V0z" /></clipPath>
      <path d="M912 940h96l8 60h-112z" fill="#8A5A2B" /><path d="M968 940h40l8 60h-44z" fill="#6E4520" />
      <path d="M850 1000h220l-22 66q-4 12-16 12H888q-12 0-16-12z" fill="#E02F2F" /><path d="M985 1000h85l-22 66q-4 12-16 12h-44z" fill="#B82020" />
      <rect x="838" y="990" width="244" height="26" rx="13" fill="#FFC800" />
      <g transform="translate(960 0)">{ETAGES.map((e, i) => <Branches key={i} e={e} i={i} />)}</g>
      <Etoile />
    </>
  )
}

/** Le nombre de joueurs qui allume tout le sapin du menu, étoile comprise. */
const COMPLET = 14
/** Le sapin du menu : chaque arrivée allume deux ou trois lampes de plus, du pied vers la cime. */
export function SapinMenu({ n, largeur }: { n: number; largeur: number }) {
  const total = ETAGES.reduce((s, e) => s + e.pointes - 1, 0)
  let reste = Math.round(total * Math.min(1, n / COMPLET))
  return (
    <svg data-dessin aria-hidden viewBox="440 130 1040 960" width={largeur} className="shrink-0">
      <path d="M912 940h96l8 60h-112z" fill="#8A5A2B" />
      <path d="M850 1000h220l-22 66q-4 12-16 12H888q-12 0-16-12z" fill="#E02F2F" /><rect x="838" y="990" width="244" height="26" rx="13" fill="#FFC800" />
      <g transform="translate(960 0)">{ETAGES.map((e, i) => { const l = Math.min(e.pointes - 1, reste); reste -= l; return <Branches key={i} e={e} i={i} lampes={l} /> })}</g>
      <Etoile eteinte={n < COMPLET} />
    </svg>
  )
}
