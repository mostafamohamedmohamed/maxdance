import { useEffect, useState } from 'react';
import { Pause, Play, Radio, X } from 'lucide-react';
import type { AlbumSummary, AppLanguage, ChartSummary, MediaItem } from '../types.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import { MediaArtwork } from './MediaArtwork.tsx';
import { MediaCard } from './MediaCard.tsx';
import { TrackRow } from './TrackRow.tsx';

interface ArabicStation {
  id: string;
  labelEn: string;
  labelAr: string;
  descEn: string;
  descAr: string;
  queries: string[];
  accent: string;
}

const ARABIC_STATIONS: ArabicStation[] = [
  {
    id: 'egyptian-pop',
    labelEn: 'Egyptian Pop',
    labelAr: 'البوب المصري',
    descEn: 'Amr Diab, Sherine, Hamaki, Tamer Hosny',
    descAr: 'عمرو دياب، شيرين، حماقي، تامر حسني',
    queries: ['Amr Diab', 'Sherine', 'Mohamed Hamaki', 'Tamer Hosny'],
    accent: '#22C5A6',
  },
  {
    id: 'levantine-tarab',
    labelEn: 'Levantine & Tarab',
    labelAr: 'طرب الشام',
    descEn: 'Fairuz, Kadim Al Sahir, Elissa, Wael Kfoury',
    descAr: 'فيروز، كاظم الساهر، إليسا، وائل كفوري',
    queries: ['Fairuz', 'Kadim Al Sahir', 'Elissa', 'Wael Kfoury'],
    accent: '#D4A853',
  },
  {
    id: 'gulf-khaleeji',
    labelEn: 'Gulf Khaleeji',
    labelAr: 'أغاني خليجية',
    descEn: 'Hussain Al Jassmi, Rashed Al Majed, Majid Al Mohandis',
    descAr: 'حسين الجسمي، راشد الماجد، ماجد المهندس',
    queries: ['Hussain Al Jassmi', 'Rashed Al Majed', 'Majid Al Mohandis'],
    accent: '#58A6FF',
  },
  {
    id: 'maghreb-rai',
    labelEn: 'Maghreb & Rai',
    labelAr: 'مغربي وراي',
    descEn: 'Saad Lamjarred, Cheb Khaled, Balti',
    descAr: 'سعد لمجرد، الشاب خالد، بلطي',
    queries: ['Saad Lamjarred', 'Cheb Khaled', 'Balti'],
    accent: '#C084FC',
  },
  {
    id: 'arab-rap-indie',
    labelEn: 'Arab Rap & Indie',
    labelAr: 'راب وإندي عربي',
    descEn: 'Wegz, Cairokee, Marwan Pablo, Lege-Cy',
    descAr: 'ويجز، كايروكي، مروان بابلو، ليجي سي',
    queries: ['Wegz', 'Cairokee', 'Marwan Pablo', 'Lege-Cy'],
    accent: '#FB7185',
  },
  {
    id: 'golden-classics',
    labelEn: 'Golden Classics',
    labelAr: 'كلاسيكيات الطرب',
    descEn: 'Umm Kulthum, Abdel Halim, Abdel Wahab',
    descAr: 'أم كلثوم، عبد الحليم، محمد عبد الوهاب',
    queries: ['Umm Kulthum', 'Abdel Halim Hafez', 'Mohammed Abdel Wahab'],
    accent: '#E09F5A',
  },
];

interface ArabicHubViewProps {
  language: AppLanguage;
  trendingSongs: MediaItem[];
  allArabicSongs: MediaItem[];
  arabicAlbums: AlbumSummary[];
  featuredCharts: ChartSummary[];
  currentItemId: string | null;
  isPlaying: boolean;
  isLikedFn: (id: string) => boolean;
  onPlayTrack: (item: MediaItem, queue: MediaItem[]) => void;
  onOpenAlbum: (album: AlbumSummary) => void;
  onOpenChart: (chart: ChartSummary) => void;
  onToggleLike: (item: MediaItem) => void;
  onAddToPlaylist: (item: MediaItem) => void;
}

