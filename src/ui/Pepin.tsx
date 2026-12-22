// Pépin, la clémentine : mascotte originale des jeux de Noël.
export type Humeur = 'content' | 'surpris' | 'malin' | 'fete' | 'dort' | 'triste'

export function Pepin({ humeur = 'content', taille = 200, className = '' }: { humeur?: Humeur; taille?: number; className?: string }) {
  const o = '#4A2600'
  const pupilles = humeur === 'malin' ? 5 : 0
  return (
    <svg viewBox="0 0 200 210" width={taille} height={taille * 1.05} className={className} aria-hidden style={{ flexShrink: 0, overflow: 'visible' }}>
      <ellipse cx="100" cy="202" rx="52" ry="7" fill="#00000014" />
      <g className="flotte">
        <g stroke="#DC7F00" strokeWidth="11" strokeLinecap="round" fill="none">
          <path d="M78 176v14M122 176v14" />
          {humeur === 'fete' || humeur === 'surpris'
            ? <path d="M34 104C20 92 14 78 16 62M166 104c14-12 20-26 18-42" />
            : humeur === 'malin'
              ? <path d="M36 128c-4 14 6 24 20 22M166 118c14 0 20-8 22-20" />
              : <path d="M32 124c-12 6-16 16-14 28M168 124c12 6 16 16 14 28" />}
        </g>
        <path d="M69 193h18M113 193h18" stroke="#8A4B00" strokeWidth="12" strokeLinecap="round" />
        <circle cx="100" cy="114" r="72" fill="#FF9600" />
        <path d="M100 186a72 72 0 0 0 62-108c4 50-32 88-94 92 9 10 20 16 32 16z" fill="#F08200" />
        <path d="M52 80q10-18 28-24" stroke="#FFC05C" strokeWidth="9" strokeLinecap="round" fill="none" />
        <g fill="#E67A00"><circle cx="150" cy="128" r="2.6" /><circle cx="142" cy="142" r="2.6" /><circle cx="50" cy="136" r="2.6" /><circle cx="60" cy="150" r="2.6" /><circle cx="132" cy="62" r="2.6" /></g>
        {/* feuille et bonnet */}
        <path d="M44 66C48 30 84 12 122 22c26 7 40 24 42 50-12-12-24-14-38-12z" fill="#E02F2F" />
        <path d="M122 22c26 7 40 24 42 50-12-12-24-14-38-12 6-12 4-26-4-38z" fill="#C81E1E" />
        <rect x="36" y="54" width="112" height="20" rx="10" fill="#fff" transform="rotate(-3 92 64)" />
        <circle cx="165" cy="78" r="13" fill="#fff" />
        <path d="M62 34C50 28 44 16 48 4c14 2 22 12 22 26z" fill="#58CC02" /><path d="M50 7q6 14 17 24" stroke="#46A302" strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* yeux */}
        {humeur === 'dort' ? (
          <path d="M58 108q12 9 24 0M116 108q12 9 24 0" stroke={o} strokeWidth="6" fill="none" strokeLinecap="round" />
        ) : (
          <g className="cligne">
            <ellipse cx="72" cy="104" rx="19" ry={humeur === 'surpris' ? 25 : 22} fill="#fff" />
            <ellipse cx="128" cy="104" rx="19" ry={humeur === 'surpris' ? 25 : 22} fill="#fff" />
            <circle cx={76 + pupilles} cy="106" r={humeur === 'surpris' ? 6 : 10} fill={o} />
            <circle cx={124 + pupilles} cy="106" r={humeur === 'surpris' ? 6 : 10} fill={o} />
            {humeur !== 'surpris' && <><circle cx={79 + pupilles} cy="102" r="3.4" fill="#fff" /><circle cx={127 + pupilles} cy="102" r="3.4" fill="#fff" /></>}
            {humeur === 'malin' && <path d="M50 82h44v14L52 90zM150 82h-44v14l42-6z" fill="#FF9600" />}
          </g>
        )}
        {humeur === 'malin' && <path d="M54 86l36 9M146 86l-36 9" stroke={o} strokeWidth="6" strokeLinecap="round" />}
        {humeur === 'triste' && <path d="M56 84l26-8M144 84l-26-8" stroke={o} strokeWidth="6" strokeLinecap="round" />}
        <g fill="#FF6A3D" opacity=".55"><ellipse cx="48" cy="130" rx="9" ry="6" /><ellipse cx="152" cy="130" rx="9" ry="6" /></g>
        {/* bouche */}
        {(humeur === 'content' || humeur === 'dort') && <path d="M84 138q16 14 32 0" stroke={o} strokeWidth="6" fill="none" strokeLinecap="round" />}
        {humeur === 'malin' && <path d="M84 142q20 8 36-8" stroke={o} strokeWidth="6" fill="none" strokeLinecap="round" />}
        {humeur === 'triste' && <path d="M86 148q14-12 28 0" stroke={o} strokeWidth="6" fill="none" strokeLinecap="round" />}
        {humeur === 'surpris' && <ellipse cx="100" cy="148" rx="11" ry="15" fill="#7A2323" />}
        {humeur === 'fete' && <><path d="M76 134h48c0 20-10 30-24 30s-24-10-24-30z" fill="#7A2323" /><path d="M86 156q14-10 28 0-6 8-14 8t-14-8z" fill="#FF7A7A" /><path d="M80 134h40v6H80z" fill="#fff" /></>}
      </g>
    </svg>
  )
}
