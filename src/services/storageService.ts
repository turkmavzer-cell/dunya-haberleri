import AsyncStorage from '@react-native-async-storage/async-storage';
import { COUNTRIES, DEFAULT_COUNTRY } from '../data/countries';
import { Article, Country } from '../types/news';

const SELECTED_COUNTRY_KEY = '@dunya_selected_country';
const BOOKMARKS_KEY = '@dunya_bookmarks';
const FEED_CACHE_PREFIX = '@mechi_feed_v1_';

export async function loadSelectedCountry(): Promise<Country> {
  try {
    const code = await AsyncStorage.getItem(SELECTED_COUNTRY_KEY);
    if (code) {
      const found = COUNTRIES.find((c) => c.code === code);
      if (found) return found;
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_COUNTRY;
}

export async function saveSelectedCountry(countryCode: string): Promise<void> {
  try {
    await AsyncStorage.setItem(SELECTED_COUNTRY_KEY, countryCode);
  } catch {
    // Ignore storage errors
  }
}

export async function loadBookmarks(): Promise<Article[]> {
  try {
    const raw = await AsyncStorage.getItem(BOOKMARKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export async function saveBookmarks(bookmarks: Article[]): Promise<void> {
  try {
    await AsyncStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  } catch {
    // Ignore storage errors
  }
}

export async function loadCachedFeed(countryCode: string): Promise<Article[]> {
  try {
    const raw = await AsyncStorage.getItem(`${FEED_CACHE_PREFIX}${countryCode.toUpperCase()}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

export async function saveCachedFeed(countryCode: string, articles: Article[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `${FEED_CACHE_PREFIX}${countryCode.toUpperCase()}`,
      JSON.stringify(articles.slice(0, 25))
    );
  } catch {
    // Ignore storage errors
  }
}
