import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, spacing, typography } from '../theme/tokens';

type SplashScreenProps = {
  onFinish: () => void;
};

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress] = useState(() => new Animated.Value(0));
  const [logoScale] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 2200,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 0.92,
          duration: 900,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    const timer = setTimeout(onFinish, 2600);
    return () => clearTimeout(timer);
  }, [logoScale, onFinish, progress]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Animated.View style={[styles.logoWrap, { transform: [{ scale: logoScale }] }]}>
          <Image
            accessibilityLabel="AdultPulse logo"
            resizeMode="contain"
            source={require('../../assets/splash-icon.png')}
            style={styles.logo}
          />
          <Text style={styles.logoMonogram}>AP</Text>
        </Animated.View>

        <Text style={styles.name}>AdultPulse</Text>
        <Text style={styles.tagline}>Empowering Adults Through Literacy.</Text>
      </View>

      <View accessibilityLabel="Loading" style={styles.loaderTrack}>
        <Animated.View style={[styles.loaderProgress, { width: progressWidth }]} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy950,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  logoWrap: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  logo: {
    width: 156,
    height: 156,
  },
  logoMonogram: {
    position: 'absolute',
    color: colors.cyan300,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '800',
  },
  name: {
    ...typography.title,
    color: colors.white,
    letterSpacing: 0.5,
  },
  tagline: {
    ...typography.body,
    color: colors.cyan300,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  loaderTrack: {
    height: 4,
    width: '54%',
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: colors.navy800,
    marginBottom: spacing.xxl,
  },
  loaderProgress: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.cyan500,
  },
});
