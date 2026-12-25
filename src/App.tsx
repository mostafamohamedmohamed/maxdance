import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Edit3,
  Globe,
  Heart,
  LogOut,
  Menu,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  DISCOVERY_MOODS,
  FLAGSHIP_AUDIOBOOKS,
  FLAGSHIP_MUSIC,
  FLAGSHIP_PODCASTS,
  HERO_BANNER_IMAGE,
} from './data/curatedCatalog.ts';
import { audioEngine } from './lib/audioEngine.ts';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase.ts';
import {
  addTrackToPlaylist,
  createPlaylist,
  deletePlaylist,
  ensureUserProfile,
  fetchLikedItems,
  fetchListeningHistory,
  fetchPlaylists,
  fetchPlaylistTracks,
  recordListeningHistory,
  removeLikedItem,
  removeTrackFromPlaylist,
  saveLikedItem,
  updatePlaylistDetails,
} from './lib/libraryService.ts';
import { formatLongDuration, sanitizeFirestoreId } from './lib/format.ts';
import type {
  AlbumSummary,
  AppLanguage,
  ChartSummary,
  HistoryRecord,
  MediaFilter,
  MediaItem,
  PlaylistRecord,
  PlaylistTrackRecord,
  RepeatMode,
  ViewRoute,
} from './types.ts';
import { TRANSLATIONS } from './lib/i18n.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { MediaCard } from './components/MediaCard.tsx';
import { TrackRow } from './components/TrackRow.tsx';
import { PlayerBar } from './components/PlayerBar.tsx';
import { QueueDrawer } from './components/QueueDrawer.tsx';
import { CreatePlaylistModal } from './components/CreatePlaylistModal.tsx';
import { AddToPlaylistModal } from './components/AddToPlaylistModal.tsx';
import { PodcastDetailView } from './components/PodcastDetailView.tsx';
import { AudiobookDetailView } from './components/AudiobookDetailView.tsx';
import { AlbumDetailView } from './components/AlbumDetailView.tsx';
import { ChartDetailView } from './components/ChartDetailView.tsx';
import { ArabicHubView } from './components/ArabicHubView.tsx';
import { CompanyFooter } from './components/CompanyFooter.tsx';
import { MediaArtwork } from './components/MediaArtwork.tsx';

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

