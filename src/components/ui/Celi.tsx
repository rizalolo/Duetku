export type CeliMood = 'smile' | 'proud' | 'worried'

interface CeliProps {
  mood?: CeliMood
  size?: number
  className?: string
}

/**
 * Celi — celengan ayam kuning, karakter orisinal.
 * Ekspresi: smile (ceria), proud (bangga, mata menyipit senang), worried (cemas, alis miring + keringat).
 */
export function Celi({ mood = 'smile', size = 96, className = '' }: CeliProps) {
  const ink = '#14213d'
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={`Celi, maskot (${mood})`}
    >
      {/* koin masuk celengan */}
      <circle cx="60" cy="17" r="11" fill="#f5b82e" />
      <circle cx="60" cy="17" r="6.5" fill="none" stroke="#d98f0a" strokeWidth="2" />
      {/* kaki */}
      <ellipse cx="48" cy="109" rx="8" ry="3.6" fill="#f08a1f" />
      <ellipse cx="72" cy="109" rx="8" ry="3.6" fill="#f08a1f" />
      {/* sayap */}
      <ellipse cx="19" cy="70" rx="8.5" ry="14" fill="#f7a823" transform={mood === 'proud' ? 'rotate(14 19 70)' : undefined} />
      <ellipse cx="101" cy="70" rx="8.5" ry="14" fill="#f7a823" transform={mood === 'proud' ? 'rotate(-14 101 70)' : undefined} />
      {/* badan */}
      <ellipse cx="60" cy="68" rx="41" ry="38" fill="#ffd34d" />
      <ellipse cx="60" cy="84" rx="25" ry="17" fill="#ffe9a8" />
      {/* lubang koin */}
      <rect x="40" y="26" width="40" height="7" rx="3.5" fill={ink} />
      {/* pipi */}
      <ellipse cx="36" cy="70" rx="7" ry="4.5" fill="#ff9db4" opacity="0.85" />
      <ellipse cx="84" cy="70" rx="7" ry="4.5" fill="#ff9db4" opacity="0.85" />
      {/* mata + alis per ekspresi */}
      {mood === 'proud' ? (
        <>
          <path d="M39 59 q7 -8 14 0" fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M67 59 q7 -8 14 0" fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="46" cy="58" rx={mood === 'worried' ? 5.2 : 4.4} ry={mood === 'worried' ? 6.4 : 5.4} fill={ink} />
          <ellipse cx="74" cy="58" rx={mood === 'worried' ? 5.2 : 4.4} ry={mood === 'worried' ? 6.4 : 5.4} fill={ink} />
          <circle cx="47.6" cy="55.8" r="1.7" fill="#fff" />
          <circle cx="75.6" cy="55.8" r="1.7" fill="#fff" />
        </>
      )}
      {mood === 'worried' && (
        <>
          <path d="M38 51 L53 45" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          <path d="M82 51 L67 45" stroke={ink} strokeWidth="3" strokeLinecap="round" />
          {/* keringat */}
          <path d="M96 36 q-5 8 0 11 q5 -3 0 -11z" fill="#8ec9ff" />
        </>
      )}
      {/* paruh */}
      <path d="M54 67 h12 l-6 8 z" fill="#f4811f" />
      {/* mulut */}
      {mood === 'worried' ? (
        <path d="M52 82 q4 -3 8 0 q4 3 8 0" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <path d="M54 79 q6 5 12 0" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  )
}

/** Avatar bulat kecil (header Beranda) */
export function CeliAvatar({ size = 44, mood = 'smile' }: { size?: number; mood?: CeliMood }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-brand-soft shrink-0 overflow-hidden"
      style={{ width: size, height: size }}
    >
      <Celi mood={mood} size={size * 0.9} />
    </span>
  )
}
