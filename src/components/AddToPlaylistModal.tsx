import { Plus, X } from 'lucide-react';
import type { MediaItem, PlaylistRecord } from '../types.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface AddToPlaylistModalProps {
  item: MediaItem | null;
  playlists: PlaylistRecord[];
  onClose: () => void;
  onSelectPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreateNew: () => void;
}

export function AddToPlaylistModal({
  item,
  playlists,
  onClose,
  onSelectPlaylist,
  onCreateNew,
}: AddToPlaylistModalProps) {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-pl-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-white/10 bg-[#14171D] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 id="add-pl-title" className="text-base font-semibold text-white">
            Add to playlist
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#A1A9B8] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-lg bg-white/[0.04] p-2.5">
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
            <p className="truncate text-sm font-medium text-white">{item.title}</p>
            <p className="truncate text-xs text-[#A1A9B8]">{item.creator}</p>
          </div>
        </div>

        <div className="cadence-scroll mt-4 max-h-60 space-y-1 overflow-y-auto">
          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                onSelectPlaylist(pl.id, item);
                onClose();
              }}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-[#F3F4F6] transition-colors hover:bg-white/[0.07]"
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-[3px]"
                style={{ backgroundColor: pl.accentTone || '#22C5A6' }}
              />
              <span className="truncate">{pl.name}</span>
            </button>
          ))}

          {playlists.length === 0 && (
            <p className="px-3 py-4 text-center text-sm text-[#707988]">
              No playlists yet. Create one below.
            </p>
          )}
        </div>

        <div className="mt-3 border-t border-white/[0.08] pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateNew();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/[0.07] px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/[0.12]"
          >
            <Plus className="h-4 w-4" />
            <span>New playlist</span>
          </button>
        </div>
      </div>
    </div>
  );
}
