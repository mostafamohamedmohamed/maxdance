import { ArrowLeft, Play } from 'lucide-react';
import type { ChartSummary, MediaItem } from '../types.ts';
import { formatLongDuration } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';
import { TrackRow } from './TrackRow.tsx';

interface ChartDetailViewProps {
  chart: ChartSummary;
  currentItemId: string | null;
  isPlaying: boolean;
  isLikedFn: (id: string) => boolean;
  onBack: () => void;
  onPlayTrack: (item: MediaItem, allTracks: MediaItem[]) => void;
  onToggleLike: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

export function ChartDetailView({
  chart,
  currentItemId,
  isPlaying,
  isLikedFn,
  onBack,
  onPlayTrack,
  onToggleLike,
  onAddToPlaylist,
}: ChartDetailViewProps) {
  const totalSec = chart.tracks.reduce((acc, t) => acc + (t.durationSec || 0), 0);
  const covers = chart.coverImages.slice(0, 4);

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
        <div className="relative grid h-44 w-44 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#161920] shadow-xl sm:h-52 sm:w-52">
          {covers.length >= 4 ? (
            covers.map((src, idx) => (
              <MediaArtwork
                key={`${chart.id}-cov-${idx}`}
                src={src}
                alt={chart.title}
                title={chart.title}
                accentHex={chart.accentHex}
                rounded="none"
                className="h-full w-full"
              />
            ))
          ) : (
            <div className="col-span-2 row-span-2">
              <MediaArtwork
                src={covers[0]}
                alt={chart.title}
                title={chart.title}
                accentHex={chart.accentHex}
                rounded="none"
                className="h-full w-full"
              />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <p className="text-xs font-medium text-[#22C5A6]">Featured Chart · {chart.subtitle}</p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {chart.title}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A1A9B8]">{chart.description}</p>
          <p className="text-xs text-[#707988] tabular-nums">
            {chart.tracks.length} tracks{totalSec > 0 ? ` · ${formatLongDuration(totalSec)}` : ''}
          </p>
          <div className="pt-2">
            <button
              type="button"
              disabled={chart.tracks.length === 0}
              onClick={() => {
                if (chart.tracks.length > 0) onPlayTrack(chart.tracks[0], chart.tracks);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play chart</span>
            </button>
          </div>
        </div>
      </div>

      <section className="border-t border-white/[0.08] pt-6">
        {chart.tracks.map((track, idx) => (
          <TrackRow
            key={track.id}
            index={idx}
            item={track}
            isActive={currentItemId === track.id}
            isPlaying={isPlaying}
            isLiked={isLikedFn(track.id)}
            onPlay={(it) => onPlayTrack(it, chart.tracks)}
            onToggleLike={onToggleLike}
            onAddToPlaylist={onAddToPlaylist}
          />
        ))}
      </section>
    </div>
  );
}
