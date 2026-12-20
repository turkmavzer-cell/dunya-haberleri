import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/colors';

const INTRO_VIDEO = require('../../assets/splash-intro.mp4');

export const SplashIntroOverlay: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const dismissedRef = useRef(false);

  const player = useVideoPlayer(INTRO_VIDEO, (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  const dismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 420,
      useNativeDriver: true,
    }).start(() => {
      setVisible(false);
    });
  };

  useEffect(() => {
    const sub = player.addListener('playToEnd', () => {
      dismiss();
    });

    // Safety timer in case video playback is blocked or delayed
    const timer = setTimeout(() => {
      dismiss();
    }, 4800);

    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [player]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity: fadeAnim }]} pointerEvents="auto">
      <Pressable style={styles.fill} onPress={dismiss}>
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          nativeControls={false}
          contentFit="cover"
        />

        <LinearGradient
          colors={['rgba(11,11,15,0.1)', 'rgba(11,11,15,0.0)', 'rgba(11,11,15,0.88)']}
          locations={[0, 0.55, 1]}
          style={styles.gradientOverlay}
        >
          <View style={styles.titleBox}>
            <Text style={styles.brandTitle}>MeChi Haberler</Text>
            <Text style={styles.brandSubtitle}>Dünyadan Anlık Türkçe Haberler</Text>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    backgroundColor: '#0B0B0F',
  },
  fill: {
    flex: 1,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 56,
  },
  titleBox: {
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    color: COLORS.textPrimary,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(225, 48, 108, 0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  brandSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
