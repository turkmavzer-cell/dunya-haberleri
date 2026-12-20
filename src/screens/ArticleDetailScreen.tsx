import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COUNTRIES, getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { RootStackParamList } from '../navigation/types';
import {
  fetchFullArticle,
  FullArticleContent,
  getCachedFullArticle,
} from '../services/articleReaderService';
import { COLORS } from '../theme/colors';
import { formatTimeAgoTr } from '../utils/timeAgo';

type DetailRouteProp = RouteProp<RootStackParamList, 'ArticleDetail'>;

export const ArticleDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<DetailRouteProp>();
  const insets = useSafeAreaInsets();
  const { article } = route.params;
  const { toggleBookmark, isBookmarked } = useNews();

  const [showOriginal, setShowOriginal] = useState(false);
  const initialCached = getCachedFullArticle(article.url);
  const [fullContent, setFullContent] = useState<FullArticleContent | null>(initialCached);
  const [loadingFull, setLoadingFull] = useState(!initialCached);

  const saved = isBookmarked(article.url);
  const country = COUNTRIES.find((c) => c.code === article.countryCode);

  useEffect(() => {
    const cached = getCachedFullArticle(article.url);
    if (cached) {
      setFullContent(cached);
      setLoadingFull(false);
      return;
    }

    let active = true;
    setLoadingFull(true);
    fetchFullArticle(article)
      .then((res) => {
        if (active) setFullContent(res);
      })
      .finally(() => {
        if (active) setLoadingFull(false);
      });
    return () => {
      active = false;
    };
  }, [article]);

  const title = showOriginal ? article.originalTitle : article.titleTr;
  const heroImage = article.imageUrl || fullContent?.heroImage;
  const paragraphs = showOriginal
    ? fullContent?.paragraphsOriginal ?? [article.originalDescription]
    : fullContent?.paragraphsTr ?? [article.descriptionTr];
  const extraImages = fullContent?.extraImages ?? [];

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${article.titleTr}\n\n${article.url}`,
        title: article.titleTr,
      });
    } catch {
      // Ignore cancellation
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Floating Nav Bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.topActions}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => toggleBookmark(article)}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? COLORS.accentPink : COLORS.textPrimary}
            />
          </TouchableOpacity>
          <TouchableOpacity style={styles.circleBtn} onPress={handleShare}>
            <Ionicons name="share-outline" size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {heroImage ? (
          <Image source={{ uri: heroImage }} style={styles.heroImage} resizeMode="cover" />
        ) : (
          <LinearGradient
            colors={[(country?.accentColor ?? '#E1306C') + '66', '#14141D', '#000000']}
            style={styles.heroBanner}
          >
            <Image
              source={{ uri: getFlagImageUrl(article.countryCode) }}
              style={styles.heroFlagImg}
              resizeMode="cover"
            />
          </LinearGradient>
        )}

        <View style={styles.body}>
          <View style={styles.metaRow}>
            <View style={styles.countryTag}>
              <Image
                source={{ uri: getFlagImageUrl(article.countryCode) }}
                style={styles.countryTagImg}
              />
              <Text style={styles.countryTagText}>
                {country?.nameTr ?? article.countryCode}
              </Text>
            </View>
            <Text style={styles.sourceText}>
              {showOriginal ? article.source : article.sourceTr || article.source}
            </Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.timeText}>{formatTimeAgoTr(article.publishedAt)}</Text>
          </View>

          {article.isTranslated && (
            <View style={styles.langToggleRow}>
              <TouchableOpacity
                style={[styles.langBtn, !showOriginal && styles.langBtnActive]}
                onPress={() => setShowOriginal(false)}
              >
                <Text style={[styles.langBtnText, !showOriginal && styles.langBtnTextActive]}>
                  Türkçe (Otomatik Çeviri)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.langBtn, showOriginal && styles.langBtnActive]}
                onPress={() => setShowOriginal(true)}
              >
                <Text style={[styles.langBtnText, showOriginal && styles.langBtnTextActive]}>
                  Orijinal ({article.lang.toUpperCase()})
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.headline}>{title}</Text>

          <View style={styles.divider} />

          {loadingFull && (
            <View style={styles.loadingFullRow}>
              <ActivityIndicator size="small" color={COLORS.accentPink} />
              <Text style={styles.loadingFullText}>
                Haberin tamamı ve görseller yükleniyor...
              </Text>
            </View>
          )}

          <View style={styles.paragraphsWrap}>
            {paragraphs.map((para, idx) => (
              <Text key={idx} style={styles.paragraph}>
                {para}
              </Text>
            ))}
          </View>

          {extraImages.length > 0 && (
            <View style={styles.galleryWrap}>
              {extraImages.map((imgUrl, idx) => (
                <Image
                  key={idx}
                  source={{ uri: imgUrl }}
                  style={styles.galleryImage}
                  resizeMode="cover"
                />
              ))}
            </View>
          )}

          {Boolean(article.url) && (
            <TouchableOpacity
              style={styles.articleLinkWrap}
              activeOpacity={0.75}
              onPress={() => WebBrowser.openBrowserAsync(article.url)}
            >
              <Text style={styles.articleLinkText}>Haber sayfasına git →</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 8,
  },
  topActions: {
    flexDirection: 'row',
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 15, 22, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroImage: {
    width: '100%',
    height: 260,
    backgroundColor: COLORS.surface,
  },
  heroBanner: {
    width: '100%',
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroFlagImg: {
    width: 96,
    height: 64,
    borderRadius: 10,
    marginTop: 24,
  },
  body: {
    padding: 18,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  countryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countryTagImg: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  countryTagText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  sourceText: {
    color: COLORS.accentOrange,
    fontSize: 13,
    fontWeight: '700',
  },
  dot: {
    color: COLORS.textMuted,
  },
  timeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  langToggleRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  langBtnActive: {
    backgroundColor: COLORS.surfaceElevated,
  },
  langBtnText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  langBtnTextActive: {
    color: COLORS.trBadgeText,
    fontWeight: '700',
  },
  headline: {
    color: COLORS.textPrimary,
    fontSize: 23,
    lineHeight: 31,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  loadingFullRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  loadingFullText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  paragraphsWrap: {
    gap: 14,
  },
  paragraph: {
    color: '#DFDFE8',
    fontSize: 16,
    lineHeight: 26,
  },
  galleryWrap: {
    marginTop: 22,
    gap: 14,
  },
  galleryImage: {
    width: '100%',
    height: 210,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },
  articleLinkWrap: {
    marginTop: 22,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  articleLinkText: {
    color: '#60A5FA',
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
