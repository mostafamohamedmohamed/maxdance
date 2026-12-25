import { ArrowLeft, Bookmark, Pause, Play, Plus } from 'lucide-react';
import type { AudiobookChapter, MediaItem } from '../types.ts';
import { formatLongDuration, formatTime } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface AudiobookDetailViewProps {
  book: MediaItem;
  isLiked: boolean;
  currentItemId: string | null;
  isPlaying: boolean;
  progressSec: number;
  onBack: () => void;
  onToggleLike: (item: MediaItem) => void;
  onPlayChapter: (chapterItem: MediaItem, allChapterItems: MediaItem[]) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

function getChapters(book: MediaItem): AudiobookChapter[] {
  if (book.chapters && book.chapters.length > 0) return book.chapters;
  const total = Math.max(3600, book.durationSec || 14400);
  const per = Math.round(total / 5);
  return [
    { id: `${book.id}-ch-1`, number: 1, title: 'Opening & Introduction', durationSec: Math.round(per * 0.7), previewUrl: book.previewUrl },
    { id: `${book.id}-ch-2`, number: 2, title: 'Part I: Foundations', durationSec: per },
    { id: `${book.id}-ch-3`, number: 3, title: 'Part II: Turning Points', durationSec: per },
    { id: `${book.id}-ch-4`, number: 4, title: 'Part III: Deep Dive', durationSec: per },
    { id: `${book.id}-ch-5`, number: 5, title: 'Epilogue & Closing Notes', durationSec: Math.round(per * 0.8) },
  ];
}

export function AudiobookDetailView({
  book,
  isLiked,
  currentItemId,
  isPlaying,
  progressSec,
  onBack,
  onToggleLike,
  onPlayChapter,
  onAddToPlaylist,
}: AudiobookDetailViewProps) {
  const chapters = getChapters(book);
  const chapterMedia: MediaItem[] = chapters.map((ch) => ({
    id: ch.id,
    mediaType: 'audiobook',
    title: `${ch.number}. ${ch.title}`,
    creator: book.creator,
    collectionName: book.title,
    artworkUrl: book.artworkUrl,
    previewUrl: ch.previewUrl || (ch.number === 1 ? book.previewUrl : ''),
    feedUrl: '',
    genre: book.genre || 'Audiobook',
    durationSec: ch.durationSec,
    releaseYear: book.releaseYear,
    description: book.description,
    isPreview: Boolean((ch.previewUrl || (ch.number === 1 && book.previewUrl)) && book.isPreview),
  }));

  const progressPct =
    book.durationSec > 0 ? Math.min(100, Math.round((progressSec / book.durationSec) * 100)) : 0;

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

      {/* Book Header */}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
        <MediaArtwork
          src={book.artworkUrl}
          alt={book.title}
          title={book.title}
          mediaType="audiobook"
          accentHex={book.accentHex}
          aspect="book"
          rounded="xl"
          className="w-44 sm:w-48 shadow-xl"
        />

        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-xs font-medium text-[#A1A9B8]">
            {[ 'Audiobook', book.genre, book.releaseYear ].filter(Boolean).join(' · ')}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {book.title}
          </h1>
          <p className="text-sm font-medium text-[#D1D5DB]">
            {book.creator} · {formatLongDuration(book.durationSec)}
          </p>
          {book.description && (
            <p className="max-w-2xl text-sm leading-relaxed text-[#A1A9B8]">{book.description}</p>
          )}

          {progressPct > 0 && (
            <div className="max-w-sm pt-1">
              <div className="mb-1 flex justify-between text-xs text-[#A1A9B8] tabular-nums">
                <span>Listening progress</span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.12]">
                <div className="h-full bg-[#22C5A6]" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onPlayChapter(chapterMedia[0], chapterMedia)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{progressPct > 0 ? 'Continue listening' : 'Start chapter 1'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLike(book)}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                isLiked
                  ? 'border-[#22C5A6]/50 bg-[#22C5A6]/10 text-[#22C5A6]'
                  : 'border-white/12 text-white hover:bg-white/[0.06]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              <span>{isLiked ? 'Saved' : 'Save book'}</span>
            </button>
            <button
              type="button"
              onClick={() => onAddToPlaylist(book)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add to playlist</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chapters */}
      <section className="border-t border-white/[0.08] pt-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-white">Chapters</h2>
          <span className="text-xs text-[#707988] tabular-nums">{chapters.length} chapters</span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {chapters.map((ch, idx) => {
            const item = chapterMedia[idx];
            const active = currentItemId === item.id;
            return (
              <div
                key={ch.id}
                className="group flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-white/[0.03] px-2 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() => onPlayChapter(item, chapterMedia)}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-mono text-xs text-[#A1A9B8] tabular-nums group-hover:bg-[#22C5A6] group-hover:text-[#0B0C0E]">
                    {active && isPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <span className="group-hover:hidden">{ch.number}</span>
                    )}
                    {!(active && isPlaying) && (
                      <Play className="hidden h-3.5 w-3.5 fill-current translate-x-[0.5px] group-hover:block" />
                    )}
                  </span>
                  <span
                    className={`truncate text-sm font-medium ${
                      active ? 'text-[#22C5A6]' : 'text-[#F3F4F6]'
                    }`}
                  >
                    {ch.title}
                  </span>
                </button>
                <span className="shrink-0 font-mono text-xs text-[#707988] tabular-nums">
                  {formatTime(ch.durationSec)}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
