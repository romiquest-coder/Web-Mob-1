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
  prefetchForLocation: (city: string) => void;
  invalidate: (key: string) => void;
};

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const PrefetchContext = createContext<PrefetchContextType>({
  getCached: () => null,
  setCached: () => {},
  prefetchAll: () => {},
  prefetchForLocation: () => {},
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

  const prefetchForLocation = useCallback((city: string) => {
    const encoded = encodeURIComponent(city);

    // Map frontend modes to backend comfort values
    const modeToComfort: Record<string, string> = {
      'dine-out': 'dine-out',
      'order-in': 'dine-in',
      'prepare-it': 'cook-at-home',
    };

    const tasks = [
      // Recommendations — all 3 modes with correct comfort values
      fetchAndCache(`recommendations:dine-out`, '/api/recommendations', {
        method: 'POST',
        body: JSON.stringify({ location: city, comfort: 'dine-out' }),
      }),
      fetchAndCache(`recommendations:order-in`, '/api/recommendations', {
        method: 'POST',
        body: JSON.stringify({ location: city, comfort: 'dine-in' }),
      }),
      fetchAndCache(`recommendations:prepare-it`, '/api/recommendations', {
        method: 'POST',
        body: JSON.stringify({ location: city, comfort: 'cook-at-home' }),
      }),
      // Home feed
      fetchAndCache(`home-feed:${city}`, '/api/home/foodie-feed', {
        method: 'POST',
        body: JSON.stringify({ location: city }),
      }),
      // Quests
      fetchAndCache(`quests:${city}`, `/api/quests/daily?city=${encoded}`),
      // Events (uses home feed endpoint)
      fetchAndCache(`events:${city}`, '/api/home/feed', {
        method: 'POST',
        body: JSON.stringify({ location: city, user_preferences: {} }),
      }),
      // Communities
      fetchAndCache('communities', '/api/communities'),
      // Foodie posts feed
      fetchAndCache('posts-feed', '/api/posts/feed?tab=feed&limit=20&offset=0'),
    ];

    Promise.allSettled(tasks).then(() => {
      console.log(`[Prefetch] All pages prefetched for ${city}`);
    });
  }, [fetchAndCache]);

  const prefetchAll = useCallback(() => {
    if (prefetched.current) return;
    prefetched.current = true;

    InteractionManager.runAfterInteractions(() => {
      // Default location — will be re-prefetched if user changes city
      prefetchForLocation('Sydney, Australia');
    });
  }, [prefetchForLocation]);

  // Prefetch everything on app startup
  useEffect(() => {
    prefetchAll();
  }, [prefetchAll]);

  return (
    <PrefetchContext.Provider value={{ getCached, setCached, prefetchAll, prefetchForLocation, invalidate }}>
      {children}
    </PrefetchContext.Provider>
  );
}

export function usePrefetch() {
  return useContext(PrefetchContext);
}
