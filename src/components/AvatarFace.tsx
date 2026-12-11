import { DEFAULT_AVATAR, type Avatar } from '../lib/prefs'

export default function AvatarFace({ a, size = 40, label }: { a?: Avatar | null; size?: number; label?: string }) {
  const v = { ...DEFAULT_AVATAR, ...(a ?? {}) }
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="shrink-0 rounded-full">
      <circle cx="32" cy="32" r="32" fill={v.bg} />
      {v.hair === 'long' && <path d="M14 30 Q14 10 32 10 Q50 10 50 30 L52 52 L12 52 Z" fill={v.hairColor} />}
      <path d="M16 64 Q16 46 32 46 Q48 46 48 64 Z" fill="#1F3345" opacity="0.85" />
      <ellipse cx="32" cy="31" rx="13" ry="15" fill={v.skin} />
      {v.hair === 'short' && <path d="M19 27 Q19 14 32 14 Q45 14 45 27 Q40 20 32 21 Q24 20 19 27 Z" fill={v.hairColor} />}
      {v.hair === 'long' && <path d="M19 26 Q22 15 32 15 Q42 15 45 26 Q38 21 32 22 Q26 21 19 26 Z" fill={v.hairColor} />}
      {v.hair === 'bun' && <><circle cx="32" cy="11" r="6" fill={v.hairColor} /><path d="M19 27 Q19 15 32 15 Q45 15 45 27 Q39 21 32 22 Q25 21 19 27 Z" fill={v.hairColor} /></>}
      {v.extra === 'none' && <><circle cx="27" cy="31" r="1.6" fill="#1E2B38" /><circle cx="37" cy="31" r="1.6" fill="#1E2B38" /></>}
      {v.extra === 'glasses' && <><circle cx="27" cy="31" r="4" fill="none" stroke="#1E2B38" strokeWidth="1.5" /><circle cx="37" cy="31" r="4" fill="none" stroke="#1E2B38" strokeWidth="1.5" /><path d="M31 31 h2" stroke="#1E2B38" strokeWidth="1.5" /></>}
      {v.extra === 'mask' && <><rect x="20" y="25" width="24" height="11" rx="5" fill="#C9D8E2" fillOpacity="0.85" stroke="#1F3345" strokeWidth="1.5" /><path d="M20 30 H14 M44 30 H50" stroke="#1F3345" strokeWidth="2" /></>}
      <path d="M28 38 Q32 41 36 38" fill="none" stroke="#1E2B38" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
