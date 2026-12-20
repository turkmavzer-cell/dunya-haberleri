import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { CATEGORIES } from '../data/countries';
import { useNews } from '../context/NewsContext';
import { COLORS } from '../theme/colors';

export const CategoryChips: React.FC = () => {
  const { selectedCategory, selectCategory } = useNews();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.container}
    >
      {CATEGORIES.map((category) => {
        const isActive = category.id === selectedCategory;
        return (
          <TouchableOpacity
            key={category.id}
            style={[styles.chip, isActive && styles.chipActive]}
            activeOpacity={0.8}
            onPress={() => selectCategory(category.id)}
          >
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {category.labelTr}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  container: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.bg,
  },
});
