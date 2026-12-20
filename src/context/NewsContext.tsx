import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_COUNTRY,
  getCountryByCode,
  getOrderedStoryCountries,
} from '../data/countries';
import { detectUserCountryCode } from '../services/locationService';
import { fetchCountryNews } from '../services/newsService';
import {
  loadBookmarks,
  saveBookmarks,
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

  useEffect(() => {
    let active = true;
    (async () => {
      const [detectedCode, savedBookmarks] = await Promise.all([
        detectUserCountryCode(),
        loadBookmarks(),
      ]);
      if (!active) return;

      const initialCountry = detectedCode ? getCountryByCode(detectedCode) : DEFAULT_COUNTRY;
      setDetectedCountry(detectedCode ? initialCountry : null);
      setSelectedCountry(initialCountry);
      setBookmarks(savedBookmarks);
      setHydrated(true);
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
      setLoading(true);
      setTranslating(country.lang !== 'tr');
      setError(null);
      try {
        const items = await fetchCountryNews(country, category, forceRefresh);
        setArticles(items);
        if (items.length === 0) {
          setError(`${country.nameTr} için şu anda haber bulunamadı.`);
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Haberler yüklenirken bir sorun oluştu. İnternet bağlantınızı kontrol edin.';
        setError(message);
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
