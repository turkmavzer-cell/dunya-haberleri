import React from 'react';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ArticleDetailScreen } from '../screens/ArticleDetailScreen';
import { CountriesScreen } from '../screens/CountriesScreen';
import { HeadlinesScreen } from '../screens/HeadlinesScreen';
import { ReelsFeedScreen } from '../screens/ReelsFeedScreen';
import { SavedScreen } from '../screens/SavedScreen';
import { COLORS } from '../theme/colors';
import { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const AppTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bg,
    card: COLORS.bg,
    text: COLORS.textPrimary,
    border: COLORS.border,
    primary: COLORS.accentPink,
  },
};

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      initialRouteName="ReelsFeed"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.bg,
          borderTopColor: COLORS.border,
          borderTopWidth: 0.5,
          minHeight: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: COLORS.textPrimary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'flame-outline';
          if (route.name === 'ReelsFeed') {
            iconName = focused ? 'play-circle' : 'play-circle-outline';
          } else if (route.name === 'Headlines') {
            iconName = focused ? 'newspaper' : 'newspaper-outline';
          } else if (route.name === 'Countries') {
            iconName = focused ? 'globe' : 'globe-outline';
          } else if (route.name === 'Saved') {
            iconName = focused ? 'bookmark' : 'bookmark-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="ReelsFeed"
        component={ReelsFeedScreen}
        options={{ title: 'Hızlı Akış' }}
      />
      <Tab.Screen
        name="Headlines"
        component={HeadlinesScreen}
        options={{ title: 'Başlıklar' }}
      />
      <Tab.Screen
        name="Countries"
        component={CountriesScreen}
        options={{ title: 'Ülkeler' }}
      />
      <Tab.Screen
        name="Saved"
        component={SavedScreen}
        options={{ title: 'Kaydedilenler' }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer theme={AppTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="ArticleDetail"
          component={ArticleDetailScreen}
          options={{ animation: 'slide_from_right' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
