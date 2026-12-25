import { Play, Trash2, X } from 'lucide-react';
import type { MediaItem } from '../types.ts';
import { formatTime } from '../lib/format.ts';
import { MediaArtwork } from './MediaArtwork.tsx';

interface QueueDrawerProps {
  open: boolean;
  currentItem: MediaItem | null;
  queue: MediaItem[];
  onClose: () => void;
  onPlayIndex: (index: number) => void;
  onRemoveIndex: (index: number) => void;
  onClearQueue: () => void;
}

export function QueueDrawer({
  open,
  currentItem,
  queue,
  onClose,
  onPlayIndex,
  onRemoveIndex,
  onClearQueue,
}: QueueDrawerProps) {
  if (!open) return null;

  return (
    <aside
      aria-label="Playback Queue"
      className="flex h-full w-full max-w-[320px] shrink-0 flex-col border-l border-white/[0.08] bg-[#101216] max-xl:fixed max-xl:inset-y-0 max-xl:right-0 max-xl:z-40 max-xl:shadow-2xl"
    >
      <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5">
        <h2 className="text-base font-semibold tracking-tight text-white">Up next</h2>
        <div className="flex items-center gap-1">
          {queue.length > 0 && (
            <button
              type="button"
              onClick={onClearQueue}
              className="rounded-md px-2 py-1 text-xs text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue"
            className="rounded-md p-1.5 text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="cadence-scroll flex-1 overflow-y-auto px-4 py-4">
        {currentItem && (
          <div className="mb-6">
            <p className="mb-2.5 text-xs font-medium text-[#707988]">Now playing</p>
            <div className="flex items-center gap-3 rounded-lg bg-white/[0.04] p-2.5">
              <MediaArtwork
                src={currentItem.artworkUrl}
                alt={currentItem.title}
                title={currentItem.title}
                mediaType={currentItem.mediaType}
                accentHex={currentItem.accentHex}
                rounded="sm"
                className="h-12 w-12"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#22C5A6]">{currentItem.title}</p>
                <p className="truncate text-xs text-[#A1A9B8]">{currentItem.creator}</p>
              </div>
            </div>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-medium text-[#707988]">
            Queue {queue.length > 0 ? `· ${queue.length} items` : ''}
          </p>

          {queue.length === 0 ? (
            <p className="py-6 text-sm text-[#707988]">
              Your queue is empty. Play any song, podcast, or audiobook to line up what comes next.
            </p>
          ) : (
            <div className="space-y-1">
              {queue.map((item, idx) => {
                const isCurrent = currentItem?.id === item.id;
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`group flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-white/[0.05] ${
                      isCurrent ? 'bg-white/[0.04]' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayIndex(idx)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div className="relative shrink-0">
                        <MediaArtwork
                          src={item.artworkUrl}
                          alt={item.title}
                          title={item.title}
                          mediaType={item.mediaType}
                          accentHex={item.accentHex}
                          rounded="sm"
                          className="h-9 w-9"
                        />
                        <span className="absolute inset-0 hidden items-center justify-center rounded-sm bg-black/55 text-white group-hover:flex">
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm font-medium ${
                            isCurrent ? 'text-[#22C5A6]' : 'text-[#F3F4F6]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-[#707988]">{item.creator}</p>
                      </div>
                    </button>
                    <span className="font-mono text-[11px] text-[#707988] tabular-nums group-hover:hidden">
                      {formatTime(item.durationSec)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveIndex(idx)}
                      aria-label={`Remove ${item.title} from queue`}
                      className="hidden h-7 w-7 items-center justify-center rounded-md text-[#707988] hover:bg-white/[0.08] hover:text-rose-400 group-hover:flex"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
