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

function extractImageUrl(item: Record<string, unknown>, rawDescription: string): string | undefined {
  const mediaContent = item['media:content'] as Record<string, unknown> | undefined;
  if (mediaContent && typeof mediaContent['@_url'] === 'string') {
    return mediaContent['@_url'];
  }

  const mediaThumb = item['media:thumbnail'] as Record<string, unknown> | undefined;
  if (mediaThumb && typeof mediaThumb['@_url'] === 'string') {
    return mediaThumb['@_url'];
  }

  const enclosure = item.enclosure as Record<string, unknown> | undefined;
  if (enclosure && typeof enclosure['@_url'] === 'string') {
    return enclosure['@_url'];
  }

  const imgMatch = rawDescription.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }

  return undefined;
}

function extractSourceAndCleanTitle(
  rawTitle: string,
  rawSource: unknown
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
      sourceName: sourceName || 'Haber Kaynağı',
    };
  }

  return {
    cleanTitle: decodedTitle,
    sourceName: sourceName || 'Haber Kaynağı',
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
  if (data?.status !== 'ok' || !Array.isArray(data.items)) {
    throw new Error('Web RSS verisi okunamadı');
  }

  return data.items.slice(0, 25).map((item: Record<string, unknown>, index: number) => {
    const rawTitle = String(item.title ?? '');
    const rawDescription = String(item.description ?? item.content ?? '');
    const url = String(item.link ?? '');
    const pubDate = String(item.pubDate ?? new Date().toISOString());

    const { cleanTitle, sourceName } = extractSourceAndCleanTitle(rawTitle, item.author);
    let cleanDescription = stripHtml(rawDescription);
    if (cleanDescription.startsWith(cleanTitle)) {
      cleanDescription = cleanDescription.slice(cleanTitle.length).trim();
    }
    if (!cleanDescription || cleanDescription.length < 15) {
      cleanDescription = `${sourceName} kaynaklı ${country.nameTr} haberi. Detayları okumak için habere dokunun.`;
    }

    const thumb = typeof item.thumbnail === 'string' && item.thumbnail ? item.thumbnail : undefined;
    const enclosure = item.enclosure as Record<string, unknown> | undefined;
    const encLink = typeof enclosure?.link === 'string' && enclosure.link ? enclosure.link : undefined;

    return {
      id: `${country.code}-${category}-${index}-${url.slice(-24)}`,
      countryCode: country.code,
      category,
      originalTitle: cleanTitle,
      titleTr: cleanTitle,
      originalDescription: cleanDescription,
      descriptionTr: cleanDescription,
      url,
      imageUrl: thumb || encLink || extractImageUrl(item, rawDescription),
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
  category: NewsCategory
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
    const url = String(item.link ?? '');
    const pubDate = String(item.pubDate ?? new Date().toISOString());

    const { cleanTitle, sourceName } = extractSourceAndCleanTitle(rawTitle, item.source);
    let cleanDescription = stripHtml(rawDescription);

    // Google News RSS descriptions often repeat the title + source; clean it up for readability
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
 * Fetches live news for the selected country & category and automatically translates
 * foreign-language headlines and descriptions to Turkish.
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

  const rssUrl = buildGoogleNewsRssUrl(country, category);
  const parsedArticles =
    Platform.OS === 'web'
      ? await fetchWebRssArticles(rssUrl, country, category)
      : parseRssArticles(await fetchRssXml(rssUrl), country, category);

  const translatedArticles =
    country.lang === 'tr'
      ? parsedArticles
      : await translateArticlesBatch(parsedArticles, country.lang);

  feedCache.set(cacheKey, {
    timestamp: Date.now(),
    articles: translatedArticles,
  });

  return translatedArticles;
}
