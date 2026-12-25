import {
  BookOpen,
  Compass,
  Disc3,
  Globe,
  Heart,
  Library,
  Mic,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { AppLanguage, PlaylistRecord, ViewRoute } from '../types.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';

interface SidebarProps {
  route: ViewRoute;
  language: AppLanguage;
  onNavigate: (route: ViewRoute) => void;
  playlists: PlaylistRecord[];
  likedCount: number;
  onCreatePlaylist: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  route,
  language,
  onNavigate,
  playlists,
  likedCount,
  onCreatePlaylist,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const t = TRANSLATIONS[language];

  const handleSelect = (next: ViewRoute) => {
    onNavigate(next);
    onCloseMobile();
  };

  const navButtonClass = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'bg-white/[0.08] text-white'
        : 'text-[#A1A9B8] hover:bg-white/[0.04] hover:text-white'
    }`;

  const content = (
    <div className="flex h-full flex-col bg-[#101216] border-e border-white/[0.07]">
      {/* Brand Wordmark */}
      <div className="flex h-16 items-center justify-between px-5 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect({ view: 'home' })}
          className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          maxdance
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-[#A1A9B8] hover:bg-white/[0.06] hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <div className="cadence-scroll flex-1 overflow-y-auto px-3 pb-6">
        <nav aria-label="Primary" className="space-y-1">
          <button
            type="button"
            onClick={() => handleSelect({ view: 'home' })}
            className={navButtonClass(route.view === 'home')}
          >
            <Compass className="h-4 w-4 shrink-0" />
            <span>{t.nav.discover}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect({ view: 'search' })}
            className={navButtonClass(route.view === 'search')}
          >
            <Search className="h-4 w-4 shrink-0" />
            <span>{t.nav.search}</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect({ view: 'library', tab: 'liked' })}
            className={navButtonClass(route.view === 'library')}
          >
            <Library className="h-4 w-4 shrink-0" />
            <span>{t.nav.library}</span>
          </button>
        </nav>

        {/* Browse Categories */}
        <div className="mt-7">
          <p className="px-3 pb-2 text-xs font-medium text-[#707988]">{t.nav.browse}</p>
          <nav aria-label="Categories" className="space-y-1">
            <button
              type="button"
              onClick={() => handleSelect({ view: 'arabic' })}
              className={navButtonClass(route.view === 'arabic')}
            >
              <Globe
                className={`h-4 w-4 shrink-0 ${route.view === 'arabic' ? 'text-[#22C5A6]' : ''}`}
              />
              <span>{t.nav.arabicHub}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelect({ view: 'music' })}
              className={navButtonClass(route.view === 'music')}
            >
              <Disc3 className="h-4 w-4 shrink-0" />
              <span>{t.nav.music}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelect({ view: 'podcasts' })}
              className={navButtonClass(route.view === 'podcasts')}
            >
              <Mic className="h-4 w-4 shrink-0" />
              <span>{t.nav.podcasts}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelect({ view: 'audiobooks' })}
              className={navButtonClass(route.view === 'audiobooks')}
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>{t.nav.audiobooks}</span>
            </button>
          </nav>
        </div>

        {/* Saved & Playlists */}
        <div className="mt-7 border-t border-white/[0.06] pt-5">
          <div className="flex items-center justify-between px-3 pb-2">
            <span className="text-xs font-medium text-[#707988]">{t.nav.playlists}</span>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onCreatePlaylist();
              }}
              aria-label="Create playlist"
              className="rounded-md p-1 text-[#A1A9B8] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleSelect({ view: 'library', tab: 'liked' })}
              className={navButtonClass(route.view === 'library' && route.tab === 'liked')}
            >
              <Heart className="h-4 w-4 shrink-0 text-[#22C5A6]" />
              <span className="flex-1 truncate text-start">{t.nav.savedItems}</span>
              <span className="font-mono text-xs text-[#707988] tabular-nums">{likedCount}</span>
            </button>

            {playlists.map((pl) => {
              const active = route.view === 'playlist' && route.playlistId === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleSelect({ view: 'playlist', playlistId: pl.id })}
                  className={navButtonClass(active)}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: pl.accentTone || '#22C5A6' }}
                  />
                  <span className="truncate text-start">{pl.name}</span>
                </button>
              );
            })}

            {playlists.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onCreatePlaylist();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#707988] transition-colors hover:bg-white/[0.04] hover:text-[#A1A9B8]"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>{t.nav.createFirstPlaylist}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left rail */}
      <aside className="hidden h-full w-[248px] shrink-0 lg:block">{content}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-[264px] max-w-[82vw]">{content}</div>
        </div>
      )}
    </>
  );
}
