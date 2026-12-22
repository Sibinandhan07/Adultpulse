import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { colors, spacing, typography } from '../theme/tokens';

type RegisterScreenProps = {
  onBack: () => void;
  onLogin: () => void;
};

export function RegisterScreen({ onBack, onLogin }: RegisterScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>AdultPulse</Text>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Start learning with tools designed for adult learners.</Text>
        <View style={styles.form}>
          <AppInput label="Full name" placeholder="Your name" />
          <AppInput
            autoCapitalize="none"
            keyboardType="email-address"
            label="Email address"
            placeholder="you@example.com"
          />
          <AppInput label="Password" placeholder="Create a password" secureTextEntry />
          <AppButton label="Register" />
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <AppButton label="Login" onPress={onLogin} variant="secondary" />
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
