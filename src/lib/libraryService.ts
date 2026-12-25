import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { clampString, generatePlaylistId, sanitizeFirestoreId } from './format.ts';
import type {
  HistoryRecord,
  MediaItem,
  PlaylistRecord,
  PlaylistTrackRecord,
} from '../types.ts';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = clampString(user.displayName || 'Listener', 80);
    const photoUrl = clampString(user.photoURL || '', 500);

    if (!snap.exists()) {
      await setDoc(ref, {
        userId: user.uid,
        displayName,
        photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      if (existing.displayName !== displayName || existing.photoUrl !== photoUrl) {
        await updateDoc(ref, {
          displayName,
          photoUrl,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchLikedItems(uid: string): Promise<MediaItem[]> {
  const path = `users/${uid}/likedItems`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          createdAtMs: toMillis(data.createdAt),
          item: {
            id: String(data.itemId || d.id),
            mediaType:
              data.mediaType === 'podcast' || data.mediaType === 'audiobook'
                ? data.mediaType
                : 'music',
            title: String(data.title || 'Untitled'),
            creator: String(data.creator || 'Unknown'),
            collectionName: String(data.collectionName || ''),
            artworkUrl: String(data.artworkUrl || ''),
            previewUrl: String(data.previewUrl || ''),
            feedUrl: String(data.feedUrl || ''),
            genre: String(data.genre || ''),
            durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
            releaseYear: String(data.releaseYear || ''),
          } as MediaItem,
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((entry) => entry.item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLikedItem(uid: string, item: MediaItem): Promise<void> {
  const safeId = sanitizeFirestoreId(item.id);
  const path = `users/${uid}/likedItems/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'likedItems', safeId), {
      itemId: safeId,
      ownerId: uid,
      mediaType: item.mediaType,
      title: clampString(item.title, 160),
      creator: clampString(item.creator, 120),
      collectionName: clampString(item.collectionName, 160),
      artworkUrl: clampString(item.artworkUrl, 600),
      previewUrl: clampString(item.previewUrl, 800),
      feedUrl: clampString(item.feedUrl, 800),
      genre: clampString(item.genre, 60),
      durationSec: Math.max(0, Math.min(360000, Math.round(item.durationSec || 0))),
      releaseYear: clampString(item.releaseYear, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeLikedItem(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(itemId);
  const path = `users/${uid}/likedItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'likedItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlaylists(uid: string): Promise<PlaylistRecord[]> {
  const path = `users/${uid}/playlists`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || 'Untitled Playlist'),
          description: String(data.description || ''),
          accentTone: String(data.accentTone || '#22C5A6'),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPlaylist(
  uid: string,
  name: string,
  description: string,
  accentTone = '#22C5A6'
): Promise<PlaylistRecord> {
  const playlistId = generatePlaylistId();
  const path = `users/${uid}/playlists/${playlistId}`;
  const cleanName = clampString(name, 80) || 'New Playlist';
  const cleanDesc = clampString(description, 240);
  const cleanTone = /^#[0-9a-fA-F]{6}$/.test(accentTone) ? accentTone : '#22C5A6';

  try {
    await setDoc(doc(db, 'users', uid, 'playlists', playlistId), {
      playlistId,
      ownerId: uid,
      name: cleanName,
      description: cleanDesc,
      accentTone: cleanTone,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: playlistId,
      ownerId: uid,
      name: cleanName,
      description: cleanDesc,
      accentTone: cleanTone,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlaylistDetails(
  uid: string,
  playlistId: string,
  name: string,
  description: string,
  accentTone: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(playlistId);
  const path = `users/${uid}/playlists/${safeId}`;
  const cleanTone = /^#[0-9a-fA-F]{6}$/.test(accentTone) ? accentTone : '#22C5A6';
  try {
    await updateDoc(doc(db, 'users', uid, 'playlists', safeId), {
      name: clampString(name, 80) || 'Playlist',
      description: clampString(description, 240),
      accentTone: cleanTone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlaylist(uid: string, playlistId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(playlistId);
  const path = `users/${uid}/playlists/${safeId}`;
  try {
    const tracksSnap = await getDocs(
      query(
        collection(db, `users/${uid}/playlists/${safeId}/tracks`),
        where('ownerId', '==', uid),
        where('playlistId', '==', safeId),
        limit(100)
      )
    );
    await Promise.all(tracksSnap.docs.map((t) => deleteDoc(t.ref)));
    await deleteDoc(doc(db, 'users', uid, 'playlists', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlaylistTracks(
  uid: string,
  playlistId: string
): Promise<PlaylistTrackRecord[]> {
  const safeId = sanitizeFirestoreId(playlistId);
  const path = `users/${uid}/playlists/${safeId}/tracks`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      where('playlistId', '==', safeId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.itemId || d.id),
          ownerId: String(data.ownerId || uid),
          playlistId: safeId,
          mediaType:
            data.mediaType === 'podcast' || data.mediaType === 'audiobook'
              ? data.mediaType
              : 'music',
          title: String(data.title || 'Untitled'),
          creator: String(data.creator || 'Unknown'),
          collectionName: String(data.collectionName || ''),
          artworkUrl: String(data.artworkUrl || ''),
          previewUrl: String(data.previewUrl || ''),
          feedUrl: String(data.feedUrl || ''),
          genre: String(data.genre || ''),
          durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
          releaseYear: String(data.releaseYear || ''),
          addedAtMs: toMillis(data.addedAt),
        } as PlaylistTrackRecord;
      })
      .sort((a, b) => a.addedAtMs - b.addedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addTrackToPlaylist(
  uid: string,
  playlistId: string,
  item: MediaItem
): Promise<PlaylistTrackRecord> {
  const safePlId = sanitizeFirestoreId(playlistId);
  const safeTrackId = sanitizeFirestoreId(item.id);
  const path = `users/${uid}/playlists/${safePlId}/tracks/${safeTrackId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'playlists', safePlId, 'tracks', safeTrackId), {
      trackId: safeTrackId,
      ownerId: uid,
      playlistId: safePlId,
      itemId: safeTrackId,
      mediaType: item.mediaType,
      title: clampString(item.title, 160),
      creator: clampString(item.creator, 120),
      collectionName: clampString(item.collectionName, 160),
      artworkUrl: clampString(item.artworkUrl, 600),
      previewUrl: clampString(item.previewUrl, 800),
      feedUrl: clampString(item.feedUrl, 800),
      genre: clampString(item.genre, 60),
      durationSec: Math.max(0, Math.min(360000, Math.round(item.durationSec || 0))),
      releaseYear: clampString(item.releaseYear, 10),
      addedAt: serverTimestamp(),
    });
    return {
      ...item,
      id: safeTrackId,
      ownerId: uid,
      playlistId: safePlId,
      addedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeTrackFromPlaylist(
  uid: string,
  playlistId: string,
  trackId: string
): Promise<void> {
  const safePlId = sanitizeFirestoreId(playlistId);
  const safeTrackId = sanitizeFirestoreId(trackId);
  const path = `users/${uid}/playlists/${safePlId}/tracks/${safeTrackId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playlists', safePlId, 'tracks', safeTrackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchListeningHistory(uid: string): Promise<HistoryRecord[]> {
  const path = `users/${uid}/history`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.itemId || d.id),
          ownerId: String(data.ownerId || uid),
          mediaType:
            data.mediaType === 'podcast' || data.mediaType === 'audiobook'
              ? data.mediaType
              : 'music',
          title: String(data.title || 'Untitled'),
          creator: String(data.creator || 'Unknown'),
          collectionName: String(data.collectionName || ''),
          artworkUrl: String(data.artworkUrl || ''),
          previewUrl: String(data.previewUrl || ''),
          feedUrl: String(data.feedUrl || ''),
          genre: String(data.genre || ''),
          durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
          progressSec: typeof data.progressSec === 'number' ? data.progressSec : 0,
          releaseYear: String(data.releaseYear || ''),
          playedAtMs: toMillis(data.playedAt),
        } as HistoryRecord;
      })
      .sort((a, b) => b.playedAtMs - a.playedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordListeningHistory(
  uid: string,
  item: MediaItem,
  progressSec = 0
): Promise<void> {
  const safeId = sanitizeFirestoreId(item.id);
  const path = `users/${uid}/history/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', safeId), {
      itemId: safeId,
      ownerId: uid,
      mediaType: item.mediaType,
      title: clampString(item.title, 160),
      creator: clampString(item.creator, 120),
      collectionName: clampString(item.collectionName, 160),
      artworkUrl: clampString(item.artworkUrl, 600),
      previewUrl: clampString(item.previewUrl, 800),
      feedUrl: clampString(item.feedUrl, 800),
      genre: clampString(item.genre, 60),
      durationSec: Math.max(0, Math.min(360000, Math.round(item.durationSec || 0))),
      progressSec: Math.max(0, Math.min(360000, Math.round(progressSec || 0))),
      releaseYear: clampString(item.releaseYear, 10),
      playedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
