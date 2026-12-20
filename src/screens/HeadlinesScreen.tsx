import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryChips } from '../components/CategoryChips';
import { CountryStoriesBar } from '../components/CountryStoriesBar';
import { getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';
import { Article } from '../types/news';
import { formatTimeAgoTr } from '../utils/timeAgo';

type HeadlinesNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Headlines'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const HeadlinesScreen: React.FC = () => {
  const navigation = useNavigation<HeadlinesNavProp>();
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

  const [query, setQuery] = useState('');

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.titleTr.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        a.descriptionTr.toLowerCase().includes(q)
    );
  }, [articles, query]);

  const renderArticle = ({ item }: { item: Article }) => {
    const saved = isBookmarked(item.url);
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.82}
        onPress={() => navigation.navigate('ArticleDetail', { article: item })}
      >
        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <Text style={styles.sourceText} numberOfLines={1}>
              {item.sourceTr || item.source}
            </Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.timeText}>{formatTimeAgoTr(item.publishedAt)}</Text>
            {item.isTranslated && (
              <View style={styles.trBadge}>
                <Text style={styles.trBadgeText}>TR</Text>
              </View>
            )}
          </View>

          <Text style={styles.headline} numberOfLines={3}>
            {item.titleTr}
          </Text>

          <View style={styles.cardFooter}>
            <Text style={styles.readMore}>Haberi oku →</Text>
            <TouchableOpacity
              onPress={() => toggleBookmark(item)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={saved ? COLORS.accentPink : COLORS.textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>

        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
        ) : (
          <View style={[styles.thumbnailPlaceholder, { backgroundColor: selectedCountry.accentColor + '28' }]}>
            <Image
              source={{ uri: getFlagImageUrl(selectedCountry.code) }}
              style={styles.thumbnailFlagImg}
              resizeMode="cover"
            />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Instagram-style Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.appTitle}>Dünya Haberleri</Text>
          <TouchableOpacity
            style={styles.activeCountryChip}
            onPress={() => navigation.navigate('Countries')}
          >
            <Image
              source={{ uri: getFlagImageUrl(selectedCountry.code) }}
              style={styles.activeFlagImg}
            />
            <Text style={styles.activeCountryName}>{selectedCountry.nameTr}</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={refreshNews} style={styles.iconBtn} disabled={loading}>
          <Ionicons name="refresh" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Stories Bar for Quick Country Switch */}
      <CountryStoriesBar onOpenAllCountries={() => navigation.navigate('Countries')} />

      {/* Search + Category Chips */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Türkçe başlıklarda ara..."
          placeholderTextColor={COLORS.textMuted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <CategoryChips />

      {translating && loading && (
        <View style={styles.translatingBanner}>
          <ActivityIndicator size="small" color={COLORS.trBadgeText} />
          <Text style={styles.translatingText}>
            {selectedCountry.nameTr} haberleri Türkçeye çevriliyor...
          </Text>
        </View>
      )}

      {loading && articles.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.accentPink} />
          <Text style={styles.loadingText}>Başlıklar yükleniyor...</Text>
        </View>
      ) : error && articles.length === 0 ? (
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={40} color={COLORS.textSecondary} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={refreshNews}>
            <Text style={styles.retryBtnText}>Tekrar Dene</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredArticles}
          keyExtractor={(item) => item.id}
          renderItem={renderArticle}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refreshNews}
              tintColor={COLORS.accentPink}
              colors={[COLORS.accentPink]}
            />
          }
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Text style={styles.loadingText}>Aramanızla eşleşen başlık bulunamadı.</Text>
            </View>
          }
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  appTitle: {
    color: COLORS.textPrimary,
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  activeCountryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  activeFlagImg: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  activeCountryName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  iconBtn: {
    padding: 6,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    marginHorizontal: 14,
    marginTop: 10,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  translatingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.trBadgeBg,
    borderWidth: 1,
    borderColor: COLORS.trBadgeBorder,
  },
  translatingText: {
    color: COLORS.trBadgeText,
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 24,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  cardBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sourceText: {
    color: COLORS.accentOrange,
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 130,
  },
  dot: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  timeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  trBadge: {
    backgroundColor: COLORS.trBadgeBg,
    borderColor: COLORS.trBadgeBorder,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  trBadgeText: {
    color: COLORS.trBadgeText,
    fontSize: 10,
    fontWeight: '800',
  },
  headline: {
    color: COLORS.textPrimary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readMore: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  thumbnail: {
    width: 86,
    height: 86,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
  },
  thumbnailPlaceholder: {
    width: 86,
    height: 86,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailFlagImg: {
    width: 46,
    height: 32,
    borderRadius: 6,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: {
    color: COLORS.textPrimary,
    fontSize: 15,
    textAlign: 'center',
    fontWeight: '600',
  },
  retryBtn: {
    backgroundColor: COLORS.accentPink,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryBtnText: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
});
