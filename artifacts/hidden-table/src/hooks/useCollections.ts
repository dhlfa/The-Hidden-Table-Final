import { useState, useEffect, useCallback } from 'react';
import type { Collection } from '../types';
import { getSessionToken } from '../services/session';
import * as userDataApi from '../services/userDataApi';
import { generateId } from '../utils/id';

const STORAGE_KEY = 'the-hidden-table:collections';

function readCollections(): Collection[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? (parsed as Collection[]) : [];
  } catch {
    return [];
  }
}

function persist(collections: Collection[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(collections)); } catch { /* ignore */ }
}

export function useCollections() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    const loaded = readCollections();
    setCollections(loaded);
    if (!getSessionToken()) return;
    setLoading(true);
    userDataApi.getCollections()
      .then((server) => {
        persist(server);
        setCollections(server);
      })
      .catch(() => { /* keep local cache on failure */ })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const create = useCallback((name: string, description?: string) => {
    const local: Collection = { id: generateId(), name, description, createdAt: new Date().toISOString(), readingIds: [] };
    setCollections((prev) => {
      const next = [local, ...prev];
      persist(next);
      return next;
    });
    if (getSessionToken()) {
      userDataApi.createCollection(name, description)
        .then((serverCollection) => {
          setCollections((prev) => {
            const next = prev.map((c) => (c.id === local.id ? serverCollection : c));
            persist(next);
            return next;
          });
        })
        .catch((error) => console.warn('[HiddenTable] Gagal membuat koleksi di server:', error instanceof Error ? error.message : error));
    }
    return local;
  }, []);

  const rename = useCallback((id: string, name: string, description?: string) => {
    setCollections((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, name, description } : c));
      persist(next);
      return next;
    });
    if (getSessionToken()) {
      userDataApi.updateCollection(id, { name, description }).catch(() => undefined);
    }
  }, []);

  const remove = useCallback((id: string) => {
    setCollections((prev) => {
      const next = prev.filter((c) => c.id !== id);
      persist(next);
      return next;
    });
    if (getSessionToken()) {
      userDataApi.deleteCollection(id).catch(() => undefined);
    }
  }, []);

  const addReading = useCallback((collectionId: string, readingId: string) => {
    setCollections((prev) => {
      const next = prev.map((c) => (c.id === collectionId && !c.readingIds.includes(readingId)
        ? { ...c, readingIds: [...c.readingIds, readingId] }
        : c));
      persist(next);
      return next;
    });
    if (getSessionToken()) {
      userDataApi.addReadingToCollection(collectionId, readingId).catch(() => undefined);
    }
  }, []);

  const removeReading = useCallback((collectionId: string, readingId: string) => {
    setCollections((prev) => {
      const next = prev.map((c) => (c.id === collectionId
        ? { ...c, readingIds: c.readingIds.filter((r) => r !== readingId) }
        : c));
      persist(next);
      return next;
    });
    if (getSessionToken()) {
      userDataApi.removeReadingFromCollection(collectionId, readingId).catch(() => undefined);
    }
  }, []);

  return { collections, loading, refresh, create, rename, remove, addReading, removeReading };
}
