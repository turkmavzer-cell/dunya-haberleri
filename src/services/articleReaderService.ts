import { Platform } from 'react-native';
import { Article } from '../types/news';
import { translateText } from './translationService';

export interface FullArticleContent {
  paragraphsTr: string[];
  paragraphsOriginal: string[];
  heroImage?: string;
  extraImages: string[];
  isFullLoaded: boolean;
}

const articleCache = new Map<string, FullArticleContent>();

const IGNORED_IMAGE_PATTERN =
  /(logo|icon|avatar|favicon|sprite|pixel|1x1|badge|button|share|twitter|facebook|instagram|whatsapp|youtube|doubleclick|googlesyndication)/i;

const BOILERPLATE_LINE_PATTERN =
  /^(cookie|accept all|privacy|subscribe|sign in|log in|menu|search|advertisement|reklam|paylaş|share|read more|devamını oku|©|all rights reserved|tüm hakları saklıdır|son dakika|hava durumu|namaz vakitleri|canlı yayın|getty images)/i;

const NOISE_URL_PATTERN = /(sharer\.php|dialog\/send|#siteSearch|facebook\.com\/|twitter\.com\/|instagram\.com\/|tiktok\.com\/|youtube\.com\/channel)/i;

function isValidPhotoUrl(url: string): boolean {
  if (!url.startsWith('http')) return false;
  if (IGNORED_IMAGE_PATTERN.test(url)) return false;
  return true;
}

function sanitizeParagraph(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // markdown images
    .replace(/\[\s*\]\(\s*https?:\/\/[^)]*\)/gs, '') // empty []() links
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // [text](url) -> text
    .replace(/\]\([^)]*\)/g, '') // broken ](url)
    .replace(/\(\s*https?:\/\/[^)]*\)/g, '') // (https://...)
    .replace(/https?:\/\/\S+/g, '') // bare http(s) URLs
    .replace(/www\.\S+/g, '') // bare www URLs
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

  // Collapse multiline empty markdown links before line splitting
  const normalizedMarkdown = markdown
    .replace(/\[\s*\r?\n\s*\]\(/g, '[](')
    .replace(/\[\s*\]\(\s*https?:\/\/[\s\S]*?\)/g, '');

  const lines = normalizedMarkdown.split(/\r?\n/);
  const paragraphs: string[] = [];
  const seenPara = new Set<string>();

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('![') || trimmed.startsWith('* [') || trimmed.startsWith('- [')) {
      continue;
    }
    if (NOISE_URL_PATTERN.test(trimmed)) {
      continue;
    }

    const linkMatches = trimmed.match(/\[[^\]]*\]\([^)]*\)/g);
    if (linkMatches && linkMatches.length >= 3) {
      // Skip navbars or social-share rows containing multiple links
      continue;
    }

    const cleaned = sanitizeParagraph(trimmed);
    if (cleaned.length < 55) continue;
    if (cleaned.split(/\s+/).length < 5) continue;
    if (BOILERPLATE_LINE_PATTERN.test(cleaned)) continue;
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
 * Fetches full article paragraphs & photos in-app and translates foreign articles to Turkish.
 */
export async function fetchFullArticle(article: Article): Promise<FullArticleContent> {
  const cached = articleCache.get(article.url);
  if (cached) return cached;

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

  const result: FullArticleContent = {
    paragraphsTr,
    paragraphsOriginal: originalParagraphs,
    heroImage,
    extraImages,
    isFullLoaded: Boolean(extracted && extracted.paragraphs.length > 0),
  };

  articleCache.set(article.url, result);
  return result;
}
