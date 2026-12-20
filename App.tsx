import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashIntroOverlay } from './src/components/SplashIntroOverlay';
import { NewsProvider } from './src/context/NewsContext';
import { AppNavigator } from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <NewsProvider>
        <StatusBar style="light" />
        <AppNavigator />
        <SplashIntroOverlay />
      </NewsProvider>
    </SafeAreaProvider>
  );
}
