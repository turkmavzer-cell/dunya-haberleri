export type Continent =
  | 'Tümü'
  | 'Avrupa'
  | 'Amerika'
  | 'Asya'
  | 'Orta Doğu & Afrika'
  | 'Okyanusya';

export type NewsCategory =
  | 'general'
  | 'world'
  | 'business'
  | 'technology'
  | 'sports'
  | 'science'
  | 'health';

export interface Country {
  code: string;
  nameTr: string;
  nativeName: string;
  flag: string;
  lang: string;
  ceid: string;
  continent: Exclude<Continent, 'Tümü'>;
  accentColor: string;
  extraFeeds?: string[];
  primaryRss?: string;
  primarySource?: string;
  bingMkt?: string;
  bingQuery?: string;
}

export interface Article {
  id: string;
  countryCode: string;
  category: NewsCategory;
  originalTitle: string;
  titleTr: string;
  originalDescription: string;
  descriptionTr: string;
  url: string;
  imageUrl?: string;
  source: string;
  sourceTr?: string;
  publishedAt: string;
  lang: string;
  isTranslated: boolean;
}

export interface CategoryOption {
  id: NewsCategory;
  labelTr: string;
  googleTopic?: string;
}
