import React from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COUNTRIES, getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';
import { Article } from '../types/news';
import { formatTimeAgoTr } from '../utils/timeAgo';

type SavedNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Saved'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const SavedScreen: React.FC = () => {
  const navigation = useNavigation<SavedNavProp>();
  const insets = useSafeAreaInsets();
  const { bookmarks, toggleBookmark } = useNews();

  const renderItem = ({ item }: { item: Article }) => {
    const country = COUNTRIES.find((c) => c.code === item.countryCode);
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.82}
        onPress={() => navigation.navigate('ArticleDetail', { article: item })}
      >
        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <Image
              source={{ uri: getFlagImageUrl(item.countryCode) }}
              style={styles.flagImg}
            />
            <Text style={styles.sourceText} numberOfLines={1}>
              {item.sourceTr || item.source}
            </Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.timeText}>{formatTimeAgoTr(item.publishedAt)}</Text>
          </View>

          <Text style={styles.headline} numberOfLines={3}>
            {item.titleTr}
          </Text>

          <View style={styles.footer}>
            <Text style={styles.readMore}>Haberi oku →</Text>
            <TouchableOpacity
              onPress={() => toggleBookmark(item)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="bookmark" size={20} color={COLORS.accentPink} />
            </TouchableOpacity>
          </View>
        </View>

        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <Image
              source={{ uri: getFlagImageUrl(item.countryCode) }}
              style={styles.placeholderFlagImg}
              resizeMode="cover"
            />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Kaydedilenler</Text>
        <Text style={styles.countBadge}>{bookmarks.length} haber</Text>
      </View>

      {bookmarks.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="bookmark-outline" size={52} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>Henüz kaydedilmiş haber yok</Text>
          <Text style={styles.emptySub}>
            Hızlı Akış veya Başlıklar ekranından beğendiğiniz haberleri kaydedebilirsiniz.
          </Text>
        </View>
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={(item) => item.url}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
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
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  countBadge: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    padding: 14,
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
  flagImg: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  sourceText: {
    color: COLORS.accentOrange,
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 130,
  },
  dot: {
    color: COLORS.textMuted,
  },
  timeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  headline: {
    color: COLORS.textPrimary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    marginBottom: 10,
  },
  footer: {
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
    width: 82,
    height: 82,
    borderRadius: 12,
  },
  thumbnailPlaceholder: {
    width: 82,
    height: 82,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderFlagImg: {
    width: 44,
    height: 30,
    borderRadius: 6,
  },
  emptyBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
