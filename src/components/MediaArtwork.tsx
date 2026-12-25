import { useEffect, useState } from 'react';
import { BookOpen, Disc3, Mic } from 'lucide-react';
import type { MediaType } from '../types.ts';

interface MediaArtworkProps {
  src?: string;
  alt: string;
  title: string;
  mediaType?: MediaType;
  accentHex?: string;
  aspect?: 'square' | 'book';
  className?: string;
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

const FALLBACK_PALETTES = [
  ['#162229', '#0D1317', '#22C5A6'],
  ['#231E18', '#110F0D', '#C8A464'],
  ['#18202B', '#0E1218', '#6E8BA3'],
  ['#1B2420', '#0F1412', '#5BA88F'],
  ['#201E26', '#111015', '#8C84A8'],
  ['#1E2226', '#101215', '#8598A6'],
];

function pickPalette(seed: string, accentHex?: string): [string, string, string] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const base = FALLBACK_PALETTES[Math.abs(hash) % FALLBACK_PALETTES.length];
  return [base[0], base[1], accentHex || base[2]];
}

const ROUND_CLASS: Record<NonNullable<MediaArtworkProps['rounded']>, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
};

export function MediaArtwork({
  src,
  alt,
  title,
  mediaType = 'music',
  accentHex,
  aspect = 'square',
  className = '',
  rounded = 'md',
}: MediaArtworkProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);
  const [bgA, bgB, accent] = pickPalette(title || 'maxdance', accentHex);
  const aspectClass = aspect === 'book' ? 'aspect-[3/4]' : 'aspect-square';
  const showFallback = !src || failed;

  const initials = (title || 'M')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={`relative overflow-hidden bg-[#181B21] shrink-0 select-none ${aspectClass} ${ROUND_CLASS[rounded]} ${className}`}
    >
      {!showFallback ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className="relative flex h-full w-full flex-col justify-between p-[14%]"
          style={{
            background: `linear-gradient(145deg, ${bgA} 0%, ${bgB} 100%)`,
          }}
        >
          {/* Minimalist geometric acoustic lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
            preserveAspectRatio="none"
          >
            <circle cx="84" cy="20" r="36" fill="none" stroke={accent} strokeWidth="0.8" />
            <circle cx="84" cy="20" r="52" fill="none" stroke={accent} strokeWidth="0.5" />
            <line x1="0" y1="78" x2="100" y2="78" stroke={accent} strokeWidth="0.5" />
          </svg>

          <div className="relative flex items-center justify-between" style={{ color: accent }}>
            {mediaType === 'podcast' ? (
              <Mic className="h-[18%] min-h-[14px] w-[18%] min-w-[14px] max-h-[22px] max-w-[22px]" />
            ) : mediaType === 'audiobook' ? (
              <BookOpen className="h-[18%] min-h-[14px] w-[18%] min-w-[14px] max-h-[22px] max-w-[22px]" />
            ) : (
              <Disc3 className="h-[18%] min-h-[14px] w-[18%] min-w-[14px] max-h-[22px] max-w-[22px]" />
            )}
          </div>

          <div className="relative">
            <span
              className="block font-semibold tracking-tight text-white/90"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(0.8rem, 2.2vw, 1.35rem)',
                lineHeight: 1.05,
              }}
            >
              {initials || 'C'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
