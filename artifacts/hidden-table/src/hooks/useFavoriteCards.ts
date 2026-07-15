import { useState, useEffect, useCallback } from 'react';
import type { FavoriteCard } from '../types';
import { getSessionToken } from '../services/session';
import { getFavoriteCards, saveFavoriteCard, removeFavoriteCard } from '../services/userDataApi';

const STORAGE_KEY = 'the-hidden-table:favorite-cards';
let serverFavoritesFetched = false;

export function clearServerFavoriteCardsCache(): void {
  serverFavoritesFetched = false;
}

function readFavorites(): FavoriteCard[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    const parsed = JSON.parse(stored) as unknown;
    return Array.isArray(parsed) ? (parsed as FavoriteCard[]) : [];
  } catch {
    return [];
  }
}

function persist(favorites: FavoriteCard[]): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites)); } catch { /* ignore */ }
}

export function useFavoriteCards() {
  const [favorites, setFavorites] = useState<FavoriteCard[]>([]);

  useEffect(() => {
    const loaded = readFavorites();
    setFavorites(loaded);

    if (getSessionToken() && !serverFavoritesFetched) {
      serverFavoritesFetched = true;
      getFavoriteCards()
        .then((serverFavorites) => {
          const byId = new Map<number, FavoriteCard>();
          for (const f of loaded) byId.set(f.cardId, f);
          for (const f of serverFavorites) byId.set(f.cardId, f);
          const merged = Array.from(byId.values());
          persist(merged);
          setFavorites(merged);
        })
        .catch(() => { serverFavoritesFetched = false; });
    }
  }, []);

  const isFavorite = useCallback((cardId: number) => favorites.some((f) => f.cardId === cardId), [favorites]);

  const toggleFavorite = useCallback((cardId: number) => {
    setFavorites((previous) => {
      const already = previous.some((f) => f.cardId === cardId);
      const next = already
        ? previous.filter((f) => f.cardId !== cardId)
        : [...previous, { cardId, createdAt: new Date().toISOString() }];
      persist(next);

      if (getSessionToken()) {
        const request = already ? removeFavoriteCard(cardId) : saveFavoriteCard(cardId);
        request.catch((error) => {
          console.warn('[HiddenTable] Gagal sinkronisasi kartu favorit:', error instanceof Error ? error.message : error);
        });
      }
      return next;
    });
  }, []);

  return { favorites, isFavorite, toggleFavorite };
}
