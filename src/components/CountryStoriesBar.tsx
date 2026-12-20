import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COUNTRIES } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { COLORS } from '../theme/colors';
import { Country } from '../types/news';

interface CountryStoriesBarProps {
  onOpenAllCountries: () => void;
}

export const CountryStoriesBar: React.FC<CountryStoriesBarProps> = ({ onOpenAllCountries }) => {
  const { selectedCountry, selectCountry } = useNews();

  const renderItem = ({ item }: { item: Country }) => {
    const isActive = item.code === selectedCountry.code;
    return (
      <TouchableOpacity
        style={styles.storyItem}
        activeOpacity={0.8}
        onPress={() => selectCountry(item)}
      >
        {isActive ? (
          <LinearGradient
            colors={COLORS.igGradient}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={styles.activeRing}
          >
            <View style={styles.avatarInner}>
              <Text style={styles.flagText}>{item.flag}</Text>
            </View>
          </LinearGradient>
        ) : (
          <View style={styles.inactiveRing}>
            <View style={styles.avatarInner}>
              <Text style={styles.flagText}>{item.flag}</Text>
            </View>
          </View>
        )}
        <Text
          style={[styles.countryLabel, isActive && styles.countryLabelActive]}
          numberOfLines={1}
        >
          {item.nameTr}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={COUNTRIES.slice(0, 15)}
        keyExtractor={(item) => item.code}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          <TouchableOpacity
            style={styles.storyItem}
            activeOpacity={0.8}
            onPress={onOpenAllCountries}
          >
            <View style={styles.moreRing}>
              <Ionicons name="globe-outline" size={24} color={COLORS.textPrimary} />
            </View>
            <Text style={styles.countryLabel} numberOfLines={1}>
              Tümü ({COUNTRIES.length})
            </Text>
          </TouchableOpacity>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    paddingVertical: 10,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    paddingHorizontal: 12,
    gap: 12,
  },
  storyItem: {
    alignItems: 'center',
    width: 66,
  },
  activeRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    padding: 2.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    padding: 2,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  moreRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.bg,
  },
  flagText: {
    fontSize: 28,
  },
  countryLabel: {
    marginTop: 5,
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  countryLabelActive: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
});
