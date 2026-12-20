import { CategoryOption, Continent, Country } from '../types/news';

export const CONTINENTS: Continent[] = [
  'Tümü',
  'Avrupa',
  'Amerika',
  'Asya',
  'Orta Doğu & Afrika',
  'Okyanusya',
];

export const CATEGORIES: CategoryOption[] = [
  { id: 'general', labelTr: 'Tümü' },
  { id: 'world', labelTr: 'Dünya', googleTopic: 'WORLD' },
  { id: 'business', labelTr: 'Ekonomi', googleTopic: 'BUSINESS' },
  { id: 'technology', labelTr: 'Teknoloji', googleTopic: 'TECHNOLOGY' },
  { id: 'sports', labelTr: 'Spor', googleTopic: 'SPORTS' },
  { id: 'science', labelTr: 'Bilim', googleTopic: 'SCIENCE' },
  { id: 'health', labelTr: 'Sağlık', googleTopic: 'HEALTH' },
];

export const COUNTRIES: Country[] = [
  {
    code: 'TR',
    nameTr: 'Türkiye',
    nativeName: 'Türkçe',
    flag: '🇹🇷',
    lang: 'tr',
    ceid: 'TR:tr',
    continent: 'Avrupa',
    accentColor: '#E30A17',
  },
  {
    code: 'US',
    nameTr: 'ABD',
    nativeName: 'English',
    flag: '🇺🇸',
    lang: 'en',
    ceid: 'US:en',
    continent: 'Amerika',
    accentColor: '#2563EB',
  },
  {
    code: 'DE',
    nameTr: 'Almanya',
    nativeName: 'Deutsch',
    flag: '🇩🇪',
    lang: 'de',
    ceid: 'DE:de',
    continent: 'Avrupa',
    accentColor: '#D97706',
  },
  {
    code: 'GB',
    nameTr: 'İngiltere',
    nativeName: 'English',
    flag: '🇬🇧',
    lang: 'en',
    ceid: 'GB:en',
    continent: 'Avrupa',
    accentColor: '#1D4ED8',
  },
  {
    code: 'FR',
    nameTr: 'Fransa',
    nativeName: 'Français',
    flag: '🇫🇷',
    lang: 'fr',
    ceid: 'FR:fr',
    continent: 'Avrupa',
    accentColor: '#3B82F6',
  },
  {
    code: 'JP',
    nameTr: 'Japonya',
    nativeName: '日本語',
    flag: '🇯🇵',
    lang: 'ja',
    ceid: 'JP:ja',
    continent: 'Asya',
    accentColor: '#EF4444',
  },
  {
    code: 'KR',
    nameTr: 'Güney Kore',
    nativeName: '한국어',
    flag: '🇰🇷',
    lang: 'ko',
    ceid: 'KR:ko',
    continent: 'Asya',
    accentColor: '#4F46E5',
  },
  {
    code: 'IT',
    nameTr: 'İtalya',
    nativeName: 'Italiano',
    flag: '🇮🇹',
    lang: 'it',
    ceid: 'IT:it',
    continent: 'Avrupa',
    accentColor: '#16A34A',
  },
  {
    code: 'ES',
    nameTr: 'İspanya',
    nativeName: 'Español',
    flag: '🇪🇸',
    lang: 'es',
    ceid: 'ES:es',
    continent: 'Avrupa',
    accentColor: '#DC2626',
  },
  {
    code: 'RU',
    nameTr: 'Rusya',
    nativeName: 'Русский',
    flag: '🇷🇺',
    lang: 'ru',
    ceid: 'RU:ru',
    continent: 'Avrupa',
    accentColor: '#1E40AF',
  },
  {
    code: 'BR',
    nameTr: 'Brezilya',
    nativeName: 'Português',
    flag: '🇧🇷',
    lang: 'pt',
    ceid: 'BR:pt-419',
    continent: 'Amerika',
    accentColor: '#15803D',
  },
  {
    code: 'CA',
    nameTr: 'Kanada',
    nativeName: 'English',
    flag: '🇨🇦',
    lang: 'en',
    ceid: 'CA:en',
    continent: 'Amerika',
    accentColor: '#E11D48',
  },
  {
    code: 'AU',
    nameTr: 'Avustralya',
    nativeName: 'English',
    flag: '🇦🇺',
    lang: 'en',
    ceid: 'AU:en',
    continent: 'Okyanusya',
    accentColor: '#0284C7',
  },
  {
    code: 'NL',
    nameTr: 'Hollanda',
    nativeName: 'Nederlands',
    flag: '🇳🇱',
    lang: 'nl',
    ceid: 'NL:nl',
    continent: 'Avrupa',
    accentColor: '#EA580C',
  },
  {
    code: 'SE',
    nameTr: 'İsveç',
    nativeName: 'Svenska',
    flag: '🇸🇪',
    lang: 'sv',
    ceid: 'SE:sv',
    continent: 'Avrupa',
    accentColor: '#0369A1',
  },
  {
    code: 'CH',
    nameTr: 'İsviçre',
    nativeName: 'Deutsch',
    flag: '🇨🇭',
    lang: 'de',
    ceid: 'CH:de',
    continent: 'Avrupa',
    accentColor: '#B91C1C',
  },
  {
    code: 'IN',
    nameTr: 'Hindistan',
    nativeName: 'English',
    flag: '🇮🇳',
    lang: 'en',
    ceid: 'IN:en',
    continent: 'Asya',
    accentColor: '#F97316',
  },
  {
    code: 'CN',
    nameTr: 'Çin',
    nativeName: '中文',
    flag: '🇨🇳',
    lang: 'zh-CN',
    ceid: 'CN:zh-Hans',
    continent: 'Asya',
    accentColor: '#DC2626',
  },
  {
    code: 'UA',
    nameTr: 'Ukrayna',
    nativeName: 'Українська',
    flag: '🇺🇦',
    lang: 'uk',
    ceid: 'UA:uk',
    continent: 'Avrupa',
    accentColor: '#EAB308',
  },
  {
    code: 'GR',
    nameTr: 'Yunanistan',
    nativeName: 'Ελληνικά',
    flag: '🇬🇷',
    lang: 'el',
    ceid: 'GR:el',
    continent: 'Avrupa',
    accentColor: '#2563EB',
  },
  {
    code: 'PL',
    nameTr: 'Polonya',
    nativeName: 'Polski',
    flag: '🇵🇱',
    lang: 'pl',
    ceid: 'PL:pl',
    continent: 'Avrupa',
    accentColor: '#E11D48',
  },
  {
    code: 'MX',
    nameTr: 'Meksika',
    nativeName: 'Español',
    flag: '🇲🇽',
    lang: 'es',
    ceid: 'MX:es-419',
    continent: 'Amerika',
    accentColor: '#059669',
  },
  {
    code: 'AR',
    nameTr: 'Arjantin',
    nativeName: 'Español',
    flag: '🇦🇷',
    lang: 'es',
    ceid: 'AR:es-419',
    continent: 'Amerika',
    accentColor: '#0EA5E9',
  },
  {
    code: 'AE',
    nameTr: 'BAE',
    nativeName: 'العربية',
    flag: '🇦🇪',
    lang: 'ar',
    ceid: 'AE:ar',
    continent: 'Orta Doğu & Afrika',
    accentColor: '#10B981',
  },
  {
    code: 'SA',
    nameTr: 'Suudi Arabistan',
    nativeName: 'العربية',
    flag: '🇸🇦',
    lang: 'ar',
    ceid: 'SA:ar',
    continent: 'Orta Doğu & Afrika',
    accentColor: '#047857',
  },
  {
    code: 'EG',
    nameTr: 'Mısır',
    nativeName: 'العربية',
    flag: '🇪🇬',
    lang: 'ar',
    ceid: 'EG:ar',
    continent: 'Orta Doğu & Afrika',
    accentColor: '#B45309',
  },
  {
    code: 'ZA',
    nameTr: 'Güney Afrika',
    nativeName: 'English',
    flag: '🇿🇦',
    lang: 'en',
    ceid: 'ZA:en',
    continent: 'Orta Doğu & Afrika',
    accentColor: '#0D9488',
  },
  {
    code: 'ID',
    nameTr: 'Endonezya',
    nativeName: 'Bahasa Indonesia',
    flag: '🇮🇩',
    lang: 'id',
    ceid: 'ID:id',
    continent: 'Asya',
    accentColor: '#DC2626',
  },
  {
    code: 'AZ',
    nameTr: 'Azerbaycan',
    nativeName: 'Azərbaycan',
    flag: '🇦🇿',
    lang: 'az',
    ceid: 'AZ:az',
    continent: 'Asya',
    accentColor: '#0284C7',
  },
  {
    code: 'PT',
    nameTr: 'Portekiz',
    nativeName: 'Português',
    flag: '🇵🇹',
    lang: 'pt',
    ceid: 'PT:pt-150',
    continent: 'Avrupa',
    accentColor: '#16A34A',
  },
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // Türkiye

export const MAJOR_NEWS_COUNTRY_CODES = [
  'TR',
  'US',
  'DE',
  'GB',
  'FR',
  'RU',
  'CN',
  'JP',
  'IT',
  'ES',
  'UA',
  'AZ',
];

export function getFlagImageUrl(code: string): string {
  return `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
}

export function getCountryByCode(code: string): Country {
  const upper = code.toUpperCase();
  const found = COUNTRIES.find((c) => c.code === upper);
  if (found) return found;

  return {
    code: upper,
    nameTr: upper,
    nativeName: 'English',
    flag: '🏳️',
    lang: 'en',
    ceid: `${upper}:en`,
    continent: 'Avrupa',
    accentColor: '#3B82F6',
  };
}

/**
 * Orders top story countries as:
 * 1. Türkiye (always first)
 * 2. User's detected current country (right after Türkiye, if not TR)
 * 3. Remaining major news countries
 */
export function getOrderedStoryCountries(detectedCode: string | null): Country[] {
  const tr = DEFAULT_COUNTRY;
  const result: Country[] = [tr];
  const seen = new Set<string>(['TR']);

  if (detectedCode) {
    const upper = detectedCode.toUpperCase();
    if (!seen.has(upper)) {
      result.push(getCountryByCode(upper));
      seen.add(upper);
    }
  }

  for (const code of MAJOR_NEWS_COUNTRY_CODES) {
    if (!seen.has(code)) {
      result.push(getCountryByCode(code));
      seen.add(code);
    }
  }

  return result;
}
