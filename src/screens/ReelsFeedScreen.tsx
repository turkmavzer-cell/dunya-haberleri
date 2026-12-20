import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ImageBackground,
  LayoutChangeEvent,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { prefetchArticle, prefetchImageSafely } from '../services/articleReaderService';
import { COLORS } from '../theme/colors';
import { Article } from '../types/news';
import { formatTimeAgoTr } from '../utils/timeAgo';

type ReelsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'ReelsFeed'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const ReelsFeedScreen: React.FC = () => {
  const navigation = useNavigation<ReelsNavProp>();
  const insets = useSafeAreaInsets();
  const {
    selectedCountry,
    articles,
    loading,
    translating,
    error,
    refreshNews,
    toggleBookmark,
    isBookmarked,
  } = useNews();

  const [viewportHeight, setViewportHeight] = useState<number>(0);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const articlesRef = useRef<Article[]>(articles);
  articlesRef.current = articles;

  const prefetchUpcomingFromIndex = useCallback((startIndex: number) => {
    const list = articlesRef.current;
    if (list.length === 0) return;
    const windowSlice = list.slice(startIndex, startIndex + 5);
    // Queue in reverse so the closest upcoming card gets highest priority
    for (let i = windowSlice.length - 1; i >= 0; i--) {
      const item = windowSlice[i];
      prefetchImageSafely(item.imageUrl);
      prefetchArticle(item, 'high');
    }
  }, []);

  useEffect(() => {
    if (articles.length > 0) {
      prefetchUpcomingFromIndex(0);
    }
  }, [articles, prefetchUpcomingFromIndex]);

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;
  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ isViewable: boolean; index?: number | null }> }) => {
      const firstVisible = viewableItems.find((v) => v.isViewable && v.index !== null);
      if (firstVisible && typeof firstVisible.index === 'number') {
        prefetchUpcomingFromIndex(firstVisible.index);
      }
    }
  ).current;

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { height } = e.nativeEvent.layout;
    if (height > 0 && height !== viewportHeight) {
      setViewportHeight(height);
    }
  }, [viewportHeight]);

  const toggleOriginal = useCallback((id: string) => {
    setShowOriginalMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleShare = useCallback(async (article: Article) => {
    try {
      await Share.share({
        message: `${article.titleTr}\n\n${article.url}`,
        title: article.titleTr,
      });
    } catch {
      // Ignore share cancellation
    }
  }, []);

  const renderCard = ({ item, index }: { item: Article; index: number }) => {
    const saved = isBookmarked(item.url);
    const showingOriginal = Boolean(showOriginalMap[item.id]);
    const displayTitle = showingOriginal ? item.originalTitle : item.titleTr;
    const displayDesc = showingOriginal ? item.originalDescription : item.descriptionTr;

    const cardContent = (
      <View style={[styles.cardInner, { paddingTop: insets.top + 12, paddingBottom: 22 }]}>
        {/* Top Overlay: Country Selector & Translation Status */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.countryPill}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Countries')}
          >
            <Image
              source={{ uri: getFlagImageUrl(selectedCountry.code) }}
              style={styles.countryFlagImg}
            />
            <Text style={styles.countryName}>{selectedCountry.nameTr}</Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.topRightPills}>
            {item.isTranslated && (
              <View style={styles.trBadge}>
                <Ionicons name="language" size={12} color={COLORS.trBadgeText} />
                <Text style={styles.trBadgeText}>
                  {showingOriginal ? 'Orijinal' : 'TR Çeviri'}
                </Text>
              </View>
            )}
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                {index + 1} / {articles.length}
              </Text>
            </View>
          </View>
        </View>

        {/* Center Subtle Watermark Flag when no image */}
        {!item.imageUrl && (
          <View style={styles.watermarkWrap} pointerEvents="none">
            <Text style={styles.watermarkFlag}>{selectedCountry.flag}</Text>
          </View>
        )}

        {/* Bottom Content + Right Action Rail */}
        <View style={styles.bottomRow}>
          <View style={styles.textColumn}>
            <View style={styles.metaRow}>
              <View style={styles.sourceBadge}>
                <Text style={styles.sourceText} numberOfLines={1}>
                  {showingOriginal ? item.source : item.sourceTr || item.source}
                </Text>
              </View>
              <Text style={styles.timeText}>{formatTimeAgoTr(item.publishedAt)}</Text>
            </View>

            <Text style={styles.headline} numberOfLines={4}>
              {displayTitle}
            </Text>

            <Text style={styles.summary} numberOfLines={3}>
              {displayDesc}
            </Text>

            <View style={styles.ctaRow}>
              <TouchableOpacity
                style={styles.readButton}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('ArticleDetail', { article: item })}
              >
                <Text style={styles.readButtonText}>Haberi Oku</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.bg} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.headlinesShortcut}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Headlines')}
              >
                <Ionicons name="list" size={16} color={COLORS.textPrimary} />
                <Text style={styles.headlinesShortcutText}>Başlıklar</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Instagram-style Vertical Action Rail */}
          <View style={styles.actionRail}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => toggleBookmark(item)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={26}
                color={saved ? COLORS.accentPink : COLORS.textPrimary}
              />
              <Text style={styles.actionLabel}>{saved ? 'Kayıtlı' : 'Kaydet'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => handleShare(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="paper-plane-outline" size={25} color={COLORS.textPrimary} />
              <Text style={styles.actionLabel}>Paylaş</Text>
            </TouchableOpacity>

            {item.isTranslated && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => toggleOriginal(item.id)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="language-outline"
                  size={25}
                  color={showingOriginal ? COLORS.accentOrange : COLORS.textPrimary}
                />
                <Text style={styles.actionLabel}>{showingOriginal ? 'TR' : 'Orijinal'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );

    return (
      <View style={[styles.cardContainer, { height: viewportHeight }]}>
        {item.imageUrl ? (
          <ImageBackground source={{ uri: item.imageUrl }} style={styles.fill} resizeMode="cover">
            <LinearGradient
              colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.92)']}
              locations={[0, 0.35, 0.85]}
              style={styles.fill}
            >
              {cardContent}
            </LinearGradient>
          </ImageBackground>
        ) : (
          <LinearGradient
            colors={[selectedCountry.accentColor + '55', '#101018', '#000000']}
            locations={[0, 0.45, 0.9]}
            style={styles.fill}
          >
            {cardContent}
          </LinearGradient>
        )}
      </View>
    );
  };

  if (loading && articles.length === 0) {
    return (
      <View style={[styles.centerState, { paddingTop: insets.top }]} onLayout={handleLayout}>
        <ActivityIndicator size="large" color={COLORS.accentPink} />
        <Text style={styles.stateTitle}>
          {selectedCountry.flag} {selectedCountry.nameTr} haberleri yükleniyor...
        </Text>
        {translating && (
          <Text style={styles.stateSub}>Haberler otomatik olarak Türkçeye çevriliyor</Text>
        )}
      </View>
    );
  }

  if (error && articles.length === 0) {
    return (
      <View style={[styles.centerState, { paddingTop: insets.top }]} onLayout={handleLayout}>
        <Ionicons name="cloud-offline-outline" size={48} color={COLORS.textSecondary} />
        <Text style={styles.stateTitle}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={refreshNews}>
          <Text style={styles.retryText}>Tekrar Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {viewportHeight > 0 && (
        <FlatList
          data={articles}
          keyExtractor={(item) => item.id}
          renderItem={renderCard}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={viewportHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={5}
          viewabilityConfig={viewabilityConfig}
          onViewableItemsChanged={onViewableItemsChanged}
          getItemLayout={(_, index) => ({
            length: viewportHeight,
            offset: viewportHeight * index,
            index,
          })}
          refreshing={loading}
          onRefresh={refreshNews}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  fill: {
    flex: 1,
  },
  cardContainer: {
    width: '100%',
    backgroundColor: COLORS.bg,
  },
  cardInner: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 20, 28, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  countryFlagImg: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  countryName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  topRightPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.trBadgeBg,
    borderWidth: 1,
    borderColor: COLORS.trBadgeBorder,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  trBadgeText: {
    color: COLORS.trBadgeText,
    fontSize: 11,
    fontWeight: '700',
  },
  counterPill: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
  },
  counterText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  watermarkWrap: {
    position: 'absolute',
    top: '22%',
    alignSelf: 'center',
    opacity: 0.14,
  },
  watermarkFlag: {
    fontSize: 150,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  textColumn: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sourceBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    maxWidth: 180,
  },
  sourceText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  timeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  headline: {
    color: COLORS.textPrimary,
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
    marginBottom: 10,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  summary: {
    color: '#D4D4DC',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  readButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.textPrimary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 24,
  },
  readButtonText: {
    color: COLORS.bg,
    fontSize: 14,
    fontWeight: '800',
  },
  headlinesShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  headlinesShortcutText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  actionRail: {
    alignItems: 'center',
    gap: 18,
    paddingBottom: 6,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
  },
  actionLabel: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: '600',
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  stateTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 8,
    backgroundColor: COLORS.accentPink,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 22,
  },
  retryText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
});