export function ArabicHubView({
  language,
  trendingSongs,
  allArabicSongs,
  arabicAlbums,
  featuredCharts,
  currentItemId,
  isPlaying,
  isLikedFn,
  onPlayTrack,
  onOpenAlbum,
  onOpenChart,
  onToggleLike,
  onAddToPlaylist,
}: ArabicHubViewProps) {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';

  const [selectedStation, setSelectedStation] = useState<ArabicStation | null>(null);
  const [stationTracks, setStationTracks] = useState<MediaItem[]>([]);
  const [stationLoading, setStationLoading] = useState(false);

  useEffect(() => {
    if (!selectedStation) {
      setStationTracks([]);
      setStationLoading(false);
      return;
    }

    let active = true;
    setStationLoading(true);
    Promise.all(
      selectedStation.queries.map((q) =>
        fetch(`/api/catalog/search?q=${encodeURIComponent(q)}&media=music&limit=6`)
          .then((res) => (res.ok ? res.json() : { items: [] }))
          .then((data: { items?: MediaItem[] }) => (Array.isArray(data.items) ? data.items : []))
          .catch(() => [] as MediaItem[])
      )
    )
      .then((groups) => {
        if (!active) return;
        const seen = new Set<string>();
        const merged: MediaItem[] = [];
        // Interleave tracks across artists for variety
        const maxLen = Math.max(0, ...groups.map((g) => g.length));
        for (let i = 0; i < maxLen; i++) {
          for (const g of groups) {
            const item = g[i];
            if (item && !seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
        }
        setStationTracks(merged.slice(0, 18));
      })
      .finally(() => {
        if (active) setStationLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedStation]);

  const handleSelectStation = (station: ArabicStation) => {
    if (selectedStation?.id === station.id) {
      if (stationTracks.length > 0) {
        onPlayTrack(stationTracks[0], stationTracks);
      }
      return;
    }
    setSelectedStation(station);
  };

  return (
    <div className="space-y-12">
      {/* Editorial Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121418] p-7 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 82% 22%, rgba(34,197,166,0.28), transparent 46%), radial-gradient(circle at 18% 85%, rgba(212,168,83,0.16), transparent 50%)',
          }}
        />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-medium text-[#22C5A6]">{t.arabicHub.eyebrow}</p>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.arabicHub.title}
            </h1>
            <p className="text-sm leading-relaxed text-[#A1A9B8] sm:text-[15px]">
              {t.arabicHub.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              disabled={allArabicSongs.length === 0}
              onClick={() => {
                if (allArabicSongs.length > 0) onPlayTrack(allArabicSongs[0], allArabicSongs);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{t.arabicHub.playAll}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Regional Stations & Moods */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-white">
            {t.arabicHub.stationsHeading}
          </h2>
          <p className="mt-0.5 text-sm text-[#707988]">{t.arabicHub.stationsSub}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ARABIC_STATIONS.map((station) => {
            const active = selectedStation?.id === station.id;
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => handleSelectStation(station)}
                className={`group flex items-start justify-between gap-4 rounded-xl border p-5 text-start transition-colors ${
                  active
                    ? 'border-[#22C5A6]/60 bg-[#171C22]'
                    : 'border-white/[0.08] bg-[#121418] hover:border-white/20 hover:bg-[#181C22]'
                }`}
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Radio
                      className="h-4 w-4 shrink-0"
                      style={{ color: active ? '#22C5A6' : station.accent }}
                    />
                    <span className="text-base font-semibold text-white">
                      {isAr ? station.labelAr : station.labelEn}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#A1A9B8]">
                    {isAr ? station.descAr : station.descEn}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full transition-transform group-hover:scale-125"
                  style={{ backgroundColor: station.accent }}
                />
              </button>
            );
          })}
        </div>

        {/* Active Station Live Tracklist */}
        {selectedStation && (
          <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#111419] p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#22C5A6]">
                  {t.arabicHub.nowShowingStation}
                </p>
                <h3 className="mt-0.5 text-lg font-semibold text-white">
                  {isAr ? selectedStation.labelAr : selectedStation.labelEn}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stationTracks.length === 0 || stationLoading}
                  onClick={() => {
                    if (stationTracks.length > 0) onPlayTrack(stationTracks[0], stationTracks);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C5A6] px-3.5 py-2 text-xs font-semibold text-[#0B0C0E] hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>{t.hero.startListening}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStation(null)}
                  aria-label={t.arabicHub.backToAll}
                  className="rounded-lg border border-white/10 p-2 text-[#A1A9B8] hover:bg-white/[0.06] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {stationLoading ? (
              <div className="space-y-2">
                <p className="pb-1 text-xs text-[#707988]">{t.arabicHub.loadingStation}</p>
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-12 animate-pulse rounded-lg bg-white/[0.04]" />
                ))}
              </div>
            ) : stationTracks.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#707988]">{t.arabicHub.emptyStation}</p>
            ) : (
              <div className="divide-y divide-white/[0.05]">
                {stationTracks.map((track, idx) => (
                  <TrackRow
                    key={`st-${selectedStation.id}-${track.id}`}
                    index={idx}
                    item={track}
                    isActive={currentItemId === track.id}
                    isPlaying={isPlaying}
                    isLiked={isLikedFn(track.id)}
                    onPlay={(it) => onPlayTrack(it, stationTracks)}
                    onToggleLike={onToggleLike}
                    onAddToPlaylist={onAddToPlaylist}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Trending Arabic Songs */}
      {trendingSongs.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-semibold tracking-tight text-white">
            {t.arabicHub.trendingHeading}
          </h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {trendingSongs.slice(0, 12).map((item) => (
              <MediaCard
                key={`hub-trend-${item.id}`}
                item={item}
                isActive={currentItemId === item.id}
                isPlaying={isPlaying}
                onPlay={(it) => onPlayTrack(it, trendingSongs)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Arabic Albums & Singles */}
      {arabicAlbums.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-semibold tracking-tight text-white">
            {t.arabicHub.albumsHeading}
          </h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {arabicAlbums.map((album) => (
              <article key={`hub-alb-${album.id}`} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onOpenAlbum(album)}
                  className="block w-full rounded-lg text-start focus-visible:ring-2 focus-visible:ring-[#22C5A6]"
                  aria-label={album.title}
                >
                  <MediaArtwork
                    src={album.artworkUrl}
                    alt={album.title}
                    title={album.title}
                    mediaType="music"
                    rounded="lg"
                    className="w-full transition-transform duration-200 group-hover:scale-[1.015]"
                  />
                </button>
                <div className="mt-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenAlbum(album)}
                    className="block w-full truncate text-start text-sm font-semibold text-[#F3F4F6] transition-colors group-hover:text-[#22C5A6]"
                  >
                    {album.title}
                  </button>
                  <p className="mt-0.5 truncate text-xs text-[#A1A9B8]">
                    {[
                      album.creator,
                      album.isSingle ? t.home.single : t.home.album,
                      album.releaseYear,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Featured Arabic Charts */}
      {featuredCharts.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-semibold tracking-tight text-white">
            {t.arabicHub.chartsHeading}
          </h2>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {featuredCharts.map((chart) => {
              const chartActive = chart.tracks.some((tr) => tr.id === currentItemId);
              return (
                <article key={`hub-chart-${chart.id}`} className="group flex flex-col">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onOpenChart(chart)}
                      className="grid aspect-square w-full grid-cols-2 grid-rows-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#161920] transition-transform duration-200 group-hover:scale-[1.015]"
                      aria-label={chart.title}
                    >
                      {chart.coverImages.slice(0, 4).map((src, i) => (
                        <MediaArtwork
                          key={`hub-${chart.id}-c-${i}`}
                          src={src}
                          alt={chart.title}
                          title={chart.title}
                          accentHex={chart.accentHex}
                          rounded="none"
                          className="h-full w-full"
                        />
                      ))}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (chart.tracks.length > 0) onPlayTrack(chart.tracks[0], chart.tracks);
                      }}
                      aria-label={`Play ${chart.title}`}
                      className={`absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#22C5A6] text-[#0B0C0E] shadow-lg transition-all duration-150 hover:scale-105 hover:bg-[#2DD4B5] ${
                        chartActive
                          ? 'translate-y-0 opacity-100'
                          : 'translate-y-1.5 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:opacity-100'
                      }`}
                    >
                      {chartActive && isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                      )}
                    </button>
                  </div>
                  <div className="mt-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenChart(chart)}
                      className="block w-full truncate text-start text-sm font-semibold text-white transition-colors group-hover:text-[#22C5A6]"
                    >
                      {chart.title}
                    </button>
                    <p className="mt-0.5 truncate text-xs text-[#A1A9B8]">
                      {chart.subtitle} · {chart.tracks.length} {t.home.tracks}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Arabic Tracklist */}
      {allArabicSongs.length > 0 && (
        <section className="border-t border-white/[0.08] pt-6">
          <h2 className="mb-3 text-lg font-semibold text-white">
            {t.arabicHub.allArabicTracksHeading}
          </h2>
          <div>
            {allArabicSongs.map((item, idx) => (
              <TrackRow
                key={`hub-all-${item.id}`}
                index={idx}
                item={item}
                isActive={currentItemId === item.id}
                isPlaying={isPlaying}
                isLiked={isLikedFn(item.id)}
                onPlay={(it) => onPlayTrack(it, allArabicSongs)}
                onToggleLike={onToggleLike}
                onAddToPlaylist={onAddToPlaylist}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
