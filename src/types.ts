export type MediaType = 'music' | 'podcast' | 'audiobook';

export type MediaFilter = 'all' | MediaType;

export interface MediaItem {
  id: string;
  mediaType: MediaType;
  title: string;
  creator: string;
  collectionName: string;
  artworkUrl: string;
  previewUrl: string;
  feedUrl: string;
  genre: string;
  durationSec: number;
  releaseYear: string;
  description?: string;
  isPreview?: boolean;
  /** Optional chapter list for audiobooks */
  chapters?: AudiobookChapter[];
  /** Optional visual seed color for typographic fallback sleeves */
  accentHex?: string;
}

export interface AlbumSummary {
  id: string;
  collectionId: number;
  title: string;
  creator: string;
  artworkUrl: string;
  genre: string;
  releaseYear: string;
  trackCount: number;
  isSingle: boolean;
}

export interface ChartSummary {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  coverImages: string[];
  accentHex: string;
  tracks: MediaItem[];
}

export interface PodcastEpisode {
  id: string;
  podcastId: string;
  podcastTitle: string;
  podcastArtwork: string;
  creator: string;
  title: string;
  summary: string;
  audioUrl: string;
  durationSec: number;
  publishedAt: string;
}

export interface AudiobookChapter {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  previewUrl?: string;
}

export interface PlaylistRecord {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  accentTone: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PlaylistTrackRecord extends MediaItem {
  ownerId: string;
  playlistId: string;
  addedAtMs: number;
}

export interface HistoryRecord extends MediaItem {
  ownerId: string;
  progressSec: number;
  playedAtMs: number;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type AppLanguage = 'en' | 'ar';

export type ViewRoute =
  | { view: 'home' }
  | { view: 'search'; initialFilter?: MediaFilter; initialQuery?: string }
  | { view: 'arabic' }
  | { view: 'music'; filter?: 'all' | 'arabic' }
  | { view: 'podcasts' }
  | { view: 'audiobooks' }
  | { view: 'library'; tab?: 'liked' | 'playlists' | 'podcasts' | 'audiobooks' | 'history' }
  | { view: 'playlist'; playlistId: string }
  | { view: 'podcast'; item: MediaItem }
  | { view: 'audiobook'; item: MediaItem }
  | { view: 'album'; album: AlbumSummary }
  | { view: 'chart'; chart: ChartSummary };
