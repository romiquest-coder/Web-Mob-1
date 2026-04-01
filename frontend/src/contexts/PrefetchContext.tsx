import React, { createContext, useContext, useRef, useCallback, useEffect } from 'react';
import { InteractionManager } from 'react-native';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

type CacheEntry = {
  data: any;
  timestamp: number;
};

type PrefetchContextType = {
  getCached: (key: string) => any | null;
  setCached: (key: string, data: any) => void;
  prefetchAll: () => void;
  invalidate: (key: string) => void;
};

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const PrefetchContext = createContext<PrefetchContextType>({
  getCached: () => null,
  setCached: () => {},
  prefetchAll: () => {},
  invalidate: () => {},
});

export function PrefetchProvider({ children }: { children: React.ReactNode }) {
  const cache = useRef<Record<string, CacheEntry>>({});
  const prefetched = useRef(false);

  const getCached = useCallback((key: string) => {
    const entry = cache.current[key];
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      delete cache.current[key];
      return null;
    }
    return entry.data;
  }, []);

  const setCached = useCallback((key: string, data: any) => {
    cache.current[key] = { data, timestamp: Date.now() };
  }, []);

  const invalidate = useCallback((key: string) => {
    delete cache.current[key];
  }, []);

  const fetchAndCache = useCallback(async (key: string, url: string, options?: RequestInit) => {
    try {
      const existing = cache.current[key];
      if (existing && Date.now() - existing.timestamp < CACHE_TTL) return;

      const res = await fetch(`${API_URL}${url}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options?.headers },
      });
      if (res.ok) {
        const data = await res.json();
        cache.current[key] = { data, timestamp: Date.now() };
      }
    } catch {
      // Silent fail for prefetch
    }
  }, []);

  const prefetchAll = useCallback(() => {
    if (prefetched.current) return;
    prefetched.current = true;

    // Wait for app to be interactive first
    InteractionManager.runAfterInteractions(() => {
      // Prefetch all major pages in parallel
      const tasks = [
        // Home feed
        fetchAndCache('home-feed', '/api/home/foodie-feed', {
          method: 'POST',
          body: JSON.stringify({ location: 'Sydney, Australia' }),
        }),
        // Recommendations - all 3 modes
        fetchAndCache('recommendations:dine-out', '/api/recommendations', {
          method: 'POST',
          body: JSON.stringify({ location: 'New York', comfort: 'any', mode: 'dine-out' }),
        }),
        fetchAndCache('recommendations:order-in', '/api/recommendations', {
          method: 'POST',
          body: JSON.stringify({ location: 'New York', comfort: 'any', mode: 'order-in' }),
        }),
        fetchAndCache('recommendations:prepare-it', '/api/recommendations', {
          method: 'POST',
          body: JSON.stringify({ location: 'New York', comfort: 'any', mode: 'prepare-it' }),
        }),
        // Quests
        fetchAndCache('quests', '/api/quests/daily?city=Sydney%2C%20Australia'),
        // Foodie feed
        fetchAndCache('foodie-feed', '/api/home/foodie-feed', {
          method: 'POST',
          body: JSON.stringify({ location: 'New York' }),
        }),
      ];

      Promise.allSettled(tasks).then(() => {
        console.log('[Prefetch] All pages prefetched');
      });
    });
  }, [fetchAndCache]);

  // Prefetch everything on app startup
  useEffect(() => {
    prefetchAll();
  }, [prefetchAll]);

  return (
    <PrefetchContext.Provider value={{ getCached, setCached, prefetchAll, invalidate }}>
      {children}
    </PrefetchContext.Provider>
  );
}

export function usePrefetch() {
  return useContext(PrefetchContext);
}
