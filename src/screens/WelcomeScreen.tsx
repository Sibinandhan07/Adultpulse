import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { colors, spacing, typography } from '../theme/tokens';

type WelcomeScreenProps = {
  onContinue: () => void;
};

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.mark} accessibilityLabel="AdultPulse">
          <Text style={styles.markText}>AP</Text>
        </View>
        <Text style={styles.eyebrow}>WELCOME TO ADULTPULSE</Text>
        <Text style={styles.title}>Learning that moves with you.</Text>
        <Text style={styles.body}>
          Build practical literacy skills, track your progress, and learn with confidence.
        </Text>
        <View style={styles.action}>
          <AppButton label="Get started" onPress={onContinue} />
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  mark: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navy900,
    marginBottom: spacing.lg,
  },
  markText: {
    color: colors.cyan300,
    fontSize: 22,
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
  action: {
    marginTop: spacing.xl,
  },
});
