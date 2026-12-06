import { useState } from 'react';

interface AvatarBadgeProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg';
  alt?: string;
}

const AVATAR_STYLES: Record<
  string,
  { bg: string; face: string; ear: string; cheek: string; snout: string; label: string }
> = {
  owl: { bg: '#FEF3C7', face: '#92400E', ear: '#78350F', cheek: '#FDE68A', snout: '#F59E0B', label: 'Cú' },
  fox: { bg: '#FFEDD5', face: '#EA580C', ear: '#9A3412', cheek: '#FED7AA', snout: '#FFF7ED', label: 'Cáo' },
  cat: { bg: '#CCFBF1', face: '#0F766E', ear: '#115E59', cheek: '#99F6E4', snout: '#F0FDFA', label: 'Mèo' },
  panda: { bg: '#DBEAFE', face: '#F8FAFC', ear: '#0F172A', cheek: '#FDA4AF', snout: '#0F172A', label: 'Gấu' },
};

export function AvatarBadge({ avatarId, size = 'md', alt = 'Nhân vật đại diện' }: AvatarBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-20 h-20' : 'w-12 h-12';

  if (avatarId === 'owl' && !imgFailed) {
    return (
      <img
        src="/src/assets/images/mascot_owl_tutor_1796445418400.jpg"
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-xl object-cover border border-slate-200 bg-amber-50 shrink-0`}
      />
    );
  }

  const palette = AVATAR_STYLES[avatarId] || AVATAR_STYLES.owl;
  const isPanda = avatarId === 'panda';

  return (
    <div
      className={`${sizeClass} rounded-xl border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden`}
      style={{ backgroundColor: palette.bg }}
      aria-label={alt}
    >
      <svg viewBox="0 0 64 64" className="w-5/6 h-5/6" aria-hidden="true">
        {isPanda ? (
          <>
            <circle cx="17" cy="18" r="8" fill={palette.ear} />
            <circle cx="47" cy="18" r="8" fill={palette.ear} />
            <circle cx="32" cy="36" r="19" fill={palette.face} stroke="#CBD5E1" strokeWidth="1.5" />
            <ellipse cx="23" cy="33" rx="6" ry="5" transform="rotate(-15 23 33)" fill={palette.ear} />
            <ellipse cx="41" cy="33" rx="6" ry="5" transform="rotate(15 41 33)" fill={palette.ear} />
            <circle cx="24" cy="33" r="2.2" fill="#FFFFFF" />
            <circle cx="40" cy="33" r="2.2" fill="#FFFFFF" />
            <circle cx="19" cy="41" r="3" fill={palette.cheek} opacity="0.7" />
            <circle cx="45" cy="41" r="3" fill={palette.cheek} opacity="0.7" />
            <ellipse cx="32" cy="39" rx="3.2" ry="2" fill={palette.snout} />
            <path d="M28 44 Q32 47 36 44" stroke="#0F172A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <polygon points="12,24 20,7 30,20" fill={palette.ear} />
            <polygon points="52,24 44,7 34,20" fill={palette.ear} />
            <circle cx="32" cy="36" r="18" fill={palette.face} />
            <ellipse cx="32" cy="42" rx="11" ry="8" fill={palette.snout} />
            <circle cx="24" cy="32" r="3.8" fill="#FFFFFF" />
            <circle cx="40" cy="32" r="3.8" fill="#FFFFFF" />
            <circle cx="24.5" cy="32" r="2" fill="#0F172A" />
            <circle cx="39.5" cy="32" r="2" fill="#0F172A" />
            <circle cx="19" cy="39" r="2.5" fill={palette.cheek} opacity="0.8" />
            <circle cx="45" cy="39" r="2.5" fill={palette.cheek} opacity="0.8" />
            <polygon points="30,38 34,38 32,41" fill="#0F172A" />
            <path d="M27 44 Q32 47 37 44" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
          </>
        )}
      </svg>
    </div>
  );
}