export default function App() {
  // Navigation & UI
  const [route, setRoute] = useState<ViewRoute>({ view: 'home' });
  const [historyStack, setHistoryStack] = useState<ViewRoute[]>([{ view: 'home' }]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      return window.localStorage.getItem('maxdance_lang') === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });
  const t = TRANSLATIONS[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem('maxdance_lang', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  // Auth & Cloud Library
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [likedItems, setLikedItems] = useState<MediaItem[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistRecord[]>([]);
  const [playlistTracksMap, setPlaylistTracksMap] = useState<Record<string, PlaylistTrackRecord[]>>({});
  const [listeningHistory, setListeningHistory] = useState<HistoryRecord[]>([]);

  // Modals
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<PlaylistRecord | null>(null);
  const [addToPlaylistItem, setAddToPlaylistItem] = useState<MediaItem | null>(null);

  // Catalog (curated flagship + live API enriched)
  const [liveMusic, setLiveMusic] = useState<MediaItem[]>([]);
  const [arabicMusic, setArabicMusic] = useState<MediaItem[]>([]);
  const [arabicTrending, setArabicTrending] = useState<MediaItem[]>([]);
  const [arabicIcons, setArabicIcons] = useState<MediaItem[]>([]);
  const [arabicPopStars, setArabicPopStars] = useState<MediaItem[]>([]);
  const [arabicRegional, setArabicRegional] = useState<MediaItem[]>([]);
  const [arabicAlbums, setArabicAlbums] = useState<AlbumSummary[]>([]);
  const [livePodcasts, setLivePodcasts] = useState<MediaItem[]>([]);
  const [liveAudiobooks, setLiveAudiobooks] = useState<MediaItem[]>([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState<MediaFilter>('all');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Audio playback state
  const [queue, setQueue] = useState<MediaItem[]>(FLAGSHIP_MUSIC);
  const [currentItem, setCurrentItem] = useState<MediaItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const sleepTimerRef = useRef<number | null>(null);
  const queueRef = useRef(queue);
  const currentItemRef = useRef(currentItem);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  const userRef = useRef(user);
  const lastSavedProgressRef = useRef<{ id: string; sec: number }>({ id: '', sec: 0 });

  useEffect(() => {
    queueRef.current = queue;
    currentItemRef.current = currentItem;
    shuffleRef.current = shuffle;
    repeatRef.current = repeat;
    userRef.current = user;
  }, [queue, currentItem, shuffle, repeat, user]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const navigate = useCallback((next: ViewRoute) => {
    setRoute(next);
    setHistoryStack((prev) => [...prev.slice(-12), next]);
    if (next.view === 'search') {
      if (next.initialFilter) setSearchFilter(next.initialFilter);
      if (typeof next.initialQuery === 'string') setSearchQuery(next.initialQuery);
    }
  }, []);

  const goBack = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length <= 1) {
        setRoute({ view: 'home' });
        return [{ view: 'home' }];
      }
      const nextStack = prev.slice(0, -1);
      setRoute(nextStack[nextStack.length - 1]);
      return nextStack;
    });
  }, []);

  // Load featured live catalog from Express proxy (silent fallback to curated flagship)
  useEffect(() => {
    let active = true;
    fetch('/api/catalog/featured')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            music?: MediaItem[];
            arabicMusic?: MediaItem[];
            arabicTrending?: MediaItem[];
            arabicIcons?: MediaItem[];
            arabicPopStars?: MediaItem[];
            arabicRegional?: MediaItem[];
            arabicAlbums?: AlbumSummary[];
            podcasts?: MediaItem[];
            audiobooks?: MediaItem[];
          } | null
        ) => {
          if (!active || !data) return;
          if (Array.isArray(data.music) && data.music.length > 0) setLiveMusic(data.music);
          if (Array.isArray(data.arabicMusic) && data.arabicMusic.length > 0) {
            setArabicMusic(data.arabicMusic);
          }
          if (Array.isArray(data.arabicTrending) && data.arabicTrending.length > 0) {
            setArabicTrending(data.arabicTrending);
          }
          if (Array.isArray(data.arabicIcons) && data.arabicIcons.length > 0) {
            setArabicIcons(data.arabicIcons);
          }
          if (Array.isArray(data.arabicPopStars) && data.arabicPopStars.length > 0) {
            setArabicPopStars(data.arabicPopStars);
          }
          if (Array.isArray(data.arabicRegional) && data.arabicRegional.length > 0) {
            setArabicRegional(data.arabicRegional);
          }
          if (Array.isArray(data.arabicAlbums) && data.arabicAlbums.length > 0) {
            setArabicAlbums(data.arabicAlbums);
          }
          if (Array.isArray(data.podcasts) && data.podcasts.length > 0) setLivePodcasts(data.podcasts);
          if (Array.isArray(data.audiobooks) && data.audiobooks.length > 0) {
            setLiveAudiobooks(data.audiobooks);
          }
        }
      )
      .catch(() => {
        // Keep flagship catalog seamlessly
      });
    return () => {
      active = false;
    };
  }, []);

  // Combined catalogs
  const allArabicSongs = useMemo(() => {
    const seen = new Set<string>();
    const out: MediaItem[] = [];
    for (const item of [
      ...arabicIcons,
      ...arabicTrending,
      ...arabicPopStars,
      ...arabicRegional,
      ...arabicMusic,
    ]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        out.push(item);
      }
    }
    return out;
  }, [arabicIcons, arabicTrending, arabicPopStars, arabicRegional, arabicMusic]);

  const featuredCharts = useMemo<ChartSummary[]>(() => {
    if (allArabicSongs.length === 0) return [];
    const pickByArtist = (keywords: string[]) =>
      allArabicSongs.filter((t) =>
        keywords.some((k) => t.creator.toLowerCase().includes(k.toLowerCase()))
      );

    const uniqueCovers = (items: MediaItem[]) => {
      const seen = new Set<string>();
      const urls: string[] = [];
      for (const it of items) {
        if (it.artworkUrl && !seen.has(it.artworkUrl)) {
          seen.add(it.artworkUrl);
          urls.push(it.artworkUrl);
        }
        if (urls.length >= 4) break;
      }
      return urls;
    };

    const levantine = pickByArtist(['fairouz', 'fairuz', 'kadim', 'nancy', 'elissa', 'wael']);
    const cairoGold = pickByArtist(['umm', 'amr diab', 'mounir', 'sherine', 'hamaki', 'tamer']);
    const modernPopRap = pickByArtist(['wegz', 'cairokee', 'saad', 'ramy', 'assala', 'sherine', 'tamer']);

    return [
      {
        id: 'chart-top-arabic',
        title: 'Top Arabic 50',
        subtitle: 'Updated daily',
        description: 'The most played Arabic songs across Cairo, Beirut, Dubai, and Amman right now.',
        coverImages: uniqueCovers(arabicTrending.length > 0 ? arabicTrending : allArabicSongs),
        accentHex: '#22C5A6',
        tracks: allArabicSongs.slice(0, 20),
      },
      {
        id: 'chart-levantine',
        title: 'Levantine Legends',
        subtitle: 'Regional chart',
        description: 'Essential voices from Lebanon, Syria, and Iraq spanning Fairuz to Kadim Al Sahir.',
        coverImages: uniqueCovers(levantine.length >= 4 ? levantine : allArabicSongs),
        accentHex: '#C8A464',
        tracks: levantine.length > 0 ? levantine : allArabicSongs.slice(0, 12),
      },
      {
        id: 'chart-cairo-gold',
        title: 'Cairo Gold',
        subtitle: 'Iconic hits',
        description: 'Timeless Egyptian icons and contemporary anthems from Umm Kulthum to Amr Diab.',
        coverImages: uniqueCovers(cairoGold.length >= 4 ? cairoGold : allArabicSongs),
        accentHex: '#6E8BA3',
        tracks: cairoGold.length > 0 ? cairoGold : allArabicSongs.slice(0, 12),
      },
      {
        id: 'chart-arab-pop-rap',
        title: 'Arab Pop & Rap',
        subtitle: 'New wave',
        description: 'Chart-topping pop, rock, and hip-hop from Wegz, Cairokee, Sherine, and more.',
        coverImages: uniqueCovers(modernPopRap.length >= 4 ? modernPopRap : allArabicSongs),
        accentHex: '#8E84B8',
        tracks: modernPopRap.length > 0 ? modernPopRap : allArabicSongs.slice(0, 12),
      },
    ];
  }, [allArabicSongs, arabicTrending]);

  const allMusic = useMemo(() => {
    const seen = new Set(FLAGSHIP_MUSIC.map((m) => m.id));
    const combined = [...FLAGSHIP_MUSIC];
    for (const item of [...arabicTrending, ...arabicMusic, ...liveMusic]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [liveMusic, arabicMusic, arabicTrending]);

  const allPodcasts = useMemo(() => {
    const ids = new Set(FLAGSHIP_PODCASTS.map((p) => p.id));
    return [...FLAGSHIP_PODCASTS, ...livePodcasts.filter((p) => !ids.has(p.id))];
  }, [livePodcasts]);

  const allAudiobooks = useMemo(() => {
    const ids = new Set(FLAGSHIP_AUDIOBOOKS.map((b) => b.id));
    return [...FLAGSHIP_AUDIOBOOKS, ...liveAudiobooks.filter((b) => !ids.has(b.id))];
  }, [liveAudiobooks]);

  const likedIdSet = useMemo(
    () => new Set(likedItems.map((i) => sanitizeFirestoreId(i.id))),
    [likedItems]
  );

  // Firebase Auth listener & library sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAvatarImgFailed(false);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          const [likes, pls, hist] = await Promise.all([
            fetchLikedItems(nextUser.uid),
            fetchPlaylists(nextUser.uid),
            fetchListeningHistory(nextUser.uid),
          ]);
          setLikedItems(likes);
          setPlaylists(pls);
          setListeningHistory(hist);
        } catch {
          showToast('Could not sync your cloud library right now.');
        }
      } else {
        setLikedItems([]);
        setPlaylists([]);
        setPlaylistTracksMap({});
        setListeningHistory([]);
      }
    });
    return () => unsub();
  }, [showToast]);

  // Load playlist tracks lazily when viewing a playlist
  useEffect(() => {
    if (route.view !== 'playlist' || !user) return;
    const plId = route.playlistId;
    if (playlistTracksMap[plId]) return;

    fetchPlaylistTracks(user.uid, plId)
      .then((tracks) => {
        setPlaylistTracksMap((prev) => ({ ...prev, [plId]: tracks }));
      })
      .catch(() => {
        showToast('Could not load playlist tracks.');
      });
  }, [route, user, playlistTracksMap, showToast]);

  // Debounced live search across catalog proxy + local flagship filter
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    let cancelled = false;
    setSearchLoading(true);

    const localMatches = [...allMusic, ...allPodcasts, ...allAudiobooks].filter((item) => {
      if (searchFilter !== 'all' && item.mediaType !== searchFilter) return false;
      const hay = `${item.title} ${item.creator} ${item.genre} ${item.collectionName}`.toLowerCase();
      return hay.includes(trimmed.toLowerCase());
    });

    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        q: trimmed,
        media: searchFilter,
        limit: '24',
      });
      fetch(`/api/catalog/search?${params.toString()}`)
        .then((res) => (res.ok ? res.json() : { items: [] }))
        .then((data: { items?: MediaItem[] }) => {
          if (cancelled) return;
          const remote = Array.isArray(data.items) ? data.items : [];
          const seen = new Set<string>();
          const merged: MediaItem[] = [];
          for (const item of [...remote, ...localMatches]) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          setSearchResults(merged);
        })
        .catch(() => {
          if (!cancelled) setSearchResults(localMatches);
        })
        .finally(() => {
          if (!cancelled) setSearchLoading(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchFilter, allMusic, allPodcasts, allAudiobooks]);

  // Playback core functions
  const playItem = useCallback(
    async (item: MediaItem, nextQueue?: MediaItem[], startAtSec = 0) => {
      if (currentItemRef.current?.id === item.id && nextQueue === undefined && startAtSec === 0) {
        if (isPlaying) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          await audioEngine.resume();
          setIsPlaying(true);
        }
        return;
      }

      if (nextQueue && nextQueue.length > 0) {
        setQueue(nextQueue);
      } else if (!queueRef.current.some((q) => q.id === item.id)) {
        setQueue((prev) => [item, ...prev.slice(0, 29)]);
      }

      setCurrentItem(item);
      setCurrentTime(startAtSec);
      setDuration(item.durationSec || 210);
      setIsPlaying(true);
      await audioEngine.loadAndPlay(item, startAtSec);

      // Save to listening history (signed in -> Firestore, else local session)
      const activeUser = userRef.current;
      const safeId = sanitizeFirestoreId(item.id);
      lastSavedProgressRef.current = { id: safeId, sec: startAtSec };

      if (activeUser) {
        void recordListeningHistory(activeUser.uid, item, startAtSec)
          .then(() => {
            setListeningHistory((prev) => {
              const entry: HistoryRecord = {
                ...item,
                id: safeId,
                ownerId: activeUser.uid,
                progressSec: startAtSec,
                playedAtMs: Date.now(),
              };
              return [entry, ...prev.filter((h) => h.id !== safeId)].slice(0, 40);
            });
          })
          .catch(() => {});
      }
    },
    [isPlaying]
  );

  const playNext = useCallback(() => {
    const q = queueRef.current;
    const curr = currentItemRef.current;
    if (q.length === 0) return;

    if (repeatRef.current === 'one' && curr) {
      audioEngine.seek(0);
      void audioEngine.resume();
      setIsPlaying(true);
      return;
    }

    if (shuffleRef.current && q.length > 1) {
      const candidates = q.filter((item) => item.id !== curr?.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      if (next) void playItem(next, q);
      return;
    }

    const idx = curr ? q.findIndex((item) => item.id === curr.id) : -1;
    if (idx === -1) {
      void playItem(q[0], q);
      return;
    }
    if (idx + 1 < q.length) {
      void playItem(q[idx + 1], q);
    } else if (repeatRef.current === 'all') {
      void playItem(q[0], q);
    } else {
      setIsPlaying(false);
    }
  }, [playItem]);

  const playPrev = useCallback(() => {
    if (currentTime > 3) {
      audioEngine.seek(0);
      return;
    }
    const q = queueRef.current;
    const curr = currentItemRef.current;
    if (q.length === 0) return;
    const idx = curr ? q.findIndex((item) => item.id === curr.id) : -1;
    const prevIdx = idx <= 0 ? q.length - 1 : idx - 1;
    void playItem(q[prevIdx], q);
  }, [currentTime, playItem]);

  // Wire audioEngine callbacks once
  useEffect(() => {
    audioEngine.setCallbacks({
      onTimeUpdate: (sec, dur) => {
        setCurrentTime(sec);
        setDuration(dur);

        // Save podcast/audiobook resume progress every ~15 seconds for signed-in users
        const activeUser = userRef.current;
        const curr = currentItemRef.current;
        if (
          activeUser &&
          curr &&
          (curr.mediaType === 'podcast' || curr.mediaType === 'audiobook') &&
          Math.abs(sec - lastSavedProgressRef.current.sec) >= 15
        ) {
          const safeId = sanitizeFirestoreId(curr.id);
          lastSavedProgressRef.current = { id: safeId, sec };
          void recordListeningHistory(activeUser.uid, curr, sec).catch(() => {});
        }
      },
      onEnded: () => {
        playNext();
      },
    });
  }, [playNext]);

  // Clean up audio engine on unmount
  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  // Keyboard spacebar play/pause when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isEditable) return;

      if (e.code === 'Space' && currentItemRef.current) {
        e.preventDefault();
        if (isPlaying) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          void audioEngine.resume();
          setIsPlaying(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepTimerRef.current !== null) {
      window.clearInterval(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (sleepMinutesLeft === null) return;

    sleepTimerRef.current = window.setInterval(() => {
      setSleepMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          audioEngine.pause();
          setIsPlaying(false);
          showToast('Sleep timer paused playback.');
          return null;
        }
        return prev - 1;
      });
    }, 60_000);

    return () => {
      if (sleepTimerRef.current !== null) window.clearInterval(sleepTimerRef.current);
    };
  }, [sleepMinutesLeft, showToast]);

  const handleTogglePlay = async () => {
    if (!currentItem) {
      if (queue.length > 0) await playItem(queue[0], queue);
      return;
    }
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else {
      await audioEngine.resume();
      setIsPlaying(true);
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    audioEngine.seek(sec);
  };

  const handleVolumeChange = (vol: number) => {
    setVolume(vol);
    if (muted && vol > 0) setMuted(false);
    audioEngine.setVolume(vol);
    audioEngine.setMuted(false);
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    audioEngine.setMuted(next);
  };

  const handleCycleRate = () => {
    const idx = PLAYBACK_RATES.indexOf(playbackRate);
    const next = PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length];
    setPlaybackRate(next);
    audioEngine.setPlaybackRate(next);
    showToast(`Playback speed set to ${next}x`);
  };

  const handleCycleRepeat = () => {
    setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('Signed in. Your library is synced.');
    } catch {
      showToast('Sign-in was canceled or blocked.');
    }
  };

  const handleSignOut = async () => {
    setAccountMenuOpen(false);
    await signOutUser();
    showToast('Signed out.');
  };

  const handleToggleLike = async (item: MediaItem) => {
    const safeId = sanitizeFirestoreId(item.id);
    const alreadyLiked = likedIdSet.has(safeId);

    if (!user) {
      // Allow immediate session feedback with gentle sign-in prompt
      if (alreadyLiked) {
        setLikedItems((prev) => prev.filter((i) => sanitizeFirestoreId(i.id) !== safeId));
        showToast('Removed from saved items.');
      } else {
        setLikedItems((prev) => [{ ...item, id: safeId }, ...prev]);
        showToast('Saved for this session. Sign in to sync across devices.');
      }
      return;
    }

    try {
      if (alreadyLiked) {
        await removeLikedItem(user.uid, safeId);
        setLikedItems((prev) => prev.filter((i) => sanitizeFirestoreId(i.id) !== safeId));
        showToast('Removed from your library.');
      } else {
        await saveLikedItem(user.uid, item);
        setLikedItems((prev) => [{ ...item, id: safeId }, ...prev.filter((i) => i.id !== safeId)]);
        showToast('Saved to your library.');
      }
    } catch {
      showToast('Could not update saved items.');
    }
  };

  const handleRequestCreatePlaylist = () => {
    if (!user) {
      showToast('Sign in to create and save playlists.');
      void handleSignIn();
      return;
    }
    setEditingPlaylist(null);
    setCreatePlaylistOpen(true);
  };

  const handleSavePlaylist = async (name: string, description: string, accentTone: string) => {
    if (!user) return;
    if (editingPlaylist) {
      await updatePlaylistDetails(user.uid, editingPlaylist.id, name, description, accentTone);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === editingPlaylist.id
            ? { ...p, name, description, accentTone, updatedAtMs: Date.now() }
            : p
        )
      );
      showToast('Playlist updated.');
    } else {
      const created = await createPlaylist(user.uid, name, description, accentTone);
      setPlaylists((prev) => [created, ...prev]);
      setPlaylistTracksMap((prev) => ({ ...prev, [created.id]: [] }));
      navigate({ view: 'playlist', playlistId: created.id });
      showToast(`Created "${created.name}".`);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    if (!user) return;
    await deletePlaylist(user.uid, playlistId);
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    setPlaylistTracksMap((prev) => {
      const copy = { ...prev };
      delete copy[playlistId];
      return copy;
    });
    navigate({ view: 'library', tab: 'playlists' });
    showToast('Playlist deleted.');
  };

  const handleRequestAddToPlaylist = (item: MediaItem) => {
    if (!user) {
      showToast('Sign in to add items to playlists.');
      void handleSignIn();
      return;
    }
    setAddToPlaylistItem(item);
  };

  const handleAddTrackToPlaylist = async (playlistId: string, item: MediaItem) => {
    if (!user) return;
    try {
      const added = await addTrackToPlaylist(user.uid, playlistId, item);
      setPlaylistTracksMap((prev) => {
        const existing = prev[playlistId] || [];
        return {
          ...prev,
          [playlistId]: [...existing.filter((t) => t.id !== added.id), added],
        };
      });
      const pl = playlists.find((p) => p.id === playlistId);
      showToast(`Added to ${pl?.name || 'playlist'}.`);
    } catch {
      showToast('Could not add item to playlist.');
    }
  };

  const handleRemoveTrackFromPlaylist = async (playlistId: string, item: MediaItem) => {
    if (!user) return;
    try {
      await removeTrackFromPlaylist(user.uid, playlistId, item.id);
      setPlaylistTracksMap((prev) => ({
        ...prev,
        [playlistId]: (prev[playlistId] || []).filter((t) => t.id !== item.id),
      }));
      showToast('Removed from playlist.');
    } catch {
      showToast('Could not remove track.');
    }
  };

  const handleOpenItem = (item: MediaItem) => {
    if (item.mediaType === 'podcast') {
      navigate({ view: 'podcast', item });
    } else if (item.mediaType === 'audiobook') {
      navigate({ view: 'audiobook', item });
    } else {
      void playItem(item);
    }
  };

  const handleOpenCurrent = (item: MediaItem) => {
    if (item.mediaType === 'podcast') {
      navigate({ view: 'podcast', item });
    } else if (item.mediaType === 'audiobook') {
      navigate({ view: 'audiobook', item });
    } else {
      setQueueOpen(true);
    }
  };

  const activePlaylist =
    route.view === 'playlist' ? playlists.find((p) => p.id === route.playlistId) || null : null;
  const activePlaylistTracks = activePlaylist ? playlistTracksMap[activePlaylist.id] || [] : [];

  const libraryTab = route.view === 'library' ? route.tab || 'liked' : 'liked';

  const getBookProgress = (bookId: string): number => {
    const entry = listeningHistory.find((h) => h.id === sanitizeFirestoreId(bookId));
    return entry?.progressSec || 0;
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0B0C0E] text-[#F3F4F6]">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Navigation Rail */}
        <Sidebar
          route={route}
          language={language}
          onNavigate={navigate}
          playlists={playlists}
          likedCount={likedItems.length}
          onCreatePlaylist={handleRequestCreatePlaylist}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Center Main Viewport */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Sleek One-Row Header */}
          <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0B0C0E]/95 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#A1A9B8] hover:bg-white/[0.06] hover:text-white lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              <span
                className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 lg:hidden"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                maxdance
              </span>

              {/* Global Search Input */}
              <div className="relative hidden w-full max-w-md sm:block">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707988]" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => {
                    if (route.view !== 'search') navigate({ view: 'search' });
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (route.view !== 'search') navigate({ view: 'search' });
                  }}
                  placeholder={t.header.searchPlaceholder}
                  aria-label="Search catalog"
                  className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#13161B] ps-9 pe-8 text-sm text-white placeholder:text-[#707988] transition-colors focus:border-[#22C5A6]/60 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute end-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#707988] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Right: Language toggle + Mobile Search trigger + Account Action */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setLanguage((prev) => (prev === 'en' ? 'ar' : 'en'))}
                aria-label={t.langToggleAria}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#14171D] px-3 text-xs font-medium text-[#D1D5DB] transition-colors hover:border-[#22C5A6]/50 hover:text-white whitespace-nowrap shrink-0"
              >
                <Globe className="h-3.5 w-3.5 text-[#22C5A6]" />
                <span>{t.langToggleLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate({ view: 'search' })}
                aria-label="Search"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A1A9B8] hover:bg-white/[0.06] hover:text-white sm:hidden"
              >
                <Search className="h-5 w-5" />
              </button>

              {!authReady ? (
                <div className="h-9 w-20 animate-pulse rounded-lg bg-white/[0.06]" />
              ) : user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    className="flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#14171D] px-2.5 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#1B1F27] whitespace-nowrap shrink-0"
                  >
                    {user.photoURL && !avatarImgFailed ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'Listener'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarImgFailed(true)}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#22C5A6]/20 text-[#22C5A6]">
                        <UserIcon className="h-3.5 w-3.5" />
                      </span>
                    )}
                    <span className="hidden max-w-[120px] truncate sm:inline">
                      {user.displayName?.split(' ')[0] || t.header.account}
                    </span>
                  </button>

                  {accountMenuOpen && (
                    <div className="absolute end-0 top-12 z-30 w-52 rounded-lg border border-white/10 bg-[#14171D] p-1.5 shadow-xl">
                      <div className="border-b border-white/[0.07] px-3 py-2">
                        <p className="truncate text-sm font-medium text-white">
                          {user.displayName || 'Listener'}
                        </p>
                        <p className="truncate text-xs text-[#707988]">{user.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          navigate({ view: 'library', tab: 'liked' });
                        }}
                        className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-[#D1D5DB] hover:bg-white/[0.06] hover:text-white"
                      >
                        <Heart className="h-4 w-4" />
                        <span>{t.header.yourLibrary}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-[#D1D5DB] hover:bg-white/[0.06] hover:text-white"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t.header.signOut}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#22C5A6] whitespace-nowrap shrink-0"
                >
                  {t.header.signIn}
                </button>
              )}
            </div>
          </header>

          {/* Main Scrollable Content */}
          <main className="cadence-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
            <div className="mx-auto max-w-[1220px] pb-8">
              {/* HOME / DISCOVER */}
              {route.view === 'home' && (
                <div className="space-y-12">
                  {/* Editorial Hero Banner */}
                  <section className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121418]">
                    <div className="grid items-stretch lg:grid-cols-[1.05fr_1fr]">
                      <div className="relative z-10 flex flex-col justify-between p-7 sm:p-10 lg:p-12">
                        <p className="text-xs font-medium text-[#22C5A6]">
                          {t.hero.eyebrow}
                        </p>
                        <div className="my-6 space-y-3">
                          <h1
                            className="font-bold tracking-tight text-white"
                            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.2rem)', lineHeight: 1.08 }}
                          >
                            {t.hero.title}
                          </h1>
                          <p className="max-w-lg text-[15px] leading-relaxed text-[#A1A9B8]">
                            {t.hero.subtitle}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              const list = allArabicSongs.length > 0 ? allArabicSongs : allMusic;
                              if (list.length > 0) void playItem(list[0], list);
                            }}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#2DD4B5] whitespace-nowrap"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>{t.hero.startListening}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate({ view: 'arabic' })}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#22C5A6]/40 bg-[#22C5A6]/10 px-5 py-2.5 text-sm font-medium text-[#22C5A6] transition-colors hover:bg-[#22C5A6]/20 whitespace-nowrap"
                          >
                            <Globe className="h-4 w-4" />
                            <span>{t.hero.exploreArabic}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate({ view: 'search' })}
                            className="rounded-lg border border-white/14 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06] whitespace-nowrap"
                          >
                            {t.hero.browseCatalog}
                          </button>
                        </div>
                      </div>

                      <div className="relative min-h-[220px] lg:min-h-[340px] bg-[#161B22]">
                        {!heroImgFailed ? (
                          <img
                            src={HERO_BANNER_IMAGE}
                            alt="Minimalist analog vinyl turntable and glowing tube amplifier inside a dark studio at twilight"
                            referrerPolicy="no-referrer"
                            onError={() => setHeroImgFailed(true)}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="h-full w-full"
                            style={{
                              background:
                                'radial-gradient(circle at 70% 35%, rgba(34,197,166,0.22), transparent 60%), linear-gradient(135deg, #161C24 0%, #0E1116 100%)',
                            }}
                          />
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121418] via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#121418] lg:via-[#121418]/20 lg:to-transparent"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Recently Played Strip (if any) */}
                  {listeningHistory.length > 0 && (
                    <section>
                      <div className="mb-4 flex items-baseline justify-between">
                        <h2 className="text-xl font-semibold tracking-tight text-white">
                          {t.home.jumpBackIn}
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'library', tab: 'history' })}
                          className="text-xs font-medium text-[#A1A9B8] hover:text-white"
                        >
                          {t.home.seeAll}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {listeningHistory.slice(0, 5).map((item) => (
                          <MediaCard
                            key={`hist-${item.id}`}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            onPlay={(it) => void playItem(it, listeningHistory, item.progressSec)}
                            onOpen={handleOpenItem}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Essential Arabic Singers */}
                  <section>
                    <div className="mb-5 flex items-baseline justify-between">
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-white">
                          {t.home.essentialMusic}
                        </h2>
                        <p className="mt-0.5 text-sm text-[#707988]">
                          {t.home.essentialMusicSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'arabic' })}
                        className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                      >
                        {t.home.viewAll}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                      {(arabicIcons.length > 0 ? arabicIcons : allArabicSongs.length > 0 ? allArabicSongs : allMusic)
                        .slice(0, 6)
                        .map((item) => (
                          <MediaCard
                            key={`icon-${item.id}`}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            onPlay={(it) =>
                              void playItem(
                                it,
                                arabicIcons.length > 0 ? arabicIcons : allArabicSongs.length > 0 ? allArabicSongs : allMusic
                              )
                            }
                          />
                        ))}
                    </div>
                  </section>

                  {/* Trending Songs (Arabic Singers) */}
                  {arabicTrending.length > 0 && (
                    <section>
                      <div className="mb-5 flex items-baseline justify-between">
                        <div>
                          <h2 className="text-xl font-semibold tracking-tight text-white">
                            {t.home.trendingSongs}
                          </h2>
                          <p className="mt-0.5 text-sm text-[#707988]">
                            {t.home.trendingSongsSub}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'arabic' })}
                          className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                        >
                          {t.home.showAll}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                        {arabicTrending.slice(0, 6).map((item) => (
                          <MediaCard
                            key={item.id}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            onPlay={(it) => void playItem(it, arabicTrending)}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Popular Albums and Singles (Arabic Singers) */}
                  {arabicAlbums.length > 0 && (
                    <section>
                      <div className="mb-5 flex items-baseline justify-between">
                        <div>
                          <h2 className="text-xl font-semibold tracking-tight text-white">
                            {t.home.popularAlbums}
                          </h2>
                          <p className="mt-0.5 text-sm text-[#707988]">
                            {t.home.popularAlbumsSub}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'arabic' })}
                          className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                        >
                          {t.home.showAll}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                        {arabicAlbums.slice(0, 6).map((album) => (
                          <article key={album.id} className="group flex flex-col">
                            <button
                              type="button"
                              onClick={() => navigate({ view: 'album', album })}
                              className="block w-full text-start focus-visible:ring-2 focus-visible:ring-[#22C5A6] rounded-lg"
                              aria-label={`Open album ${album.title}`}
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
                                onClick={() => navigate({ view: 'album', album })}
                                className="block w-full truncate text-start text-sm font-semibold text-[#F3F4F6] group-hover:text-[#22C5A6] transition-colors"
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

                  {/* Featured Charts (All Arabic Singers) */}
                  {featuredCharts.length > 0 && (
                    <section>
                      <div className="mb-5 flex items-baseline justify-between">
                        <div>
                          <h2 className="text-xl font-semibold tracking-tight text-white">
                            {t.home.featuredCharts}
                          </h2>
                          <p className="mt-0.5 text-sm text-[#707988]">
                            {t.home.featuredChartsSub}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'arabic' })}
                          className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                        >
                          {t.home.showAll}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {featuredCharts.map((chart) => {
                          const chartActive = chart.tracks.some((tr) => tr.id === currentItem?.id);
                          return (
                            <article key={chart.id} className="group flex flex-col">
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={() => navigate({ view: 'chart', chart })}
                                  className="grid w-full aspect-square grid-cols-2 grid-rows-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#161920] transition-transform duration-200 group-hover:scale-[1.015]"
                                  aria-label={`Open chart ${chart.title}`}
                                >
                                  {chart.coverImages.slice(0, 4).map((src, i) => (
                                    <MediaArtwork
                                      key={`${chart.id}-c-${i}`}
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
                                    if (chart.tracks.length > 0) {
                                      void playItem(chart.tracks[0], chart.tracks);
                                    }
                                  }}
                                  aria-label={`Play ${chart.title}`}
                                  className={`absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#22C5A6] text-[#0B0C0E] shadow-lg transition-all duration-150 hover:scale-105 hover:bg-[#2DD4B5] ${
                                    chartActive
                                      ? 'opacity-100 translate-y-0'
                                      : 'opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100'
                                  }`}
                                >
                                  {chartActive && isPlaying ? (
                                    <Pause className="h-4 w-4 fill-current" />
                                  ) : (
                                    <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                                  )}
                                </button>
                              </div>
                              <div className="mt-2.5 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => navigate({ view: 'chart', chart })}
                                  className="block w-full truncate text-start text-sm font-semibold text-white group-hover:text-[#22C5A6] transition-colors"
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

                  {/* Arabic Pop Stars (replaces Shows & podcasts) */}
                  <section>
                    <div className="mb-5 flex items-baseline justify-between">
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-white">
                          {t.home.showsPodcasts}
                        </h2>
                        <p className="mt-0.5 text-sm text-[#707988]">
                          {t.home.showsPodcastsSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'arabic' })}
                        className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                      >
                        {t.home.viewAll}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                      {(arabicPopStars.length > 0 ? arabicPopStars : arabicMusic)
                        .slice(0, 4)
                        .map((item) => (
                          <MediaCard
                            key={`pop-${item.id}`}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            onPlay={(it) =>
                              void playItem(
                                it,
                                arabicPopStars.length > 0 ? arabicPopStars : arabicMusic
                              )
                            }
                          />
                        ))}
                    </div>
                  </section>

                  {/* Gulf, Levantine & Maghreb Arabic Singers (replaces Unabridged audiobooks) */}
                  <section>
                    <div className="mb-5 flex items-baseline justify-between">
                      <div>
                        <h2 className="text-xl font-semibold tracking-tight text-white">
                          {t.home.audiobooks}
                        </h2>
                        <p className="mt-0.5 text-sm text-[#707988]">
                          {t.home.audiobooksSub}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'arabic' })}
                        className="text-xs font-medium text-[#A1A9B8] hover:text-white whitespace-nowrap"
                      >
                        {t.home.viewAll}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                      {(arabicRegional.length > 0 ? arabicRegional : arabicTrending)
                        .slice(0, 4)
                        .map((item) => (
                          <MediaCard
                            key={`reg-${item.id}`}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            onPlay={(it) =>
                              void playItem(
                                it,
                                arabicRegional.length > 0 ? arabicRegional : arabicTrending
                              )
                            }
                          />
                        ))}
                    </div>
                  </section>
                </div>
              )}

              {/* SEARCH */}
              {route.view === 'search' && (
                <div className="space-y-8">
                  <div className="space-y-4">
                    <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                      Search catalog
                    </h1>

                    {/* Mobile search box */}
                    <div className="relative sm:hidden">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#707988]" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Songs, artists, podcasts, books..."
                        className="h-11 w-full rounded-lg border border-white/10 bg-[#13161B] pl-9 pr-4 text-sm text-white placeholder:text-[#707988] focus:border-[#22C5A6] focus:outline-none"
                      />
                    </div>

                    {/* Interactive Segmented Filter Controls */}
                    <div className="inline-flex items-center gap-1 rounded-lg bg-[#14171D] p-1">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'music', label: 'Music' },
                          { id: 'podcast', label: 'Podcasts' },
                          { id: 'audiobook', label: 'Audiobooks' },
                        ] as { id: MediaFilter; label: string }[]
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSearchFilter(tab.id)}
                          className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            searchFilter === tab.id
                              ? 'bg-[#22C5A6] text-[#0B0C0E]'
                              : 'text-[#A1A9B8] hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!searchQuery.trim() ? (
                    <section className="space-y-4">
                      <h2 className="text-base font-semibold text-white">Explore genres &amp; moods</h2>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {DISCOVERY_MOODS.map((mood) => (
                          <button
                            key={mood.label}
                            type="button"
                            onClick={() => {
                              setSearchFilter(mood.media);
                              setSearchQuery(mood.query);
                            }}
                            className="flex flex-col items-start justify-between rounded-xl border border-white/[0.08] bg-[#13161B] p-5 text-left transition-colors hover:border-[#22C5A6]/40 hover:bg-[#191D24]"
                          >
                            <span className="text-sm font-semibold text-white">{mood.label}</span>
                            <span className="mt-2 text-xs text-[#707988] capitalize">
                              {mood.media === 'all' ? 'Mixed catalog' : `${mood.media}s`}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ) : searchLoading ? (
                    <div className="space-y-2.5">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div key={n} className="h-14 animate-pulse rounded-lg bg-white/[0.04]" />
                      ))}
                    </div>
                  ) : searchResults.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.08] bg-[#121418] px-6 py-12 text-center">
                      <p className="text-sm font-medium text-white">
                        No results found for “{searchQuery}”
                      </p>
                      <p className="mt-1 text-xs text-[#707988]">
                        Try a different artist, album, show title, or switch the category filter.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="pb-2 text-xs text-[#707988] tabular-nums">
                        {searchResults.length} results for “{searchQuery}”
                      </p>
                      <div className="divide-y divide-white/[0.05]">
                        {searchResults.map((item, idx) => (
                          <TrackRow
                            key={item.id}
                            index={idx}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            isLiked={likedIdSet.has(sanitizeFirestoreId(item.id))}
                            showType
                            onPlay={(it) => {
                              if (it.mediaType === 'podcast' || it.mediaType === 'audiobook') {
                                handleOpenItem(it);
                              } else {
                                void playItem(it, searchResults);
                              }
                            }}
                            onToggleLike={handleToggleLike}
                            onAddToPlaylist={handleRequestAddToPlaylist}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* MUSIC BROWSE */}
              {route.view === 'music' && (() => {
                const activeMusicFilter = route.filter || 'all';
                const displayedMusic = activeMusicFilter === 'arabic' ? arabicMusic : allMusic;
                return (
                  <div className="space-y-8">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                      <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white">
                          {activeMusicFilter === 'arabic' ? 'Arabic singer albums' : 'Music'}
                        </h1>
                        <p className="mt-1 text-sm text-[#A1A9B8]">
                          {displayedMusic.length}{' '}
                          {activeMusicFilter === 'arabic'
                            ? 'tracks and classic Arabic albums ready to play'
                            : 'curated tracks and live releases ready to play'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={displayedMusic.length === 0}
                        onClick={() => {
                          if (displayedMusic.length > 0) void playItem(displayedMusic[0], displayedMusic);
                        }}
                        className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#22C5A6] px-4 py-2 text-sm font-semibold text-[#0B0C0E] hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>Play all</span>
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-lg bg-[#14171D] p-1">
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'music', filter: 'all' })}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeMusicFilter === 'all'
                            ? 'bg-[#22C5A6] text-[#0B0C0E]'
                            : 'text-[#A1A9B8] hover:text-white'
                        }`}
                      >
                        All music
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'music', filter: 'arabic' })}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeMusicFilter === 'arabic'
                            ? 'bg-[#22C5A6] text-[#0B0C0E]'
                            : 'text-[#A1A9B8] hover:text-white'
                        }`}
                      >
                        Arabic albums
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                      {displayedMusic.slice(0, 10).map((item) => (
                        <MediaCard
                          key={item.id}
                          item={item}
                          isActive={currentItem?.id === item.id}
                          isPlaying={isPlaying}
                          onPlay={(it) => void playItem(it, displayedMusic)}
                        />
                      ))}
                    </div>

                    <section className="border-t border-white/[0.08] pt-6">
                      <h2 className="mb-3 text-lg font-semibold text-white">All tracks</h2>
                      <div>
                        {displayedMusic.map((item, idx) => (
                          <TrackRow
                            key={`tr-${item.id}`}
                            index={idx}
                            item={item}
                            isActive={currentItem?.id === item.id}
                            isPlaying={isPlaying}
                            isLiked={likedIdSet.has(sanitizeFirestoreId(item.id))}
                            onPlay={(it) => void playItem(it, displayedMusic)}
                            onToggleLike={handleToggleLike}
                            onAddToPlaylist={handleRequestAddToPlaylist}
                          />
                        ))}
                      </div>
                    </section>
                  </div>
                );
              })()}

              {/* PODCASTS BROWSE */}
              {route.view === 'podcasts' && (
                <div className="space-y-8">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Podcasts</h1>
                    <p className="mt-1 text-sm text-[#A1A9B8]">
                      Open any show to browse episodes, follow updates, and listen with resume support.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                    {allPodcasts.map((item) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        isActive={currentItem?.id === item.id}
                        isPlaying={isPlaying}
                        onPlay={(it) => void playItem(it, allPodcasts)}
                        onOpen={handleOpenItem}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* AUDIOBOOKS BROWSE */}
              {route.view === 'audiobooks' && (
                <div className="space-y-8">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white">Audiobooks</h1>
                    <p className="mt-1 text-sm text-[#A1A9B8]">
                      Unabridged editions with chapter navigation, variable speed, and sleep timers.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {allAudiobooks.map((item) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        isActive={currentItem?.id === item.id}
                        isPlaying={isPlaying}
                        onPlay={(it) => void playItem(it, allAudiobooks)}
                        onOpen={handleOpenItem}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* LIBRARY */}
              {route.view === 'library' && (
                <div className="space-y-8">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h1 className="text-3xl font-bold tracking-tight text-white">Your library</h1>
                      <p className="mt-1 text-sm text-[#A1A9B8]">
                        {user
                          ? 'Synced across your devices.'
                          : 'Sign in to save playlists, likes, and listening progress permanently.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRequestCreatePlaylist}
                      className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#22C5A6] px-4 py-2 text-sm font-semibold text-[#0B0C0E] hover:bg-[#2DD4B5] whitespace-nowrap"
                    >
                      <Plus className="h-4 w-4" />
                      <span>New playlist</span>
                    </button>
                  </div>

                  {/* Library Tabs */}
                  <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#14171D] p-1">
                    {(
                      [
                        { id: 'liked', label: 'Saved items' },
                        { id: 'playlists', label: 'Playlists' },
                        { id: 'podcasts', label: 'Podcasts' },
                        { id: 'audiobooks', label: 'Audiobooks' },
                        { id: 'history', label: 'History' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => navigate({ view: 'library', tab: t.id })}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          libraryTab === t.id
                            ? 'bg-white text-[#0B0C0E]'
                            : 'text-[#A1A9B8] hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {libraryTab === 'liked' && (
                    <div>
                      {likedItems.length === 0 ? (
                        <div className="rounded-xl border border-white/[0.08] bg-[#121418] px-6 py-12 text-center">
                          <p className="text-sm font-medium text-white">No saved items yet</p>
                          <p className="mt-1 text-xs text-[#707988]">
                            Click the heart icon on any song, podcast, or audiobook to collect it here.
                          </p>
                          <button
                            type="button"
                            onClick={() => navigate({ view: 'home' })}
                            className="mt-5 rounded-lg border border-white/14 px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.06]"
                          >
                            Discover audio
                          </button>
                        </div>
                      ) : (
                        <div>
                          {likedItems.map((item, idx) => (
                            <TrackRow
                              key={item.id}
                              index={idx}
                              item={item}
                              isActive={currentItem?.id === item.id}
                              isPlaying={isPlaying}
                              isLiked
                              showType
                              onPlay={(it) => void playItem(it, likedItems)}
                              onToggleLike={handleToggleLike}
                              onAddToPlaylist={handleRequestAddToPlaylist}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {libraryTab === 'playlists' && (
                    <div>
                      {playlists.length === 0 ? (
                        <div className="rounded-xl border border-white/[0.08] bg-[#121418] px-6 py-12 text-center">
                          <p className="text-sm font-medium text-white">No playlists yet</p>
                          <p className="mt-1 text-xs text-[#707988]">
                            Group favorite tracks, podcast episodes, and audiobook chapters into custom lists.
                          </p>
                          <button
                            type="button"
                            onClick={handleRequestCreatePlaylist}
                            className="mt-5 rounded-lg bg-[#22C5A6] px-4 py-2 text-xs font-semibold text-[#0B0C0E] hover:bg-[#2DD4B5]"
                          >
                            Create first playlist
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                          {playlists.map((pl) => (
                            <button
                              key={pl.id}
                              type="button"
                              onClick={() => navigate({ view: 'playlist', playlistId: pl.id })}
                              className="group text-left"
                            >
                              <MediaArtwork
                                alt={pl.name}
                                title={pl.name}
                                accentHex={pl.accentTone}
                                rounded="lg"
                                className="w-full transition-transform duration-200 group-hover:scale-[1.015]"
                              />
                              <p className="mt-2.5 truncate text-sm font-semibold text-white group-hover:text-[#22C5A6]">
                                {pl.name}
                              </p>
                              <p className="truncate text-xs text-[#707988]">
                                {pl.description || 'Custom playlist'}
                              </p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {libraryTab === 'podcasts' && (
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                      {likedItems.filter((i) => i.mediaType === 'podcast').length === 0 ? (
                        <p className="col-span-full py-10 text-sm text-[#707988]">
                          You are not following any podcasts yet.
                        </p>
                      ) : (
                        likedItems
                          .filter((i) => i.mediaType === 'podcast')
                          .map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              isActive={currentItem?.id === item.id}
                              isPlaying={isPlaying}
                              onPlay={(it) => void playItem(it)}
                              onOpen={handleOpenItem}
                            />
                          ))
                      )}
                    </div>
                  )}

                  {libraryTab === 'audiobooks' && (
                    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                      {likedItems.filter((i) => i.mediaType === 'audiobook').length === 0 ? (
                        <p className="col-span-full py-10 text-sm text-[#707988]">
                          You have not saved any audiobooks yet.
                        </p>
                      ) : (
                        likedItems
                          .filter((i) => i.mediaType === 'audiobook')
                          .map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              isActive={currentItem?.id === item.id}
                              isPlaying={isPlaying}
                              onPlay={(it) => void playItem(it)}
                              onOpen={handleOpenItem}
                            />
                          ))
                      )}
                    </div>
                  )}

                  {libraryTab === 'history' && (
                    <div>
                      {listeningHistory.length === 0 ? (
                        <p className="py-10 text-sm text-[#707988]">
                          Your recently played items will appear here.
                        </p>
                      ) : (
                        <div>
                          {listeningHistory.map((item, idx) => (
                            <TrackRow
                              key={`h-${item.id}`}
                              index={idx}
                              item={item}
                              isActive={currentItem?.id === item.id}
                              isPlaying={isPlaying}
                              isLiked={likedIdSet.has(sanitizeFirestoreId(item.id))}
                              showType
                              onPlay={(it) => void playItem(it, listeningHistory, item.progressSec)}
                              onToggleLike={handleToggleLike}
                              onAddToPlaylist={handleRequestAddToPlaylist}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* PLAYLIST DETAIL */}
              {route.view === 'playlist' && activePlaylist && (
                <div className="space-y-8">
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
                    <MediaArtwork
                      alt={activePlaylist.name}
                      title={activePlaylist.name}
                      accentHex={activePlaylist.accentTone}
                      rounded="xl"
                      className="h-44 w-44 sm:h-48 sm:w-48 shadow-xl"
                    />
                    <div className="min-w-0 flex-1 space-y-3">
                      <p className="text-xs font-medium text-[#A1A9B8]">
                        Playlist · {activePlaylistTracks.length}{' '}
                        {activePlaylistTracks.length === 1 ? 'item' : 'items'}
                      </p>
                      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                        {activePlaylist.name}
                      </h1>
                      {activePlaylist.description && (
                        <p className="max-w-2xl text-sm text-[#A1A9B8]">
                          {activePlaylist.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          disabled={activePlaylistTracks.length === 0}
                          onClick={() =>
                            void playItem(activePlaylistTracks[0], activePlaylistTracks)
                          }
                          className="inline-flex items-center gap-2 rounded-lg bg-[#22C5A6] px-5 py-2.5 text-sm font-semibold text-[#0B0C0E] hover:bg-[#2DD4B5] disabled:opacity-40 whitespace-nowrap"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlaylist(activePlaylist);
                            setCreatePlaylistOpen(true);
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/[0.06] whitespace-nowrap"
                        >
                          <Edit3 className="h-4 w-4" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePlaylist(activePlaylist.id)}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10 whitespace-nowrap"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <section className="border-t border-white/[0.08] pt-6">
                    {activePlaylistTracks.length === 0 ? (
                      <div className="rounded-xl border border-white/[0.08] bg-[#121418] px-6 py-12 text-center">
                        <p className="text-sm font-medium text-white">This playlist is empty</p>
                        <p className="mt-1 text-xs text-[#707988]">
                          Use the + button on any track, podcast episode, or audiobook to add it here.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate({ view: 'search' })}
                          className="mt-5 rounded-lg border border-white/14 px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.06]"
                        >
                          Search catalog
                        </button>
                      </div>
                    ) : (
                      <div>
                        <p className="mb-3 text-xs text-[#707988] tabular-nums">
                          Total duration:{' '}
                          {formatLongDuration(
                            activePlaylistTracks.reduce((acc, t) => acc + (t.durationSec || 0), 0)
                          )}
                        </p>
                        {activePlaylistTracks.map((track, idx) => (
                          <TrackRow
                            key={track.id}
                            index={idx}
                            item={track}
                            isActive={currentItem?.id === track.id}
                            isPlaying={isPlaying}
                            isLiked={likedIdSet.has(sanitizeFirestoreId(track.id))}
                            showType
                            onPlay={(it) => void playItem(it, activePlaylistTracks)}
                            onToggleLike={handleToggleLike}
                            onRemove={(it) => void handleRemoveTrackFromPlaylist(activePlaylist.id, it)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* PODCAST DETAIL */}
              {route.view === 'podcast' && (
                <PodcastDetailView
                  podcast={route.item}
                  isLiked={likedIdSet.has(sanitizeFirestoreId(route.item.id))}
                  currentItemId={currentItem?.id || null}
                  isPlaying={isPlaying}
                  onBack={goBack}
                  onToggleLike={handleToggleLike}
                  onPlayEpisode={(ep, all) => void playItem(ep, all)}
                  onAddToPlaylist={handleRequestAddToPlaylist}
                />
              )}

              {/* AUDIOBOOK DETAIL */}
              {route.view === 'audiobook' && (
                <AudiobookDetailView
                  book={route.item}
                  isLiked={likedIdSet.has(sanitizeFirestoreId(route.item.id))}
                  currentItemId={currentItem?.id || null}
                  isPlaying={isPlaying}
                  progressSec={getBookProgress(route.item.id)}
                  onBack={goBack}
                  onToggleLike={handleToggleLike}
                  onPlayChapter={(ch, all) => void playItem(ch, all)}
                  onAddToPlaylist={handleRequestAddToPlaylist}
                />
              )}

              {/* ALBUM DETAIL */}
              {route.view === 'album' && (
                <AlbumDetailView
                  album={route.album}
                  currentItemId={currentItem?.id || null}
                  isPlaying={isPlaying}
                  isLikedFn={(id) => likedIdSet.has(sanitizeFirestoreId(id))}
                  onBack={goBack}
                  onPlayTrack={(it, all) => void playItem(it, all)}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleRequestAddToPlaylist}
                />
              )}

              {/* FEATURED CHART DETAIL */}
              {route.view === 'chart' && (
                <ChartDetailView
                  chart={route.chart}
                  currentItemId={currentItem?.id || null}
                  isPlaying={isPlaying}
                  isLikedFn={(id) => likedIdSet.has(sanitizeFirestoreId(id))}
                  onBack={goBack}
                  onPlayTrack={(it, all) => void playItem(it, all)}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleRequestAddToPlaylist}
                />
              )}

              {/* ARABIC HUB */}
              {route.view === 'arabic' && (
                <ArabicHubView
                  language={language}
                  trendingSongs={arabicTrending}
                  allArabicSongs={allArabicSongs}
                  arabicAlbums={arabicAlbums}
                  featuredCharts={featuredCharts}
                  currentItemId={currentItem?.id || null}
                  isPlaying={isPlaying}
                  isLikedFn={(id) => likedIdSet.has(sanitizeFirestoreId(id))}
                  onPlayTrack={(it, all) => void playItem(it, all)}
                  onOpenAlbum={(album) => navigate({ view: 'album', album })}
                  onOpenChart={(chart) => navigate({ view: 'chart', chart })}
                  onToggleLike={handleToggleLike}
                  onAddToPlaylist={handleRequestAddToPlaylist}
                />
              )}

              {/* Company Footer */}
              <CompanyFooter language={language} />
            </div>
          </main>
        </div>

        {/* Right Up-Next Queue Drawer */}
        <QueueDrawer
          open={queueOpen}
          currentItem={currentItem}
          queue={queue}
          onClose={() => setQueueOpen(false)}
          onPlayIndex={(idx) => {
            const target = queue[idx];
            if (target) void playItem(target, queue);
          }}
          onRemoveIndex={(idx) => setQueue((prev) => prev.filter((_, i) => i !== idx))}
          onClearQueue={() => setQueue(currentItem ? [currentItem] : [])}
        />
      </div>

      {/* Persistent Bottom Player Bar (kept LTR so progress scrubbers run left-to-right) */}
      <div dir="ltr" className="shrink-0">
      <PlayerBar
        currentItem={currentItem}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        muted={muted}
        shuffle={shuffle}
        repeat={repeat}
        playbackRate={playbackRate}
        isLiked={currentItem ? likedIdSet.has(sanitizeFirestoreId(currentItem.id)) : false}
        queueOpen={queueOpen}
        queueCount={queue.length}
        playlists={playlists}
        sleepMinutesLeft={sleepMinutesLeft}
        onTogglePlay={() => void handleTogglePlay()}
        onPrev={playPrev}
        onNext={playNext}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onToggleShuffle={() => setShuffle((prev) => !prev)}
        onCycleRepeat={handleCycleRepeat}
        onCycleRate={handleCycleRate}
        onToggleLike={handleToggleLike}
        onAddToPlaylist={handleRequestAddToPlaylist}
        onQuickAddToPlaylist={(playlistId, item) => void handleAddTrackToPlaylist(playlistId, item)}
        onCreatePlaylist={handleRequestCreatePlaylist}
        onToggleQueue={() => setQueueOpen((prev) => !prev)}
        onSetSleepTimer={(mins) => {
          setSleepMinutesLeft(mins);
          showToast(mins === null ? 'Sleep timer turned off.' : `Sleep timer set for ${mins} minutes.`);
        }}
        onOpenCurrent={handleOpenCurrent}
      />
      </div>

      {/* Modals */}
      <CreatePlaylistModal
        open={createPlaylistOpen}
        editingPlaylist={editingPlaylist}
        onClose={() => {
          setCreatePlaylistOpen(false);
          setEditingPlaylist(null);
        }}
        onSubmit={handleSavePlaylist}
      />

      <AddToPlaylistModal
        item={addToPlaylistItem}
        playlists={playlists}
        onClose={() => setAddToPlaylistItem(null)}
        onSelectPlaylist={handleAddTrackToPlaylist}
        onCreateNew={handleRequestCreatePlaylist}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-white/12 bg-[#1A1E25] px-4 py-2 text-xs font-medium text-white shadow-2xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
