import { Image, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Article } from '../types/news';
import { translateText } from './translationService';

export interface FullArticleContent {
  paragraphsTr: string[];
  paragraphsOriginal: string[];
  heroImage?: string;
  extraImages: string[];
  isFullLoaded: boolean;
}

const FULL_ARTICLES_CACHE_KEY = '@mechi_full_articles_v2';
const MAX_STORED_ARTICLES = 40;
const MAX_CONCURRENT_PREFETCH = 2;

const articleCache = new Map<string, FullArticleContent>();
const inFlightRequests = new Map<string, Promise<FullArticleContent>>();
const prefetchedImageUrls = new Set<string>();
const prefetchQueue: Article[] = [];
const queuedUrls = new Set<string>();

let activeWorkers = 0;
let cacheHydrated = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const IGNORED_IMAGE_PATTERN =
  /(logo|icon|avatar|favicon|sprite|pixel|1x1|badge|button|share|twitter|facebook|instagram|whatsapp|youtube|doubleclick|googlesyndication)/i;

const BOILERPLATE_LINE_PATTERN =
  /^(cookie|accept all|privacy|subscribe|sign in|log in|menu|search|advertisement|reklam|paylaş|share|read more|devamını oku|©|all rights reserved|tüm hakları saklıdır|son dakika|hava durumu|namaz vakitleri|canlı yayın|getty images)/i;

