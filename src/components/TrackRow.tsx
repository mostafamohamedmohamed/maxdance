import { Heart, Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { MediaItem } from '../types.ts';
import { formatLongDuration, formatTime } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface TrackRowProps {
  index: number;
  item: MediaItem;
  isActive: boolean;
  isPlaying: boolean;
  isLiked: boolean;
  onPlay: (item: MediaItem) => void;
  onToggleLike: (item: MediaItem) => void;
  onAddToPlaylist?: (item: MediaItem) => void;
  onRemove?: (item: MediaItem) => void;
  showType?: boolean;
}

export function TrackRow({
  index,
  item,
  isActive,
  isPlaying,
  isLiked,
  onPlay,
  onToggleLike,
  onAddToPlaylist,
  onRemove,
  showType = false,
}: TrackRowProps) {
  const durationLabel =
    item.mediaType === 'audiobook'
      ? formatLongDuration(item.durationSec)
      : formatTime(item.durationSec);

  const metaLine = [item.creator];
  if (showType) {
    metaLine.push(
      item.mediaType === 'podcast'
        ? 'Podcast'
        : item.mediaType === 'audiobook'
          ? 'Audiobook'
          : 'Song'
    );
  } else if (item.collectionName && item.collectionName !== item.title) {
    metaLine.push(item.collectionName);
  }

  return (
    <div
      className={`group grid grid-cols-[28px_1fr_auto] md:grid-cols-[32px_minmax(0,2fr)_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-white/[0.05] ${
        isActive ? 'bg-white/[0.04]' : ''
      }`}
    >
      {/* Index / Equalizer / Play Trigger */}
      <button
        type="button"
        onClick={() => onPlay(item)}
        aria-label={isActive && isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
        className="flex h-7 w-7 items-center justify-center text-[#707988] hover:text-white"
      >
        {isActive && isPlaying ? (
          <>
            <span className="flex h-3.5 items-end gap-[2px] group-hover:hidden" aria-hidden="true">
              <span className="h-full w-[2.5px] rounded-full bg-[#22C5A6] animate-eq-1" />
              <span className="h-full w-[2.5px] rounded-full bg-[#22C5A6] animate-eq-2" />
              <span className="h-full w-[2.5px] rounded-full bg-[#22C5A6] animate-eq-3" />
            </span>
            <Pause className="hidden h-4 w-4 fill-current text-[#22C5A6] group-hover:block" />
          </>
        ) : (
          <>
            <span
              className={`font-mono text-xs tabular-nums group-hover:hidden ${
                isActive ? 'text-[#22C5A6]' : 'text-[#707988]'
              }`}
            >
              {index + 1}
            </span>
            <Play className="hidden h-4 w-4 fill-current text-white group-hover:block" />
          </>
        )}
      </button>

      {/* Artwork + Title/Creator */}
      <button
        type="button"
        onClick={() => onPlay(item)}
        className="flex min-w-0 items-center gap-3 text-left"
      >
        <MediaArtwork
          src={item.artworkUrl}
          alt={item.title}
          title={item.title}
          mediaType={item.mediaType}
          accentHex={item.accentHex}
          rounded="sm"
          className="h-10 w-10"
        />
        <div className="min-w-0">
          <p
            className={`truncate text-sm font-medium ${
              isActive ? 'text-[#22C5A6]' : 'text-[#F3F4F6]'
            }`}
          >
            {item.title}
          </p>
          <p className="truncate text-xs text-[#A1A9B8]">{metaLine.join(' · ')}</p>
        </div>
      </button>

      {/* Genre / Year (Desktop) */}
      <div className="hidden min-w-0 md:block">
        <p className="truncate text-xs text-[#707988]">
          {[item.genre, item.releaseYear].filter(Boolean).join(' · ')}
        </p>
      </div>

      {/* Actions + Duration */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => onToggleLike(item)}
          aria-label={isLiked ? `Remove ${item.title} from saved` : `Save ${item.title}`}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/[0.06] ${
            isLiked
              ? 'text-[#22C5A6]'
              : 'text-[#707988] opacity-60 hover:text-white group-hover:opacity-100'
          }`}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
        </button>

        {onAddToPlaylist && (
          <button
            type="button"
            onClick={() => onAddToPlaylist(item)}
            aria-label={`Add ${item.title} to playlist`}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-[#707988] opacity-60 transition-colors hover:bg-white/[0.06] hover:text-white group-hover:opacity-100 sm:flex"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(item)}
            aria-label={`Remove ${item.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-[#707988] opacity-60 transition-colors hover:bg-white/[0.06] hover:text-rose-400 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}

        <span className="w-14 text-right font-mono text-xs text-[#707988] tabular-nums">
          {durationLabel}
        </span>
      </div>
    </div>
  );
}
