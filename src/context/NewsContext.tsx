import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_COUNTRY,
  getCountryByCode,
  getOrderedStoryCountries,
} from '../data/countries';
import {
  hydrateFullArticleCache,
  prefetchArticlesNewestFirst,
} from '../services/articleReaderService';
import { detectUserCountryCode, getCachedDetectedCountryCode } from '../services/locationService';
import { fetchCountryNews } from '../services/newsService';
import {
  loadBookmarks,
  loadCachedFeed,
  saveBookmarks,
  saveCachedFeed,
  saveSelectedCountry,
} from '../services/storageService';
import { Article, Country, NewsCategory } from '../types/news';

interface NewsContextValue {
  selectedCountry: Country;
  detectedCountry: Country | null;
  storyCountries: Country[];
  selectedCategory: NewsCategory;
  articles: Article[];
  loading: boolean;
  translating: boolean;
  error: string | null;
  bookmarks: Article[];
  selectCountry: (country: Country) => void;
  selectCategory: (category: NewsCategory) => void;
  refreshNews: () => Promise<void>;
  toggleBookmark: (article: Article) => void;
  isBookmarked: (url: string) => boolean;
}

const NewsContext = createContext<NewsContextValue | undefined>(undefined);

export const NewsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedCountry, setSelectedCountry] = useState<Country>(DEFAULT_COUNTRY);
  const [detectedCountry, setDetectedCountry] = useState<Country | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory>('general');
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [translating, setTranslating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<Article[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const selectedRef = useRef<{ code: string; category: NewsCategory }>({
    code: DEFAULT_COUNTRY.code,
    category: 'general',
  });
  selectedRef.current = { code: selectedCountry.code, category: selectedCategory };

  useEffect(() => {
    let active = true;
    (async () => {
      const [, cachedCode, savedBookmarks] = await Promise.all([
        hydrateFullArticleCache(),
        getCachedDetectedCountryCode(),
        loadBookmarks(),
      ]);
      if (!active) return;

      const initialCountry = cachedCode ? getCountryByCode(cachedCode) : DEFAULT_COUNTRY;
      setDetectedCountry(cachedCode ? initialCountry : null);
      setSelectedCountry(initialCountry);
      setBookmarks(savedBookmarks);

      // Show cached feed immediately on startup (<5ms) so there is zero blank waiting
      const cached = await loadCachedFeed(initialCountry.code);
      if (!active) return;
      if (cached.length > 0) {
        setArticles(cached);
        setLoading(false);
        prefetchArticlesNewestFirst(cached, 'normal');
      }

      setHydrated(true);

      // Refresh geolocation in background without blocking initial render
      detectUserCountryCode()
        .then((liveCode) => {
          if (!active || !liveCode) return;
          const liveCountry = getCountryByCode(liveCode);
          setDetectedCountry(liveCountry);
          if (liveCountry.code !== initialCountry.code) {
            setSelectedCountry(liveCountry);
          }
        })
        .catch(() => {});

      // Background-fetch Türkiye news as well if user is outside Türkiye
      if (initialCountry.code !== 'TR') {
        fetchCountryNews(DEFAULT_COUNTRY, 'general', false)
          .then((trArticles) => {
            if (trArticles.length > 0) {
              saveCachedFeed('TR', trArticles);
              prefetchArticlesNewestFirst(trArticles, 'normal');
            }
          })
          .catch(() => {});
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const storyCountries = useMemo(
    () => getOrderedStoryCountries(detectedCountry?.code ?? null),
    [detectedCountry]
  );

  const loadFeed = useCallback(
    async (country: Country, category: NewsCategory, forceRefresh = false) => {
      let hasCached = false;
      if (!forceRefresh && category === 'general') {
        const cached = await loadCachedFeed(country.code);
        if (
          cached.length > 0 &&
          selectedRef.current.code === country.code &&
          selectedRef.current.category === category
        ) {
          setArticles(cached);
          setLoading(false);
          hasCached = true;
          prefetchArticlesNewestFirst(cached, 'normal');
        }
      }

      if (!hasCached) {
        setLoading(true);
      }
      setTranslating(country.lang !== 'tr');
      setError(null);

      try {
        const items = await fetchCountryNews(country, category, forceRefresh);
        if (
          selectedRef.current.code === country.code &&
          selectedRef.current.category === category
        ) {
          setArticles(items);
          if (items.length === 0) {
            setError(`${country.nameTr} için şu anda haber bulunamadı.`);
          }
        }
        if (items.length > 0) {
          if (category === 'general') {
            saveCachedFeed(country.code, items);
          }
          // Preload full articles & images newest-first in background
          prefetchArticlesNewestFirst(items, 'normal');
        }
      } catch (err) {
        if (!hasCached) {
          const message =
            err instanceof Error
              ? err.message
              : 'Haberler yüklenirken bir sorun oluştu. İnternet bağlantınızı kontrol edin.';
          setError(message);
        }
      } finally {
        setLoading(false);
        setTranslating(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!hydrated) return;
    loadFeed(selectedCountry, selectedCategory, false);
  }, [hydrated, selectedCountry, selectedCategory, loadFeed]);

  const selectCountry = useCallback((country: Country) => {
    setSelectedCountry(country);
    saveSelectedCountry(country.code);
  }, []);

  const selectCategory = useCallback((category: NewsCategory) => {
    setSelectedCategory(category);
  }, []);

  const refreshNews = useCallback(async () => {
    await loadFeed(selectedCountry, selectedCategory, true);
  }, [selectedCountry, selectedCategory, loadFeed]);

  const toggleBookmark = useCallback((article: Article) => {
    setBookmarks((prev) => {
      const exists = prev.some((item) => item.url === article.url);
      const next = exists
        ? prev.filter((item) => item.url !== article.url)
        : [article, ...prev];
      saveBookmarks(next);
      return next;
    });
  }, []);

  const isBookmarked = useCallback(
    (url: string) => bookmarks.some((item) => item.url === url),
    [bookmarks]
  );

  return (
    <NewsContext.Provider
      value={{
        selectedCountry,
        detectedCountry,
        storyCountries,
        selectedCategory,
        articles,
        loading,
        translating,
        error,
        bookmarks,
        selectCountry,
        selectCategory,
        refreshNews,
        toggleBookmark,
        isBookmarked,
      }}
    >
      {children}
    </NewsContext.Provider>
  );
};

export function useNews(): NewsContextValue {
  const ctx = useContext(NewsContext);
  if (!ctx) {
    throw new Error('useNews must be used within a NewsProvider');
  }
  return ctx;
}
