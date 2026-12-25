import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

type MediaType = 'music' | 'podcast' | 'audiobook';

interface CatalogItem {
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
}

interface AlbumSummary {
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

interface PodcastEpisode {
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

interface ItunesResult {
  trackId?: number;
  collectionId?: number;
  wrapperType?: string;
  kind?: string;
  trackName?: string;
  collectionName?: string;
  artistName?: string;
  artworkUrl100?: string;
  artworkUrl600?: string;
  previewUrl?: string;
  feedUrl?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
  trackCount?: number;
  releaseDate?: string;
  description?: string;
  longDescription?: string;
}

const searchCache = new Map<string, { expiresAt: number; data: CatalogItem[] }>();
const albumCache = new Map<string, { expiresAt: number; data: CatalogItem[] }>();
const featuredCache: {
  expiresAt: number;
  data: {
    music: CatalogItem[];
    arabicMusic: CatalogItem[];
    arabicTrending: CatalogItem[];
    arabicIcons: CatalogItem[];
    arabicPopStars: CatalogItem[];
    arabicRegional: CatalogItem[];
    arabicAlbums: AlbumSummary[];
    podcasts: CatalogItem[];
    audiobooks: CatalogItem[];
  } | null;
} = {
  expiresAt: 0,
  data: null,
};

function upscaleArtwork(url?: string): string {
  if (!url) return '';
  return url
    .replace('100x100bb', '600x600bb')
    .replace('100x100', '600x600')
    .replace(/^http:\/\//i, 'https://');
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeItunesItem(item: ItunesResult, mediaType: MediaType): CatalogItem | null {
  const rawId = mediaType === 'music' ? item.trackId || item.collectionId : item.collectionId || item.trackId;
  const title = (mediaType === 'music' ? item.trackName : item.collectionName || item.trackName) || '';
  if (!rawId || !title) return null;

  const creator = item.artistName || 'Unknown Artist';
  const collectionName = item.collectionName || title;
  const artworkUrl = upscaleArtwork(item.artworkUrl600 || item.artworkUrl100);
  const previewUrl = item.previewUrl ? item.previewUrl.replace(/^http:\/\//i, 'https://') : '';
  const feedUrl = item.feedUrl ? item.feedUrl.replace(/^http:\/\//i, 'https://') : '';
  const releaseYear = item.releaseDate ? item.releaseDate.slice(0, 4) : '';
  const description = stripHtml(item.description || item.longDescription || '').slice(0, 500);

  let durationSec = 210;
  if (typeof item.trackTimeMillis === 'number' && item.trackTimeMillis > 0) {
    durationSec = Math.round(item.trackTimeMillis / 1000);
  } else if (mediaType === 'podcast') {
    durationSec = 2400;
  } else if (mediaType === 'audiobook') {
    durationSec = 18000;
  }

  return {
    id: `itunes-${mediaType}-${rawId}`,
    mediaType,
    title: title.slice(0, 140),
    creator: creator.slice(0, 120),
    collectionName: collectionName.slice(0, 140),
    artworkUrl,
    previewUrl,
    feedUrl,
    genre: (item.primaryGenreName || (mediaType === 'music' ? 'Music' : mediaType === 'podcast' ? 'Podcast' : 'Audiobook')).slice(0, 60),
    durationSec,
    releaseYear,
    description,
    isPreview: Boolean(previewUrl && (mediaType === 'music' || mediaType === 'audiobook')),
  };
}

async function queryItunes(term: string, mediaType: MediaType, limit = 16): Promise<CatalogItem[]> {
  const safeTerm = term.trim().slice(0, 100);
  if (!safeTerm) return [];

  const cacheKey = `${mediaType}:${limit}:${safeTerm.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const entity = mediaType === 'music' ? 'song' : mediaType === 'podcast' ? 'podcast' : 'audiobook';
  const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(safeTerm)}&media=${mediaType}&entity=${entity}&limit=${Math.min(limit, 30)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as { results?: ItunesResult[] };
    const results = Array.isArray(payload.results) ? payload.results : [];
    const normalized: CatalogItem[] = [];
    const seen = new Set<string>();

    for (const raw of results) {
      const item = normalizeItunesItem(raw, mediaType);
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        normalized.push(item);
      }
    }

    searchCache.set(cacheKey, { expiresAt: Date.now() + 10 * 60 * 1000, data: normalized });
    return normalized;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function queryItunesAlbums(term: string, limit = 3): Promise<AlbumSummary[]> {
  const safeTerm = term.trim().slice(0, 100);
  if (!safeTerm) return [];

  const apiUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(safeTerm)}&media=music&entity=album&limit=${Math.min(limit, 10)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(apiUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const payload = (await res.json()) as { results?: ItunesResult[] };
    const results = Array.isArray(payload.results) ? payload.results : [];
    const albums: AlbumSummary[] = [];

    for (const raw of results) {
      if (!raw.collectionId || !raw.collectionName) continue;
      const trackCount = typeof raw.trackCount === 'number' && raw.trackCount > 0 ? raw.trackCount : 1;
      albums.push({
        id: `itunes-album-${raw.collectionId}`,
        collectionId: raw.collectionId,
        title: raw.collectionName.slice(0, 140),
        creator: (raw.artistName || 'Arabic Artist').slice(0, 120),
        artworkUrl: upscaleArtwork(raw.artworkUrl600 || raw.artworkUrl100),
        genre: (raw.primaryGenreName || 'Arabic').slice(0, 60),
        releaseYear: raw.releaseDate ? raw.releaseDate.slice(0, 4) : '',
        trackCount,
        isSingle: trackCount <= 3 || /single/i.test(raw.collectionName),
      });
    }
    return albums;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function parseDurationToSeconds(raw: string): number {
  const cleaned = raw.trim();
  if (!cleaned) return 1800;
  if (/^\d+$/.test(cleaned)) {
    const sec = Number(cleaned);
    return Number.isFinite(sec) && sec > 0 ? sec : 1800;
  }
  const parts = cleaned.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 1800;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 1800;
}

function extractXmlTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? stripHtml(match[1]) : '';
}

function dedupeItems(batches: CatalogItem[][]): CatalogItem[] {
  const seen = new Set<string>();
  const out: CatalogItem[] = [];
  for (const batch of batches) {
    for (const item of batch) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        out.push(item);
      }
    }
  }
  return out;
}

function dedupeAlbums(batches: AlbumSummary[][]): AlbumSummary[] {
  const seen = new Set<number>();
  const out: AlbumSummary[] = [];
  for (const batch of batches) {
    for (const album of batch) {
      if (!seen.has(album.collectionId)) {
        seen.add(album.collectionId);
        out.push(album);
      }
    }
  }
  return out;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/catalog/featured', async (_req: Request, res: Response) => {
    if (featuredCache.data && featuredCache.expiresAt > Date.now()) {
      res.json(featuredCache.data);
      return;
    }

    const [
      music,
      podcasts,
      audiobooks,
      // Arabic Classic & Icon tracks
      fairuz,
      amrDiab,
      ummKulthum,
      kadim,
      nancy,
      tamer,
      elissa,
      mounir,
      // Arabic Trending songs
      sherine,
      wegz,
      cairokee,
      hamaki,
      assala,
      tamerAshour,
      ramySabry,
      saad,
      wael,
      // Arabic Popular albums & singles
      albAmr,
      albFairuz,
      albSherine,
      albElissa,
      albNancy,
      albKadim,
      albHamaki,
      albTamer,
      albAssala,
      albMounir,
      // Additional Arabic Singers for Home shelves
      abdelHalim,
      warda,
      angham,
      jassmi,
      rashed,
      chebKhaled,
    ] = await Promise.all([
      queryItunes('jazz electronic indie', 'music', 12),
      queryItunes('design science culture', 'podcast', 10),
      queryItunes('classic literature design', 'audiobook', 10),
      queryItunes('Fairuz', 'music', 3),
      queryItunes('Amr Diab', 'music', 3),
      queryItunes('Umm Kulthum', 'music', 3),
      queryItunes('Kadim Al Sahir', 'music', 3),
      queryItunes('Nancy Ajram', 'music', 3),
      queryItunes('Tamer Hosny', 'music', 3),
      queryItunes('Elissa arabic', 'music', 3),
      queryItunes('Mohamed Mounir', 'music', 3),
      queryItunes('Sherine', 'music', 2),
      queryItunes('Wegz', 'music', 2),
      queryItunes('Cairokee', 'music', 2),
      queryItunes('Mohamed Hamaki', 'music', 2),
      queryItunes('Assala', 'music', 2),
      queryItunes('Tamer Ashour', 'music', 2),
      queryItunes('Ramy Sabry', 'music', 2),
      queryItunes('Saad Lamjarred', 'music', 2),
      queryItunes('Wael Kfoury', 'music', 2),
      queryItunesAlbums('Amr Diab', 2),
      queryItunesAlbums('Fairuz', 2),
      queryItunesAlbums('Sherine', 2),
      queryItunesAlbums('Elissa', 2),
      queryItunesAlbums('Nancy Ajram', 1),
      queryItunesAlbums('Kadim Al Sahir', 1),
      queryItunesAlbums('Mohamed Hamaki', 1),
      queryItunesAlbums('Tamer Hosny', 1),
      queryItunesAlbums('Assala', 1),
      queryItunesAlbums('Mohamed Mounir', 1),
      queryItunes('Abdel Halim Hafez', 'music', 2),
      queryItunes('Warda Al Jazairia', 'music', 2),
      queryItunes('Angham arabic', 'music', 2),
      queryItunes('Hussain Al Jassmi', 'music', 2),
      queryItunes('Rashed Al Majed', 'music', 2),
      queryItunes('Cheb Khaled', 'music', 2),
    ]);

    const arabicMusic = dedupeItems([
      fairuz,
      amrDiab,
      ummKulthum,
      kadim,
      nancy,
      tamer,
      elissa,
      mounir,
    ]);

    const arabicTrending = dedupeItems([
      sherine,
      wegz,
      cairokee,
      hamaki,
      assala,
      tamerAshour,
      ramySabry,
      saad,
      wael,
    ]);

    // One lead track per iconic singer for balanced 6-card shelf variety
    const arabicIcons = dedupeItems([
      fairuz.slice(0, 1),
      ummKulthum.slice(0, 1),
      abdelHalim.slice(0, 1),
      kadim.slice(0, 1),
      warda.slice(0, 1),
      amrDiab.slice(0, 1),
      fairuz.slice(1),
      ummKulthum.slice(1),
      abdelHalim.slice(1),
      warda.slice(1),
    ]);

    // Distinct pop voices shelf (replaces Shows & podcasts on Home)
    const arabicPopStars = dedupeItems([
      nancy.slice(0, 1),
      elissa.slice(0, 1),
      tamer.slice(0, 1),
      mounir.slice(0, 1),
      angham.slice(0, 1),
      nancy.slice(1),
      elissa.slice(1),
      angham.slice(1),
    ]);

    // Distinct Gulf, Levantine & Maghreb shelf (replaces Unabridged audiobooks on Home)
    const arabicRegional = dedupeItems([
      jassmi.slice(0, 1),
      rashed.slice(0, 1),
      saad.slice(0, 1),
      chebKhaled.slice(0, 1),
      wael.slice(0, 1),
      jassmi.slice(1),
      rashed.slice(1),
      chebKhaled.slice(1),
    ]);

    const arabicAlbums = dedupeAlbums([
      albAmr,
      albFairuz,
      albSherine,
      albElissa,
      albNancy,
      albKadim,
      albHamaki,
      albTamer,
      albAssala,
      albMounir,
    ]);

    const data = {
      music,
      arabicMusic,
      arabicTrending,
      arabicIcons,
      arabicPopStars,
      arabicRegional,
      arabicAlbums,
      podcasts,
      audiobooks,
    };

    if (
      music.length > 0 ||
      arabicMusic.length > 0 ||
      arabicTrending.length > 0 ||
      arabicIcons.length > 0 ||
      podcasts.length > 0 ||
      audiobooks.length > 0
    ) {
      featuredCache.data = data;
      featuredCache.expiresAt = Date.now() + 15 * 60 * 1000;
    }
    res.json(data);
  });

  app.get('/api/catalog/album', async (req: Request, res: Response) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^\d{4,15}$/.test(rawId)) {
      res.json({ tracks: [] });
      return;
    }

    const cached = albumCache.get(rawId);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({ tracks: cached.data });
      return;
    }

    const apiUrl = `https://itunes.apple.com/lookup?id=${encodeURIComponent(rawId)}&entity=song&limit=25`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const upstream = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (!upstream.ok) {
        res.json({ tracks: [] });
        return;
      }
      const payload = (await upstream.json()) as { results?: ItunesResult[] };
      const results = Array.isArray(payload.results) ? payload.results : [];
      const tracks: CatalogItem[] = [];
      for (const raw of results) {
        if (raw.wrapperType !== 'track' && raw.kind !== 'song') continue;
        const item = normalizeItunesItem(raw, 'music');
        if (item) tracks.push(item);
      }
      albumCache.set(rawId, { expiresAt: Date.now() + 15 * 60 * 1000, data: tracks });
      res.json({ tracks });
    } catch {
      res.json({ tracks: [] });
    } finally {
      clearTimeout(timeout);
    }
  });

  app.get('/api/catalog/search', async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const mediaParam = typeof req.query.media === 'string' ? req.query.media : 'all';
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.round(rawLimit), 1), 30) : 18;

