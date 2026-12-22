import { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppCard } from '../components/AppCard';
import { AppInput } from '../components/AppInput';
import { colors, spacing, typography } from '../theme/tokens';

export function DesignSystemScreen() {
  const { width } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const compact = width < 380;
  const horizontalPadding = compact ? spacing.md : width >= 768 ? spacing.xxl : spacing.lg;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>ADULTPULSE LEARNING</Text>
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Continue building practical skills at your pace.</Text>
        </View>

        <AppCard title="Learner sign-in">
          <View style={styles.form}>
            <AppInput
              keyboardType="email-address"
              label="Email address"
              onChangeText={setEmail}
              placeholder="learner@example.com"
              value={email}
              autoCapitalize="none"
              helperText="Use the email associated with your learning account."
            />
            <AppInput
              label="Password"
              placeholder="Enter your password"
              secureTextEntry
            />
            <AppButton label="Continue learning" />
            <AppButton label="Create an account" variant="secondary" />
          </View>
        </AppCard>

        <View style={[styles.cardGrid, width >= 768 && styles.cardGridWide]}>
          <AppCard style={width >= 768 ? styles.wideCard : undefined} title="This week">
            <Text style={styles.metric}>2h 35m</Text>
            <Text style={styles.cardText}>Learning time completed</Text>
          </AppCard>
          <AppCard style={width >= 768 ? styles.wideCard : undefined} title="Next session">
            <Text style={styles.metric}>Tuesday</Text>
            <Text style={styles.cardText}>Communication essentials</Text>
          </AppCard>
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
  scrollContent: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  eyebrow: {
    ...typography.caption,
    color: colors.navy800,
    letterSpacing: 1.4,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.navy950,
  },
  subtitle: {
    ...typography.body,
    color: colors.slate500,
    marginTop: spacing.sm,
  },
  form: {
    gap: spacing.md,
  },
  cardGrid: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  cardGridWide: {
    flexDirection: 'row',
  },
  wideCard: {
    flex: 1,
  },
  metric: {
    ...typography.heading,
    color: colors.navy900,
  },
  cardText: {
    ...typography.body,
    color: colors.slate500,
    marginTop: spacing.xs,
  },
});
