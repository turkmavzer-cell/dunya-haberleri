import AsyncStorage from '@react-native-async-storage/async-storage';
import { Article } from '../types/news';

const CACHE_STORAGE_KEY = '@dunya_tr_cache_v1';
const MAX_CACHE_ENTRIES = 600;

const memoryCache = new Map<string, string>();
let cacheLoaded = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

async function ensureCacheLoaded(): Promise<void> {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    const raw = await AsyncStorage.getItem(CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      for (const [k, v] of Object.entries(parsed)) {
        memoryCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage read errors in non-RN or fresh environments
  }
}

function scheduleCacheSave(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    try {
      const entries = Array.from(memoryCache.entries()).slice(-MAX_CACHE_ENTRIES);
      await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore storage write errors
    }
  }, 800);
}

async function translateViaGoogleGtx(text: string): Promise<string | null> {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const translated = data[0]
        .map((chunk: unknown) => (Array.isArray(chunk) && typeof chunk[0] === 'string' ? chunk[0] : ''))
        .join('')
        .trim();
      return translated || null;
    }
    return null;
  } catch {
    return null;
  }
}

async function translateViaMyMemory(text: string, sourceLang: string): Promise<string | null> {
  try {
    const langPair = `${sourceLang.split('-')[0] || 'en'}|tr`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=${encodeURIComponent(langPair)}`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    const translated = data?.responseData?.translatedText;
    if (typeof translated === 'string' && translated.trim()) {
      return translated.trim();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Translates text into Turkish when sourceLang is not 'tr'.
 * Uses in-memory + AsyncStorage cache, Google Translate gtx endpoint, and MyMemory fallback.
 */
export async function translateText(text: string, sourceLang: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || sourceLang === 'tr') {
    return trimmed;
  }

  await ensureCacheLoaded();
  const cacheKey = `${sourceLang}:${trimmed}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const googleResult = await translateViaGoogleGtx(trimmed);
  const translated = googleResult ?? (await translateViaMyMemory(trimmed, sourceLang));

  if (translated && translated.length > 0) {
    memoryCache.set(cacheKey, translated);
    scheduleCacheSave();
    return translated;
  }

  return trimmed;
}

/**
 * Translates an array of articles into Turkish with bounded concurrency.
 */
export async function translateArticlesBatch(
  articles: Article[],
  sourceLang: string,
  concurrency = 4
): Promise<Article[]> {
  if (sourceLang === 'tr' || articles.length === 0) {
    return articles;
  }

  const results = new Array<Article>(articles.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < articles.length) {
      const currentIndex = nextIndex++;
      const article = articles[currentIndex];

      const [titleTr, descriptionTr, sourceTr] = await Promise.all([
        translateText(article.originalTitle, sourceLang),
        article.originalDescription
          ? translateText(article.originalDescription, sourceLang)
          : Promise.resolve(''),
        article.source ? translateText(article.source, sourceLang) : Promise.resolve(''),
      ]);

      results[currentIndex] = {
        ...article,
        titleTr,
        descriptionTr: descriptionTr || titleTr,
        sourceTr: sourceTr || article.source,
        isTranslated: titleTr !== article.originalTitle || descriptionTr !== article.originalDescription,
      };
    }
  }

  const workerCount = Math.min(concurrency, articles.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}
