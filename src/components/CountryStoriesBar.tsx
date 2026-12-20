import React from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getFlagImageUrl } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { COLORS } from '../theme/colors';
import { Country } from '../types/news';

interface CountryStoriesBarProps {
  onOpenAllCountries?: () => void;
}

export const CountryStoriesBar: React.FC<CountryStoriesBarProps> = () => {
  const { selectedCountry, detectedCountry, storyCountries, selectCountry } = useNews();

  const renderItem = ({ item }: { item: Country }) => {
    const isActive = item.code === selectedCountry.code;
    const isCurrentLocation = detectedCountry?.code === item.code;

    return (
      <TouchableOpacity
        style={styles.storyItem}
        activeOpacity={0.8}
        onPress={() => selectCountry(item)}
      >
        <View style={styles.ringWrapper}>
          {isActive ? (
            <LinearGradient
              colors={COLORS.igGradient}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={styles.activeRing}
            >
              <View style={styles.avatarInner}>
                <Image
                  source={{ uri: getFlagImageUrl(item.code) }}
                  style={styles.flagImage}
                  resizeMode="cover"
                />
              </View>
            </LinearGradient>
          ) : (
            <View style={styles.inactiveRing}>
              <View style={styles.avatarInner}>
                <Image
                  source={{ uri: getFlagImageUrl(item.code) }}
                  style={styles.flagImage}
                  resizeMode="cover"
                />
              </View>
            </View>
          )}

          {isCurrentLocation && (
            <View style={styles.locationBadge}>
              <Ionicons name="location" size={10} color={COLORS.textPrimary} />
            </View>
          )}
        </View>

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
        data={storyCountries}
        keyExtractor={(item) => item.code}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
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
  ringWrapper: {
    position: 'relative',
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
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.bg,
    overflow: 'hidden',
  },
  flagImage: {
    width: '100%',
    height: '100%',
  },
  locationBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.accentPink,
    borderWidth: 2,
    borderColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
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
