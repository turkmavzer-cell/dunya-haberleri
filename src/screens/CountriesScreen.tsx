import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CONTINENTS, COUNTRIES, getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { MainTabParamList } from '../navigation/types';
import { COLORS } from '../theme/colors';
import { Continent, Country } from '../types/news';

export const CountriesScreen: React.FC = () => {
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList, 'Countries'>>();
  const insets = useSafeAreaInsets();
  const { selectedCountry, detectedCountry, selectCountry } = useNews();

  const [search, setSearch] = useState('');
  const [selectedContinent, setSelectedContinent] = useState<Continent>('Tümü');

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      const matchesContinent =
        selectedContinent === 'Tümü' || c.continent === selectedContinent;
      const matchesQuery =
        !q ||
        c.nameTr.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q);
      return matchesContinent && matchesQuery;
    });
  }, [search, selectedContinent]);

  const handleSelectCountry = (country: Country) => {
    selectCountry(country);
    navigation.navigate('Headlines');
  };

  const renderCountry = ({ item }: { item: Country }) => {
    const isActive = item.code === selectedCountry.code;
    const isCurrent = item.code === detectedCountry?.code;
    return (
      <TouchableOpacity
        style={[styles.card, isActive && styles.cardActive]}
        activeOpacity={0.82}
        onPress={() => handleSelectCountry(item)}
      >
        <View style={styles.cardTop}>
          <Image
            source={{ uri: getFlagImageUrl(item.code) }}
            style={styles.flagImg}
          />
          {isActive ? (
            <Ionicons name="checkmark-circle" size={22} color={COLORS.accentPink} />
          ) : isCurrent ? (
            <View style={styles.hereBadge}>
              <Ionicons name="location" size={11} color={COLORS.textPrimary} />
              <Text style={styles.hereText}>Konum</Text>
            </View>
          ) : (
            <Text style={styles.codeBadge}>{item.code}</Text>
          )}
        </View>
        <Text style={styles.nameTr} numberOfLines={1}>
          {item.nameTr}
        </Text>
        <Text style={styles.langText} numberOfLines={1}>
          {item.lang === 'tr' ? 'Türkçe' : `${item.nativeName} → TR`}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Ülke Seçin</Text>
        <Text style={styles.subtitle}>
          Seçtiğiniz ülkenin güncel haberleri otomatik olarak Türkçeye çevrilir
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Ülke ara (ör. Almanya, Japonya, ABD)..."
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.continentScroll}
        contentContainerStyle={styles.continentRow}
      >
        {CONTINENTS.map((cont) => {
          const active = cont === selectedContinent;
          return (
            <TouchableOpacity
              key={cont}
              style={[styles.continentChip, active && styles.continentChipActive]}
              onPress={() => setSelectedContinent(cont)}
            >
              <Text style={[styles.continentText, active && styles.continentTextActive]}>
                {cont}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filteredCountries}
        keyExtractor={(item) => item.code}
        numColumns={2}
        renderItem={renderCountry}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={styles.gridContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 12,
    marginHorizontal: 14,
    marginTop: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
  },
  continentScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  continentRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  continentChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  continentChipActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  continentText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  continentTextActive: {
    color: COLORS.bg,
  },
  gridContent: {
    paddingHorizontal: 14,
    paddingBottom: 24,
    gap: 12,
  },
  columnWrap: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardActive: {
    borderColor: COLORS.accentPink,
    backgroundColor: '#1B1118',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  flagImg: {
    width: 36,
    height: 26,
    borderRadius: 5,
  },
  hereBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.accentPink,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  hereText: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
  codeBadge: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  nameTr: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  langText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 3,
  },
});
