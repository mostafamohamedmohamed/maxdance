import { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Pause, Play, Plus } from 'lucide-react';
import type { MediaItem, PodcastEpisode } from '../types.ts';
import { formatLongDuration } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface PodcastDetailViewProps {
  podcast: MediaItem;
  isLiked: boolean;
  currentItemId: string | null;
  isPlaying: boolean;
  onBack: () => void;
  onToggleLike: (item: MediaItem) => void;
  onPlayEpisode: (episodeItem: MediaItem, allEpisodeItems: MediaItem[]) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

function buildFallbackEpisodes(podcast: MediaItem): PodcastEpisode[] {
  const templates = [
    {
      title: `Episode 14: Inside the Craft of ${podcast.genre || 'Sound'}`,
      summary: `An intimate studio conversation exploring creative process, enduring hardware, and the subtle habits behind thoughtful production.`,
      durationSec: 2540,
      publishedAt: '2026-12-18',
    },
    {
      title: `Episode 13: Designing Quiet Experiences`,
      summary: `Why restraint, pacing, and clear structure matter more than ever across modern media, workspaces, and everyday listening.`,
      durationSec: 2215,
      publishedAt: '2026-12-11',
    },
    {
      title: `Episode 12: Notes From the Field`,
      summary: `Field recordings, listener letters, and behind-the-scenes stories gathered from studios and independent workshops.`,
      durationSec: 1980,
      publishedAt: '2026-12-04',
    },
    {
      title: `Episode 11: Archival Listening Session`,
      summary: `Revisiting formative works from the past two decades and unpacking why certain recordings age with remarkable warmth.`,
      durationSec: 2790,
      publishedAt: '2026-11-27',
    },
  ];

  return templates.map((t, idx) => ({
    id: `${podcast.id}-ep-${idx + 1}`,
    podcastId: podcast.id,
    podcastTitle: podcast.title,
    podcastArtwork: podcast.artworkUrl,
    creator: podcast.creator,
    title: t.title,
    summary: t.summary,
    audioUrl: podcast.previewUrl || '',
    durationSec: t.durationSec,
    publishedAt: t.publishedAt,
  }));
}

export function PodcastDetailView({
  podcast,
  isLiked,
  currentItemId,
  isPlaying,
  onBack,
  onToggleLike,
  onPlayEpisode,
  onAddToPlaylist,
}: PodcastDetailViewProps) {
  const [episodes, setEpisodes] = useState<PodcastEpisode[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!podcast.feedUrl) {
      setEpisodes(buildFallbackEpisodes(podcast));
      setLoading(false);
      return;
    }

    setLoading(true);
    const params = new URLSearchParams({
      feedUrl: podcast.feedUrl,
      podcastId: podcast.id,
      title: podcast.title,
      creator: podcast.creator,
      artwork: podcast.artworkUrl,
    });

    fetch(`/api/catalog/podcast?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : { episodes: [] }))
      .then((data: { episodes?: PodcastEpisode[] }) => {
        if (!active) return;
        if (Array.isArray(data.episodes) && data.episodes.length > 0) {
          setEpisodes(data.episodes);
        } else {
          setEpisodes(buildFallbackEpisodes(podcast));
        }
      })
      .catch(() => {
        if (active) setEpisodes(buildFallbackEpisodes(podcast));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [podcast]);

  const toMediaItems = (list: PodcastEpisode[]): MediaItem[] =>
    list.map((ep) => ({
      id: ep.id,
      mediaType: 'podcast',
      title: ep.title,
      creator: podcast.title,
      collectionName: podcast.creator,
      artworkUrl: podcast.artworkUrl,
      previewUrl: ep.audioUrl,
      feedUrl: podcast.feedUrl,
      genre: podcast.genre || 'Podcast',
      durationSec: ep.durationSec,
      releaseYear: ep.publishedAt ? ep.publishedAt.slice(0, 4) : podcast.releaseYear,
      description: ep.summary,
    }));

  const mediaEpisodes = toMediaItems(episodes);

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

      {/* Show Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <MediaArtwork
          src={podcast.artworkUrl}
          alt={podcast.title}
          title={podcast.title}
          mediaType="podcast"
          accentHex={podcast.accentHex}
          rounded="xl"
          className="h-44 w-44 sm:h-52 sm:w-52 shadow-xl"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-xs font-medium text-[#A1A9B8]">
            Podcast · {podcast.genre}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {podcast.title}
          </h1>
          <p className="text-sm font-medium text-[#D1D5DB]">{podcast.creator}</p>
          {podcast.description && (
            <p className="max-w-2xl text-sm leading-relaxed text-[#A1A9B8]">{podcast.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (mediaEpisodes.length > 0) {
                  onPlayEpisode(mediaEpisodes[0], mediaEpisodes);
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play latest episode</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLike(podcast)}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isLiked
                  ? 'border-[#22C5A6]/50 bg-[#22C5A6]/10 text-[#22C5A6]'
                  : 'border-white/12 text-white hover:bg-white/[0.06]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              <span>{isLiked ? 'Following' : 'Follow'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Episodes List */}
      <section className="border-t border-white/[0.08] pt-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-white">Episodes</h2>
          <span className="text-xs text-[#707988] tabular-nums">
            {episodes.length} available
          </span>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-lg bg-white/[0.04]" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {episodes.map((ep, idx) => {
              const epItem = mediaEpisodes[idx];
              const active = currentItemId === epItem.id;
              return (
                <article
                  key={ep.id}
                  className="flex flex-col gap-3 py-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5 pr-4">
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(epItem, mediaEpisodes)}
                      className={`text-left text-base font-semibold transition-colors ${
                        active ? 'text-[#22C5A6]' : 'text-white hover:text-[#22C5A6]'
                      }`}
                    >
                      {ep.title}
                    </button>
                    {ep.summary && (
                      <p className="line-clamp-2 max-w-3xl text-sm leading-relaxed text-[#A1A9B8]">
                        {ep.summary}
                      </p>
                    )}
                    <p className="pt-1 text-xs text-[#707988] tabular-nums">
                      {[ep.publishedAt, formatLongDuration(ep.durationSec)].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onAddToPlaylist(epItem)}
                      aria-label={`Add ${ep.title} to playlist`}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayEpisode(epItem, mediaEpisodes)}
                      aria-label={active && isPlaying ? `Pause ${ep.title}` : `Play ${ep.title}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                        active
                          ? 'bg-[#22C5A6] text-[#0B0C0E]'
                          : 'bg-white text-[#0B0C0E] hover:bg-[#22C5A6]'
                      }`}
                    >
                      {active && isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