const NOISE_URL_PATTERN = /(sharer\.php|dialog\/send|#siteSearch|facebook\.com\/|twitter\.com\/|instagram\.com\/|tiktok\.com\/|youtube\.com\/channel)/i;

const RELATIVE_CARD_PREFIX_PATTERN =
  /^\d+\s+(?:saat|gün|dakika|dk|jam|hari|menit|hours?|days?|minutes?|mins?|stunden?|tage|heures?|jours?)\s+(?:önce|lalu|ago|vor|il y a)?/i;

function isValidPhotoUrl(url: string): boolean {
  if (!url.startsWith('http')) return false;
  if (IGNORED_IMAGE_PATTERN.test(url)) return false;
  return true;
}

export function prefetchImageSafely(url?: string): void {
  if (!url || !url.startsWith('http') || prefetchedImageUrls.has(url)) return;
  prefetchedImageUrls.add(url);
  try {
    Image.prefetch(url).catch(() => {});
  } catch {
    // Ignore Image.prefetch errors on unsupported platforms
  }
}

export async function hydrateFullArticleCache(): Promise<void> {
  if (cacheHydrated) return;
  cacheHydrated = true;
  try {
    const raw = await AsyncStorage.getItem(FULL_ARTICLES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, FullArticleContent>;
      for (const [url, content] of Object.entries(parsed)) {
        if (content && Array.isArray(content.paragraphsTr)) {
          articleCache.set(url, content);
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
}

function scheduleCachePersist(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    try {
      const entries = Array.from(articleCache.entries()).slice(-MAX_STORED_ARTICLES);
      await AsyncStorage.setItem(FULL_ARTICLES_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
    } catch {
      // Ignore storage write errors
    }
  }, 1000);
}

export function getCachedFullArticle(url: string): FullArticleContent | null {
  return articleCache.get(url) ?? null;
}

/**
 * Strips ![alt](url) and [text](url) even when url contains nested parentheses
 * such as Thumbor/KLY CDN filters (e.g. filters:quality(75):strip_icc():format(webp)/...).
 */
function stripBalancedMarkdown(input: string): string {
  let out = '';
  let i = 0;

  while (i < input.length) {
    const isImage = input[i] === '!' && input[i + 1] === '[';
    const isLink = input[i] === '[';

    if (isImage || isLink) {
      const bracketStart = isImage ? i + 1 : i;
      let depth = 1;
      let j = bracketStart + 1;
      while (j < input.length && depth > 0) {
        if (input[j] === '[') depth++;
        else if (input[j] === ']') depth--;
        j++;
      }

      if (depth === 0 && input[j] === '(') {
        let parenDepth = 1;
        let k = j + 1;
        while (k < input.length && parenDepth > 0) {
          if (input[k] === '(') parenDepth++;
          else if (input[k] === ')') parenDepth--;
          k++;
        }
        if (parenDepth === 0) {
          const innerText = input.slice(bracketStart + 1, j - 1);
          if (!isImage) {
            const cleanedInner = stripBalancedMarkdown(innerText).trim();
            if (cleanedInner) out += cleanedInner;
          }
          i = k;
          continue;
        }
      }
    }

    out += input[i];
    i++;
  }

  return out;
}

function sanitizeParagraph(text: string): string {
  const withoutMd = stripBalancedMarkdown(text);
  return withoutMd
    .replace(/\]\([^)]*\)/g, '') // broken ](url)
    .replace(/\(\s*https?:\/\/[^)]*\)/g, '') // (https://...)
    .replace(/https?:\/\/\S+/g, '') // bare http(s) URLs
    .replace(/www\.\S+/g, '') // bare www URLs
    .replace(/(?::[a-z_]+\([^)]*\))+/gi, '') // leftover CDN filters like :strip_icc():format(webp)
    .replace(/\/[a-z0-9_-]+\/medias\/\S+/gi, '') // leftover CDN media paths
    .replace(/\S+\.(?:jpg|jpeg|png|webp|gif)\b\)?/gi, '') // leftover image filenames
    .replace(/(?:%[0-9A-Fa-f]{2}){3,}\S*/g, '') // percent-encoded URL chunks
    .replace(/\[\s*\]/g, '') // leftover []
    .replace(/^#{1,6}\s+/, '')
    .replace(/[*_`>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseJinaMarkdown(markdown: string, articleTitle: string): {
  paragraphs: string[];
  images: string[];
} {
  const images: string[] = [];
  const seenImages = new Set<string>();
  const imgRegex = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g;
  let match: RegExpExecArray | null;
  while ((match = imgRegex.exec(markdown)) !== null) {
    const imgUrl = match[1];
    if (isValidPhotoUrl(imgUrl) && !seenImages.has(imgUrl)) {
      seenImages.add(imgUrl);
      images.push(imgUrl);
    }
  }

  const normalizedMarkdown = markdown
    .replace(/\[\s*\r?\n\s*\]\(/g, '[](')
    .replace(/\[\s*\]\(\s*https?:\/\/[\s\S]*?\)/g, '');

  const lines = normalizedMarkdown.split(/\r?\n/);
  const paragraphs: string[] = [];
  const seenPara = new Set<string>();

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (
      trimmed.startsWith('![') ||
      trimmed.startsWith('[![') ||
      trimmed.startsWith('* [') ||
      trimmed.startsWith('- [')
    ) {
      continue;
    }
    if (NOISE_URL_PATTERN.test(trimmed)) {
      continue;
    }

    const linkMatches = trimmed.match(/\[[^\]]*\]\([^)]*\)/g);
    if (linkMatches && linkMatches.length >= 3) {
      continue;
    }

    const cleaned = sanitizeParagraph(trimmed);
    if (cleaned.length < 55) continue;
    if (cleaned.split(/\s+/).length < 5) continue;
    if (BOILERPLATE_LINE_PATTERN.test(cleaned)) continue;
    if (RELATIVE_CARD_PREFIX_PATTERN.test(cleaned)) continue;
    if (cleaned === articleTitle) continue;
    if (seenPara.has(cleaned)) continue;

    seenPara.add(cleaned);
    paragraphs.push(cleaned);
    if (paragraphs.length >= 12) break;
  }

  return { paragraphs, images };
}

async function fetchViaJinaReader(
  url: string,
  articleTitle: string
): Promise<{ paragraphs: string[]; images: string[] } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { content?: string } };
    const content = json?.data?.content;
    if (typeof content !== 'string' || !content.trim()) return null;
    return parseJinaMarkdown(content, articleTitle);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchNativeHtmlFallback(url: string): Promise<{
  paragraphs: string[];
  images: string[];
} | null> {
  if (Platform.OS === 'web') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const html = await res.text();

    const images: string[] = [];
    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    if (ogMatch && ogMatch[1] && isValidPhotoUrl(ogMatch[1])) {
      images.push(ogMatch[1]);
    }

    const paragraphs: string[] = [];
    const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
    let pMatch: RegExpExecArray | null;
    while ((pMatch = pRegex.exec(html)) !== null) {
      const text = sanitizeParagraph(pMatch[1].replace(/<[^>]+>/g, ' '));
      if (text.length >= 55 && text.split(/\s+/).length >= 5 && !BOILERPLATE_LINE_PATTERN.test(text)) {
        paragraphs.push(text);
        if (paragraphs.length >= 10) break;
      }
    }

    return { paragraphs, images };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateParagraphs(
  paragraphs: string[],
  sourceLang: string
): Promise<string[]> {
  if (sourceLang === 'tr' || paragraphs.length === 0) {
    return paragraphs;
  }

  const translated: string[] = [];
  for (let i = 0; i < paragraphs.length; i += 3) {
    const slice = paragraphs.slice(i, i + 3);
    const results = await Promise.all(slice.map((p) => translateText(p, sourceLang)));
    for (const r of results) {
      const clean = sanitizeParagraph(r);
      if (clean.length > 0) {
        translated.push(clean);
      }
    }
  }
  return translated;
}

/**
 * Fetches full article paragraphs & photos in-app (deduplicated against in-flight prefetches)
 * and translates foreign articles to Turkish.
 */
export async function fetchFullArticle(article: Article): Promise<FullArticleContent> {
  const cached = articleCache.get(article.url);
  if (cached) return cached;

  const existingPromise = inFlightRequests.get(article.url);
  if (existingPromise) return existingPromise;

  const promise = (async (): Promise<FullArticleContent> => {
    const extracted =
      (await fetchViaJinaReader(article.url, article.originalTitle)) ??
      (await fetchNativeHtmlFallback(article.url));

    const originalParagraphs =
      extracted && extracted.paragraphs.length > 0
        ? extracted.paragraphs
        : [sanitizeParagraph(article.originalDescription) || article.originalDescription];

    const paragraphsTr =
      extracted && extracted.paragraphs.length > 0
        ? await translateParagraphs(originalParagraphs, article.lang)
        : [sanitizeParagraph(article.descriptionTr) || article.descriptionTr];

    const heroImage = article.imageUrl || extracted?.images[0];
    const extraImages = (extracted?.images ?? [])
      .filter((img) => img !== heroImage)
      .slice(0, 4);

    prefetchImageSafely(heroImage);
    extraImages.forEach((img) => prefetchImageSafely(img));

    const result: FullArticleContent = {
      paragraphsTr,
      paragraphsOriginal: originalParagraphs,
      heroImage,
      extraImages,
      isFullLoaded: Boolean(extracted && extracted.paragraphs.length > 0),
    };

    articleCache.set(article.url, result);
    scheduleCachePersist();
    return result;
  })().finally(() => {
    inFlightRequests.delete(article.url);
  });

  inFlightRequests.set(article.url, promise);
  return promise;
}

function drainPrefetchQueue(): void {
  while (activeWorkers < MAX_CONCURRENT_PREFETCH && prefetchQueue.length > 0) {
    const nextArticle = prefetchQueue.shift();
    if (!nextArticle) break;
    queuedUrls.delete(nextArticle.url);

    if (articleCache.has(nextArticle.url) || inFlightRequests.has(nextArticle.url)) {
      continue;
    }

    activeWorkers++;
    fetchFullArticle(nextArticle)
      .catch(() => {})
      .finally(() => {
        activeWorkers--;
        drainPrefetchQueue();
      });
  }
}

/**
 * Enqueues a single article for background full-text, translation, and image prefetching.
 * 'high' priority places the article at the front of the queue (used for Reels lookahead).
 */
export function prefetchArticle(
  article: Article,
  priority: 'high' | 'normal' = 'normal'
): void {
  if (!article.url) return;
  prefetchImageSafely(article.imageUrl);

  if (articleCache.has(article.url) || inFlightRequests.has(article.url)) {
    return;
  }

  if (queuedUrls.has(article.url)) {
    if (priority === 'high') {
      const idx = prefetchQueue.findIndex((a) => a.url === article.url);
      if (idx > 0) {
        const [item] = prefetchQueue.splice(idx, 1);
        prefetchQueue.unshift(item);
      }
    }
    return;
  }

  queuedUrls.add(article.url);
  if (priority === 'high') {
    prefetchQueue.unshift(article);
  } else {
    prefetchQueue.push(article);
  }
  drainPrefetchQueue();
}

/**
 * Enqueues an ordered list of articles (newest first) for background prefetching.
 */
export function prefetchArticlesNewestFirst(
  articles: Article[],
  priority: 'high' | 'normal' = 'normal'
): void {
  if (priority === 'high') {
    for (let i = articles.length - 1; i >= 0; i--) {
      prefetchArticle(articles[i], 'high');
    }
  } else {
    for (const article of articles) {
      prefetchArticle(article, 'normal');
    }
  }
}
