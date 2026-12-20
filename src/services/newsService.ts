import { Platform } from 'react-native';
import { XMLParser } from 'fast-xml-parser';
import { CATEGORIES } from '../data/countries';
import { Article, Country, NewsCategory } from '../types/news';
import { translateArticlesBatch } from './translationService';

const CACHE_TTL_MS = 5 * 60 * 1000;
const feedCache = new Map<string, { timestamp: number; articles: Article[] }>();

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripHtml(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeImageUrl(rawUrl: unknown): string | undefined {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return undefined;
  let cleaned = decodeHtmlEntities(rawUrl.trim());
  if (cleaned.startsWith('http://www.bing.com/')) {
    cleaned = cleaned.replace('http://', 'https://');
  }
  return cleaned.startsWith('http') ? cleaned : undefined;
}

function pickMediaUrl(media: unknown): string | undefined {
  if (!media) return undefined;
  if (Array.isArray(media)) {
    for (const entry of media) {
      const found = pickMediaUrl(entry);
      if (found) return found;
    }
    return undefined;
  }
  if (typeof media === 'object') {
    const obj = media as Record<string, unknown>;
    return normalizeImageUrl(obj['@_url'] ?? obj.url ?? obj.link);
  }
  return undefined;
}

function extractImageUrl(item: Record<string, unknown>, rawDescription: string): string | undefined {
  const bingImg = normalizeImageUrl(item['News:Image']);
  if (bingImg) return bingImg;

  const mediaContent = pickMediaUrl(item['media:content']);
  if (mediaContent) return mediaContent;

  const mediaThumb = pickMediaUrl(item['media:thumbnail']);
  if (mediaThumb) return mediaThumb;

  const enclosure = pickMediaUrl(item.enclosure);
  if (enclosure) return enclosure;

  const encoded = typeof item['content:encoded'] === 'string' ? item['content:encoded'] : '';
  const imgMatch =
    rawDescription.match(/<img[^>]+src=["']([^"']+)["']/i) ||
    encoded.match(/<img[^>]+src=["']([^"']+)["']/i);

  if (imgMatch && imgMatch[1]) {
    return normalizeImageUrl(imgMatch[1]);
  }

  return undefined;
}

function unwrapArticleUrl(rawUrl: string): string {
  const decoded = decodeHtmlEntities(rawUrl.trim());
  if (decoded.includes('bing.com/news/apiclick')) {
    const match = decoded.match(/[?&]url=([^&]+)/i);
    if (match && match[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return decoded;
      }
    }
  }
  return decoded;
}

function extractSourceAndCleanTitle(
  rawTitle: string,
  rawSource: unknown,
  fallbackSource?: string
): { cleanTitle: string; sourceName: string } {
  let sourceName = '';
  if (typeof rawSource === 'string') {
    sourceName = rawSource.trim();
  } else if (rawSource && typeof rawSource === 'object') {
    const textVal = (rawSource as Record<string, unknown>)['#text'];
    if (typeof textVal === 'string') {
      sourceName = textVal.trim();
    }
  }

  const decodedTitle = decodeHtmlEntities(rawTitle).trim();
  const dashIdx = decodedTitle.lastIndexOf(' - ');
  if (dashIdx > 12) {
    const candidateSource = decodedTitle.slice(dashIdx + 3).trim();
    if (!sourceName) {
      sourceName = candidateSource;
    }
    return {
      cleanTitle: decodedTitle.slice(0, dashIdx).trim(),
      sourceName: sourceName || fallbackSource || 'Haber Kaynağı',
    };
  }

  return {
    cleanTitle: decodedTitle,
    sourceName: sourceName || fallbackSource || 'Haber Kaynağı',
  };
}

export function buildGoogleNewsRssUrl(country: Country, category: NewsCategory): string {
  const hl = country.ceid.split(':')[1] || country.lang;
  const catMeta = CATEGORIES.find((c) => c.id === category);

  if (catMeta?.googleTopic) {
    return `https://news.google.com/rss/headlines/section/topic/${catMeta.googleTopic}?hl=${hl}&gl=${country.code}&ceid=${country.ceid}`;
  }

  return `https://news.google.com/rss?hl=${hl}&gl=${country.code}&ceid=${country.ceid}`;
}

function buildBingNewsRssUrl(country: Country, category: NewsCategory): string {
  const mkt = country.bingMkt || `${country.lang}-${country.code}`;
  const baseQuery = country.bingQuery || country.nameTr;
  const catMeta = CATEGORIES.find((c) => c.id === category);
  const query = category === 'general' ? baseQuery : `${baseQuery} ${catMeta?.labelTr ?? ''}`;
  return `https://www.bing.com/news/search?q=${encodeURIComponent(query.trim())}&mkt=${encodeURIComponent(mkt)}&qft=sortbydate%3d%221%22&format=rss`;
}

function selectFeedUrls(country: Country, category: NewsCategory): string[] {
  const urls: string[] = [];
  if (category === 'general' && country.primaryRss) {
    urls.push(country.primaryRss);
  }
  urls.push(buildBingNewsRssUrl(country, category));
  urls.push(buildGoogleNewsRssUrl(country, category));
  return urls;
}

async function fetchRssXml(rssUrl: string): Promise<string> {
  const response = await fetch(rssUrl, {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml, */*',
    },
  });

  if (!response.ok) {
    throw new Error(`RSS isteği başarısız oldu (HTTP ${response.status})`);
  }

  return response.text();
}

async function fetchWebRssArticles(
  rssUrl: string,
  country: Country,
  category: NewsCategory
): Promise<Article[]> {
  const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
  const response = await fetch(apiUrl);
  if (!response.ok) {
    throw new Error(`Web RSS isteği başarısız oldu (HTTP ${response.status})`);
  }
  const data = await response.json();
  if (data?.status !== 'ok' || !Array.isArray(data.items) || data.items.length === 0) {
    throw new Error('Web RSS verisi okunamadı');
  }

  const fallbackSource = rssUrl === country.primaryRss ? country.primarySource : undefined;

  return data.items.slice(0, 25).map((item: Record<string, unknown>, index: number) => {
    const rawTitle = String(item.title ?? '');
    const rawDescription = String(item.description ?? item.content ?? '');
    const url = unwrapArticleUrl(String(item.link ?? ''));
    const pubDate = String(item.pubDate ?? new Date().toISOString());

    const { cleanTitle, sourceName } = extractSourceAndCleanTitle(
      rawTitle,
      item.author,
      fallbackSource
    );
    let cleanDescription = stripHtml(rawDescription);
    if (cleanDescription.startsWith(cleanTitle)) {
      cleanDescription = cleanDescription.slice(cleanTitle.length).trim();
    }
    if (!cleanDescription || cleanDescription.length < 15) {
      cleanDescription = `${sourceName} kaynaklı ${country.nameTr} haberi. Detayları okumak için habere dokunun.`;
    }

    const thumb = normalizeImageUrl(item.thumbnail);
    const enclosure = pickMediaUrl(item.enclosure);

    return {
      id: `${country.code}-${category}-${index}-${url.slice(-24)}`,
      countryCode: country.code,
      category,
      originalTitle: cleanTitle,
      titleTr: cleanTitle,
      originalDescription: cleanDescription,
      descriptionTr: cleanDescription,
      url,
      imageUrl: thumb || enclosure || extractImageUrl(item, rawDescription),
      source: sourceName,
      sourceTr: sourceName,
      publishedAt: pubDate,
      lang: country.lang,
      isTranslated: false,
    };
  });
}

export function parseRssArticles(
  xmlText: string,
  country: Country,
  category: NewsCategory,
  fallbackSource?: string
): Article[] {
  const parsed = xmlParser.parse(xmlText);
  const channel = parsed?.rss?.channel;
  if (!channel || !channel.item) {
    return [];
  }

  const rawItems: Record<string, unknown>[] = Array.isArray(channel.item)
    ? channel.item
    : [channel.item];

  return rawItems.slice(0, 25).map((item, index) => {
    const rawTitle = String(item.title ?? '');
    const rawDescription = String(item.description ?? '');
    const url = unwrapArticleUrl(String(item.link ?? ''));
    const pubDate = String(item.pubDate ?? new Date().toISOString());

    const rawSource = item.source ?? item['News:Source'];
    const { cleanTitle, sourceName } = extractSourceAndCleanTitle(
      rawTitle,
      rawSource,
      fallbackSource
    );
    let cleanDescription = stripHtml(rawDescription);

    if (cleanDescription.startsWith(cleanTitle)) {
      cleanDescription = cleanDescription.slice(cleanTitle.length).trim();
      if (cleanDescription.startsWith(sourceName)) {
        cleanDescription = cleanDescription.slice(sourceName.length).trim();
      }
    }

    if (!cleanDescription || cleanDescription.length < 15) {
      cleanDescription = `${sourceName} kaynaklı ${country.nameTr} haberi. Detayları okumak için habere dokunun.`;
    }

    const imageUrl = extractImageUrl(item, rawDescription);
    const id = `${country.code}-${category}-${index}-${url.slice(-24)}`;

    return {
      id,
      countryCode: country.code,
      category,
      originalTitle: cleanTitle,
      titleTr: cleanTitle,
      originalDescription: cleanDescription,
      descriptionTr: cleanDescription,
      url,
      imageUrl,
      source: sourceName,
      sourceTr: sourceName,
      publishedAt: pubDate,
      lang: country.lang,
      isTranslated: false,
    };
  });
}

/**
 * Fetches live news for the selected country & category with image-rich feeds first,
 * and automatically translates foreign-language articles into Turkish.
 */
export async function fetchCountryNews(
  country: Country,
  category: NewsCategory,
  forceRefresh = false
): Promise<Article[]> {
  const cacheKey = `${country.code}:${category}`;
  const cached = feedCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.articles;
  }

  const candidateUrls = selectFeedUrls(country, category);
  let parsedArticles: Article[] = [];
  let lastError: unknown = null;

  for (const rssUrl of candidateUrls) {
    try {
      const fallbackSource = rssUrl === country.primaryRss ? country.primarySource : undefined;
      parsedArticles =
        Platform.OS === 'web'
          ? await fetchWebRssArticles(rssUrl, country, category)
          : parseRssArticles(await fetchRssXml(rssUrl), country, category, fallbackSource);

      if (parsedArticles.length > 0) {
        break;
      }
    } catch (err) {
      lastError = err;
    }
  }

  if (parsedArticles.length === 0 && lastError) {
    throw lastError instanceof Error ? lastError : new Error('Haberler yüklenemedi');
  }

  // Sort newest-first and filter out stale (>14 days old) articles when fresh news exists
  const sortedArticles = [...parsedArticles].sort((a, b) => {
    const ta = Date.parse(a.publishedAt) || 0;
    const tb = Date.parse(b.publishedAt) || 0;
    return tb - ta;
  });
  const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const freshArticles = sortedArticles.filter((a) => {
    const ts = Date.parse(a.publishedAt);
    return Number.isNaN(ts) || ts >= fourteenDaysAgo;
  });
  const finalArticles = freshArticles.length >= 3 ? freshArticles : sortedArticles;

  const translatedArticles =
    country.lang === 'tr'
      ? finalArticles
      : await translateArticlesBatch(finalArticles, country.lang);

  feedCache.set(cacheKey, {
    timestamp: Date.now(),
    articles: translatedArticles,
  });

  return translatedArticles;
}
