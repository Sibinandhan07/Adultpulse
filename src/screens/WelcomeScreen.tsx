import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { colors, spacing, typography } from '../theme/tokens';

type WelcomeScreenProps = {
  onGetStarted: () => void;
  onLogin: () => void;
  onRegister: () => void;
};

export function WelcomeScreen({
  onGetStarted,
  onLogin,
  onRegister,
}: WelcomeScreenProps) {
  const { width } = useWindowDimensions();
  const horizontalPadding =
    width < 380 ? spacing.md : width >= 768 ? spacing.xxl : spacing.lg;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.heroIllustration} accessibilityLabel="AdultPulse learning illustration">
          <View style={[styles.orbit, styles.orbitLarge]} />
          <View style={[styles.orbit, styles.orbitSmall]} />
          <View style={styles.book}>
            <View style={styles.bookPage} />
            <View style={styles.bookCenter} />
            <Text style={styles.bookText}>A</Text>
          </View>
        </View>
        <Text style={styles.eyebrow}>WELCOME TO ADULTPULSE</Text>
        <Text style={styles.title}>Empowering every step of your learning journey.</Text>
        <Text style={styles.body}>
          AdultPulse helps adult learners and trainers build practical literacy skills,
          track progress and learn with confidence wherever they are.
        </Text>
        <View style={styles.actions}>
          <AppButton label="Get Started" onPress={onGetStarted} />
          <View style={styles.secondaryActions}>
            <View style={styles.actionHalf}>
              <AppButton label="Login" onPress={onLogin} variant="secondary" />
            </View>
            <View style={styles.actionHalf}>
              <AppButton label="Register" onPress={onRegister} variant="secondary" />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  heroIllustration: {
    width: 190,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  orbit: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 3,
  },
  orbitLarge: {
    width: 150,
    height: 150,
    borderColor: colors.cyan300,
  },
  orbitSmall: {
    width: 112,
    height: 112,
    borderColor: colors.navy800,
  },
  book: {
    width: 92,
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.navy900,
  },
  bookPage: {
    position: 'absolute',
    width: 82,
    height: 56,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  bookCenter: {
    width: 2,
    height: 56,
    backgroundColor: colors.cyan500,
  },
  bookText: {
    position: 'absolute',
    color: colors.cyan300,
    fontSize: 24,
    fontWeight: '800',
  },
  eyebrow: {
    ...typography.caption,
    color: colors.navy800,
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.navy950,
  },
  body: {
    ...typography.body,
    color: colors.slate500,
    marginTop: spacing.md,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionHalf: {
    flex: 1,
  },
});
