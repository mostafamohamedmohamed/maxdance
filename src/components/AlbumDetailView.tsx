import { useEffect, useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import type { AlbumSummary, MediaItem } from '../types.ts';
import { formatLongDuration } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';
import { TrackRow } from './TrackRow.tsx';

interface AlbumDetailViewProps {
  album: AlbumSummary;
  currentItemId: string | null;
  isPlaying: boolean;
  isLikedFn: (id: string) => boolean;
  onBack: () => void;
  onPlayTrack: (item: MediaItem, allTracks: MediaItem[]) => void;
  onToggleLike: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

export function AlbumDetailView({
  album,
  currentItemId,
  isPlaying,
  isLikedFn,
  onBack,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
}: AlbumDetailViewProps) {
  const [tracks, setTracks] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/catalog/album?id=${encodeURIComponent(String(album.collectionId))}`)
      .then((res) => (res.ok ? res.json() : { tracks: [] }))
      .then((data: { tracks?: MediaItem[] }) => {
        if (!active) return;
        setTracks(Array.isArray(data.tracks) ? data.tracks : []);
      })
      .catch(() => {
        if (active) setTracks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [album.collectionId]);

  const totalSec = tracks.reduce((acc, t) => acc + (t.durationSec || 0), 0);

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#A1A9B8] transition-colors hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <MediaArtwork
          src={album.artworkUrl}
          alt={album.title}
          title={album.title}
          mediaType="music"
          rounded="xl"
          className="h-44 w-44 sm:h-52 sm:w-52 shadow-xl"
        />
        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-xs font-medium text-[#A1A9B8]">
            {[album.isSingle ? 'Single' : 'Album', album.genre, album.releaseYear]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {album.title}
          </h1>
          <p className="text-sm text-[#D1D5DB]">
            {album.creator} · {album.trackCount} {album.trackCount === 1 ? 'track' : 'tracks'}
            {totalSec > 0 ? ` · ${formatLongDuration(totalSec)}` : ''}
          </p>
          <div className="pt-2">
            <button
              type="button"
              disabled={tracks.length === 0}
              onClick={() => {
                if (tracks.length > 0) onPlayTrack(tracks[0], tracks);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play {album.isSingle ? 'single' : 'album'}</span>
            </button>
          </div>
        </div>
      </div>

      <section className="border-t border-white/[0.08] pt-6">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#121418] px-6 py-10 text-center">
            <p className="text-sm font-medium text-white">No tracks available right now</p>
            <p className="mt-1 text-xs text-[#707988]">
              Try searching for {album.creator} to stream available releases.
            </p>
          </div>
        ) : (
          <div>
            {tracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                index={idx}
                item={track}
                isActive={currentItemId === track.id}
                isPlaying={isPlaying}
                isLiked={isLikedFn(track.id)}
                onPlay={(it) => onPlayTrack(it, tracks)}
                onToggleLike={onToggleLike}
                onAddToPlaylist={onAddToPlaylist}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
