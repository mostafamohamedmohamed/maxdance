import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Disc3,
  Heart,
  ListMusic,
  ListPlus,
  Maximize2,
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MediaItem, PlaylistRecord, RepeatMode } from '../types.ts';
import { formatTime } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface PlayerBarProps {
  currentItem: MediaItem | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackRate: number;
  isLiked: boolean;
  queueOpen: boolean;
  queueCount: number;
  playlists: PlaylistRecord[];
  sleepMinutesLeft: number | null;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onCycleRate: () => void;
  onToggleLike: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
  onQuickAddToPlaylist: (playlistId: string, item: MediaItem) => void;
  onCreatePlaylist: () => void;
  onToggleQueue: () => void;
  onSetSleepTimer: (minutes: number | null) => void;
  onOpenCurrent?: (item: MediaItem) => void;
}

const SLEEP_OPTIONS = [null, 15, 30, 60];

export function PlayerBar({
  currentItem,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  playbackRate,
  isLiked,
  queueOpen,
  queueCount,
  playlists,
  sleepMinutesLeft,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onCycleRate,
  onToggleLike,
  onAddToPlaylist,
  onQuickAddToPlaylist,
  onCreatePlaylist,
  onToggleQueue,
  onSetSleepTimer,
  onOpenCurrent,
}: PlayerBarProps) {
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [expandedListMenuOpen, setExpandedListMenuOpen] = useState(false);

  const listMenuRef = useRef<HTMLDivElement | null>(null);
  const expandedListMenuRef = useRef<HTMLDivElement | null>(null);
  const sleepMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (listMenuOpen && listMenuRef.current && !listMenuRef.current.contains(target)) {
        setListMenuOpen(false);
      }
      if (
        expandedListMenuOpen &&
        expandedListMenuRef.current &&
        !expandedListMenuRef.current.contains(target)
      ) {
        setExpandedListMenuOpen(false);
      }
      if (sleepMenuOpen && sleepMenuRef.current && !sleepMenuRef.current.contains(target)) {
        setSleepMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setListMenuOpen(false);
        setExpandedListMenuOpen(false);
        setSleepMenuOpen(false);
        setExpanded(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [listMenuOpen, expandedListMenuOpen, sleepMenuOpen]);

  const safeDuration = Math.max(1, duration || currentItem?.durationSec || 240);
  const pct = currentItem ? Math.min(100, Math.max(0, (currentTime / safeDuration) * 100)) : 0;
  const volumePct = muted ? 0 : Math.round(volume * 100);

  const renderListPopover = (close: () => void, positionClass: string) => (
    <div
      role="menu"
      className={`absolute z-50 w-56 rounded-xl border border-white/12 bg-[#161920] p-1.5 shadow-2xl ${positionClass}`}
    >
      <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-[#707988]">
        {currentItem ? currentItem.title : 'List controls'}
      </p>

      {currentItem && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleLike(currentItem);
              close();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-colors hover:bg-white/[0.08]"
          >
            <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current text-[#22C5A6]' : ''}`} />
            <span>{isLiked ? 'Remove from saved' : 'Save to library'}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              close();
              onAddToPlaylist(currentItem);
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-colors hover:bg-white/[0.08]"
          >
            <ListPlus className="h-3.5 w-3.5 text-[#22C5A6]" />
            <span>Add to playlist...</span>
          </button>
        </>
      )}

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          close();
          if (expanded) setExpanded(false);
          onToggleQueue();
        }}
        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#F3F4F6] transition-colors hover:bg-white/[0.08]"
      >
        <span className="inline-flex items-center gap-2.5">
          <ListMusic className="h-3.5 w-3.5" />
          <span>{queueOpen ? 'Hide queue' : 'View queue'}</span>
        </span>
        <span className="font-mono text-[11px] text-[#707988] tabular-nums">{queueCount}</span>
      </button>

      {currentItem && playlists.length > 0 && (
        <div className="mt-1 border-t border-white/[0.08] pt-1">
          <p className="px-2.5 py-1 text-[11px] font-medium text-[#707988]">Quick add</p>
          <div className="cadence-scroll max-h-36 overflow-y-auto">
            {playlists.slice(0, 6).map((pl) => (
              <button
                key={pl.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onQuickAddToPlaylist(pl.id, currentItem);
                  close();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#D1D5DB] transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: pl.accentTone || '#22C5A6' }}
                />
                <span className="truncate">{pl.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-1 border-t border-white/[0.08] pt-1">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            close();
            onCreatePlaylist();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#A1A9B8] transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New playlist</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Expanded Now Playing Card Modal */}
      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded player bar"
          onClick={() => setExpanded(false)}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#121418] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
            <div className="mb-6 flex items-center justify-between">
              <span className="text-xs font-medium text-[#707988]">Now playing</span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Minimize player"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#A1A9B8] transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            {/* Cover Artwork */}
            <div className="mx-auto mb-6 max-w-[260px]">
              {currentItem ? (
                <MediaArtwork
                  src={currentItem.artworkUrl}
                  alt={currentItem.title}
                  title={currentItem.title}
                  mediaType={currentItem.mediaType}
                  accentHex={currentItem.accentHex}
                  aspect={currentItem.mediaType === 'audiobook' ? 'book' : 'square'}
                  rounded="xl"
                  className="w-full shadow-2xl"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-white/[0.07] bg-[#181B21]">
                  <Disc3 className="h-16 w-16 text-[#22C5A6]/60" />
                </div>
              )}
            </div>

            {/* Title, Artist & Save Heart */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold tracking-tight text-white">
                  {currentItem ? currentItem.title : 'Ready to listen'}
                </h2>
                <p className="mt-0.5 truncate text-sm text-[#A1A9B8]">
                  {currentItem ? currentItem.creator : 'Press play to begin the featured session'}
                </p>
              </div>
              {currentItem && (
                <button
                  type="button"
                  onClick={() => onToggleLike(currentItem)}
                  aria-label={isLiked ? 'Remove from saved' : 'Save to library'}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/[0.08] ${
                    isLiked ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>

            {/* Seek Slider + Timestamps */}
            <div className="mt-6">
              <div className="relative flex items-center">
                <div className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-white/[0.14]">
                  <div className="h-full bg-[#22C5A6]" style={{ width: `${pct}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={safeDuration}
                  step={0.5}
                  disabled={!currentItem}
                  value={currentItem ? Math.min(currentTime, safeDuration) : 0}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  aria-label="Seek playback position"
                  className="cadence-range absolute inset-0 h-5 w-full disabled:cursor-not-allowed"
                />
              </div>

              <div className="mt-2 flex items-center justify-between font-mono text-xs text-[#707988] tabular-nums">
                <span>{formatTime(currentItem ? currentTime : 0)}</span>
                <span>{formatTime(currentItem ? safeDuration : 0)}</span>
              </div>
            </div>

            {/* Floating Control List Button row aligned right above transport */}
            <div className="mt-2 flex justify-end">
              <div className="relative" ref={expandedListMenuRef}>
                <button
                  type="button"
                  onClick={() => setExpandedListMenuOpen((prev) => !prev)}
                  aria-label="Player list controls"
                  aria-expanded={expandedListMenuOpen}
                  aria-haspopup="menu"
                  title="Add to list & queue controls"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-150 ${
                    expandedListMenuOpen
                      ? 'border-[#22C5A6] bg-[#22C5A6]/15 text-[#22C5A6]'
                      : 'border-white/15 bg-[#0B0C0E] text-[#E5E7EB] hover:border-[#22C5A6]/60 hover:text-[#22C5A6]'
                  }`}
                >
                  <ListPlus className="h-4 w-4" />
                </button>

                {expandedListMenuOpen &&
                  renderListPopover(() => setExpandedListMenuOpen(false), 'bottom-11 right-0')}
              </div>
            </div>

            {/* Centered Large Transport Controls */}
            <div className="mt-2 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle shuffle"
                aria-pressed={shuffle}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/[0.06] ${
                  shuffle ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
              >
                <SkipBack className="h-5 w-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-[#22C5A6] text-[#0B0C0E] shadow-lg transition-transform duration-150 hover:scale-105 hover:bg-[#2DD4B5]"
              >
                {isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="h-6 w-6 fill-current translate-x-[1.5px]" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
              >
                <SkipForward className="h-5 w-5 fill-current" />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/[0.06] ${
                  repeat !== 'off' ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                {repeat === 'one' ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Footer Utility Bar */}
            <div className="mt-7 flex items-center justify-between border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={onCycleRate}
                className={`rounded-md px-2 py-1 font-mono text-xs tabular-nums transition-colors hover:bg-white/[0.06] ${
                  playbackRate !== 1 ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                {playbackRate}x
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  className="text-[#A1A9B8] hover:text-white"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <div className="relative flex w-24 items-center">
                  <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-white/[0.14]">
                    <div className="h-full bg-[#F3F4F6]" style={{ width: `${volumePct}%` }} />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={muted ? 0 : volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    aria-label="Volume"
                    className="cadence-range absolute inset-0 h-4 w-full"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onToggleQueue();
                }}
                aria-label="Toggle queue"
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <ListMusic className="h-4 w-4" />
                <span className="font-mono tabular-nums">{queueCount}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Bottom Player Bar (Always displays full controls) */}
      <footer className="relative shrink-0 border-t border-white/[0.08] bg-[#101216] px-3 py-2 sm:px-5 sm:py-0 sm:h-[84px] flex flex-col justify-center">
        {/* Slim progress indicator on mobile top edge */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-white/[0.08] sm:hidden">
          <div className="h-full bg-[#22C5A6]" style={{ width: `${pct}%` }} />
        </div>

        <div className="grid w-full grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-3 sm:gap-4">
          {/* Left: Current Media Info */}
          <div className="flex min-w-0 items-center gap-3">
            {currentItem ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpenCurrent?.(currentItem)}
                  className="shrink-0 rounded-md focus-visible:ring-2 focus-visible:ring-[#22C5A6]"
                  aria-label={`Inspect ${currentItem.title}`}
                >
                  <MediaArtwork
                    src={currentItem.artworkUrl}
                    alt={currentItem.title}
                    title={currentItem.title}
                    mediaType={currentItem.mediaType}
                    accentHex={currentItem.accentHex}
                    rounded="sm"
                    className="h-11 w-11 sm:h-12 sm:w-12"
                  />
                </button>
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenCurrent?.(currentItem)}
                    className="block max-w-full truncate text-left text-sm font-semibold text-white hover:underline"
                  >
                    {currentItem.title}
                  </button>
                  <p className="truncate text-xs text-[#A1A9B8]">
                    {currentItem.creator}
                    {currentItem.isPreview ? ' · Preview' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleLike(currentItem)}
                  aria-label={isLiked ? 'Remove from saved' : 'Save to library'}
                  className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-white/[0.06] sm:flex ${
                    isLiked ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex min-w-0 items-center gap-3 text-left group"
              >
                <span className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-sm border border-white/[0.08] bg-[#161920] text-[#707988] group-hover:text-[#22C5A6] transition-colors">
                  <Disc3 className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#E5E7EB] group-hover:text-white">
                    Ready to play
                  </p>
                  <p className="truncate text-xs text-[#707988]">
                    Pick any song, podcast, or book
                  </p>
                </div>
              </button>
            )}
          </div>

          {/* Center: Transport & Seek Bar */}
          <div className="flex flex-col items-center justify-center gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle shuffle"
                aria-pressed={shuffle}
                className={`hidden h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/[0.06] sm:flex ${
                  shuffle ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B0C0E] transition-transform duration-150 hover:scale-105 hover:bg-[#22C5A6]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label={`Repeat mode: ${repeat}`}
                className={`hidden h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/[0.06] sm:flex ${
                  repeat !== 'off' ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                {repeat === 'one' ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>

              {/* Circular Control List Button */}
              <div className="relative" ref={listMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setSleepMenuOpen(false);
                    setListMenuOpen((prev) => !prev);
                  }}
                  aria-label="Player list controls"
                  aria-expanded={listMenuOpen}
                  aria-haspopup="menu"
                  title="Add to list & queue controls"
                  className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-150 ${
                    listMenuOpen
                      ? 'border-[#22C5A6] bg-[#22C5A6]/15 text-[#22C5A6]'
                      : 'border-white/15 bg-[#14171D] text-[#E5E7EB] hover:border-[#22C5A6]/60 hover:bg-[#1A1E26] hover:text-[#22C5A6]'
                  }`}
                >
                  <ListPlus className="h-4 w-4" />
                </button>

                {listMenuOpen && renderListPopover(() => setListMenuOpen(false), 'bottom-12 right-0')}
              </div>

              {/* Mobile Expand Player Button */}
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Expand player bar"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white sm:hidden"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden w-full max-w-[460px] items-center gap-2.5 sm:flex">
              <span className="w-10 text-right font-mono text-[11px] text-[#707988] tabular-nums">
                {formatTime(currentItem ? currentTime : 0)}
              </span>
              <div className="relative flex flex-1 items-center">
                <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-white/[0.14]">
                  <div className="h-full bg-[#22C5A6]" style={{ width: `${pct}%` }} />
                </div>
                <input
                  type="range"
                  min={0}
                  max={safeDuration}
                  step={0.5}
                  disabled={!currentItem}
                  value={currentItem ? Math.min(currentTime, safeDuration) : 0}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  aria-label="Seek playback position"
                  className="cadence-range absolute inset-0 h-4 w-full disabled:cursor-not-allowed"
                />
              </div>
              <span className="w-10 font-mono text-[11px] text-[#707988] tabular-nums">
                {formatTime(currentItem ? safeDuration : 0)}
              </span>
            </div>
          </div>

          {/* Right: Speed, Sleep Timer, Queue, Volume, Expand Player Bar */}
          <div className="hidden items-center justify-end gap-1.5 sm:flex">
            <button
              type="button"
              onClick={onCycleRate}
              aria-label={`Playback speed ${playbackRate}x`}
              className={`rounded-md px-2 py-1 font-mono text-xs tabular-nums transition-colors hover:bg-white/[0.06] whitespace-nowrap ${
                playbackRate !== 1 ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
              }`}
            >
              {playbackRate}x
            </button>

            <div className="relative" ref={sleepMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setListMenuOpen(false);
                  setSleepMenuOpen((prev) => !prev);
                }}
                aria-label="Sleep timer"
                className={`flex h-8 items-center gap-1 rounded-md px-2 text-xs transition-colors hover:bg-white/[0.06] whitespace-nowrap ${
                  sleepMinutesLeft !== null ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                {sleepMinutesLeft !== null && (
                  <span className="font-mono tabular-nums">{sleepMinutesLeft}m</span>
                )}
              </button>

              {sleepMenuOpen && (
                <div className="absolute bottom-10 right-0 z-30 w-36 rounded-lg border border-white/10 bg-[#181B21] p-1 shadow-xl">
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-[#707988]">Sleep timer</p>
                  {SLEEP_OPTIONS.map((mins) => (
                    <button
                      key={mins === null ? 'off' : mins}
                      type="button"
                      onClick={() => {
                        onSetSleepTimer(mins);
                        setSleepMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-white/[0.08] ${
                        (mins === null && sleepMinutesLeft === null) || sleepMinutesLeft === mins
                          ? 'text-[#22C5A6]'
                          : 'text-[#F3F4F6]'
                      }`}
                    >
                      <span>{mins === null ? 'Off' : `${mins} minutes`}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleQueue}
              aria-label="Toggle queue"
              aria-pressed={queueOpen}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/[0.06] ${
                queueOpen ? 'text-[#22C5A6]' : 'text-[#A1A9B8] hover:text-white'
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              {muted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <div className="relative hidden w-20 items-center md:flex lg:w-24">
              <div className="pointer-events-none h-1 w-full overflow-hidden rounded-full bg-white/[0.14]">
                <div className="h-full bg-[#F3F4F6]" style={{ width: `${volumePct}%` }} />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="cadence-range absolute inset-0 h-4 w-full"
              />
            </div>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Expand player bar"
              title="Open full player view"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
