import { Pause, Play } from 'lucide-react';
import type { MediaItem } from '../types.ts';
import { formatLongDuration } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface MediaCardProps {
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  onPlay: (item: MediaItem) => void;
  onOpen?: (item: MediaItem) => void;
}

export function MediaCard({ item, isActive, isPlaying, onPlay, onOpen }: MediaCardProps) {
  const handleCardClick = () => {
    if (onOpen && (item.mediaType === 'podcast' || item.mediaType === 'audiobook')) {
      onOpen(item);
    } else {
      onPlay(item);
    }
  };

  const subtitleParts = [item.creator];
  if (item.mediaType === 'audiobook' && item.durationSec > 0) {
    subtitleParts.push(formatLongDuration(item.durationSec));
  } else if (item.genre) {
    subtitleParts.push(item.genre);
  }

  return (
    <article className="group flex flex-col">
      <div className="relative">
        <button
          type="button"
          onClick={handleCardClick}
          className="block w-full text-left focus-visible:ring-2 focus-visible:ring-[#22C5A6] rounded-lg"
          aria-label={
            item.mediaType === 'music' ? `Play ${item.title}` : `Open ${item.title}`
          }
        >
          <MediaArtwork
            src={item.artworkUrl}
            alt={item.title}
            title={item.title}
            mediaType={item.mediaType}
            accentHex={item.accentHex}
            aspect={item.mediaType === 'audiobook' ? 'book' : 'square'}
            rounded="lg"
            className="w-full transition-transform duration-200 group-hover:scale-[1.015]"
          />
        </button>

        {/* Tactile play overlay button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPlay(item);
          }}
          aria-label={isActive && isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
          className={`absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#22C5A6] text-[#0B0C0E] shadow-lg transition-all duration-150 hover:scale-105 hover:bg-[#2DD4B5] ${
            isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
          }`}
        >
          {isActive && isPlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current translate-x-[1px]" />
          )}
        </button>
      </div>

      <div className="mt-2.5 min-w-0">
        <button
          type="button"
          onClick={handleCardClick}
          className={`block w-full truncate text-left text-sm font-semibold leading-snug transition-colors ${
            isActive ? 'text-[#22C5A6]' : 'text-[#F3F4F6] group-hover:text-white'
          }`}
        >
          {item.title}
        </button>
        <p className="mt-0.5 truncate text-xs text-[#A1A9B8]">
          {subtitleParts.join(' · ')}
        </p>
      </div>
    </article>
  );
}