    if (!q || q.length > 100) {
      res.json({ items: [] });
      return;
    }

    if (mediaParam === 'music' || mediaParam === 'podcast' || mediaParam === 'audiobook') {
      const items = await queryItunes(q, mediaParam, limit);
      res.json({ items });
      return;
    }

    const [music, podcasts, audiobooks] = await Promise.all([
      queryItunes(q, 'music', Math.ceil(limit * 0.5)),
      queryItunes(q, 'podcast', Math.ceil(limit * 0.28)),
      queryItunes(q, 'audiobook', Math.ceil(limit * 0.28)),
    ]);

    res.json({ items: [...music, ...podcasts, ...audiobooks] });
  });

  app.get('/api/catalog/podcast', async (req: Request, res: Response) => {
    const feedUrl = typeof req.query.feedUrl === 'string' ? req.query.feedUrl.trim() : '';
    const podcastId = typeof req.query.podcastId === 'string' ? req.query.podcastId.slice(0, 120) : 'podcast';
    const podcastTitle = typeof req.query.title === 'string' ? req.query.title.slice(0, 140) : 'Podcast';
    const creator = typeof req.query.creator === 'string' ? req.query.creator.slice(0, 120) : '';
    const artwork = typeof req.query.artwork === 'string' ? req.query.artwork.slice(0, 500) : '';

    if (!feedUrl || !isSafeExternalHttpsUrl(feedUrl)) {
      res.json({ episodes: [] });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    try {
      const upstream = await fetch(feedUrl, {
        signal: controller.signal,
        headers: { Accept: 'application/rss+xml, application/xml, text/xml, */*' },
      });
      if (!upstream.ok) {
        res.json({ episodes: [] });
        return;
      }

      const xml = (await upstream.text()).slice(0, 1_200_000);
      const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
      const episodes: PodcastEpisode[] = [];

      for (let i = 0; i < Math.min(itemBlocks.length, 20); i++) {
        const block = itemBlocks[i];
        const title = extractXmlTag(block, 'title');
        if (!title) continue;

        const enclosureMatch = block.match(/<enclosure[^>]*url=["']([^"']+)["']/i);
        const audioUrl = enclosureMatch ? enclosureMatch[1].replace(/^http:\/\//i, 'https://').replace(/&amp;/g, '&') : '';
        const summary = (
          extractXmlTag(block, 'itunes:summary') ||
          extractXmlTag(block, 'description')
        ).slice(0, 320);
        const pubDate = extractXmlTag(block, 'pubDate');
        const durationRaw = extractXmlTag(block, 'itunes:duration');

        episodes.push({
          id: `${podcastId}-ep-${i + 1}`,
          podcastId,
          podcastTitle,
          podcastArtwork: artwork,
          creator,
          title: title.slice(0, 160),
          summary,
          audioUrl: audioUrl && audioUrl.startsWith('https://') ? audioUrl : '',
          durationSec: parseDurationToSeconds(durationRaw),
          publishedAt: pubDate ? pubDate.slice(0, 16) : '',
        });
      }

      res.json({ episodes });
    } catch {
      res.json({ episodes: [] });
    } finally {
      clearTimeout(timeout);
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`maxdance server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
