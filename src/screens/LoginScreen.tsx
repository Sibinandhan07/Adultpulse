import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { colors, spacing, typography } from '../theme/tokens';

type LoginScreenProps = {
  onBack: () => void;
  onRegister: () => void;
};

export function LoginScreen({ onBack, onRegister }: LoginScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>AdultPulse</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Continue your adult learning journey.</Text>
        <View style={styles.form}>
          <AppInput
            autoCapitalize="none"
            keyboardType="email-address"
            label="Email address"
            placeholder="you@example.com"
          />
          <AppInput label="Password" placeholder="Enter your password" secureTextEntry />
          <AppButton label="Login" />
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerText}>New to AdultPulse?</Text>
          <AppButton label="Create account" onPress={onRegister} variant="secondary" />
          <AppButton label="Back" onPress={onBack} variant="secondary" />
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
  brand: {
    ...typography.heading,
    color: colors.navy900,
    marginBottom: spacing.xl,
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
    marginTop: spacing.xl,
  },
  footer: {
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  footerText: {
    ...typography.label,
    color: colors.slate700,
  },
});
