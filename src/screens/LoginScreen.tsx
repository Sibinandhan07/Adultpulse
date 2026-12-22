import { useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { AppRole, loginUser, requestPasswordReset } from '../services/auth';
import { colors, spacing, typography } from '../theme/tokens';

type LoginScreenProps = {
  onBack: () => void;
  onRegister: () => void;
  onAuthenticated: (role: AppRole, profileError?: string) => void;
};

export function LoginScreen({
  onBack,
  onRegister,
  onAuthenticated,
}: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Enter a valid email address.');
      valid = false;
    } else {
      setEmailError('');
    }
    if (!password) {
      setPasswordError('Enter your password.');
      valid = false;
    } else {
      setPasswordError('');
    }
    return valid;
  };

  const handleLogin = async () => {
    setFormError('');
    setNotice('');
    if (!validate()) return;
    setSubmitting(true);
    const result = await loginUser(email, password);
    setSubmitting(false);
    if (result.status === 'error') {
      setFormError(result.message);
      return;
    }
    onAuthenticated(result.role, result.profileError);
  };

  const handleForgotPassword = async () => {
    setFormError('');
    setNotice('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Enter your email to reset your password.');
      return;
    }
    const result = await requestPasswordReset(email);
    if (result.status === 'error') {
      setFormError(result.message);
      return;
    }
    setNotice('Password reset instructions have been sent to your email.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>AdultPulse</Text>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Continue your adult learning journey.</Text>
        {formError ? <Text accessibilityLiveRegion="polite" style={styles.error}>{formError}</Text> : null}
        {notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{notice}</Text> : null}
        <View style={styles.form}>
          <AppInput
            autoCapitalize="none"
            errorText={emailError}
            keyboardType="email-address"
            label="Email address"
            onChangeText={(value) => {
              setEmail(value);
              setEmailError('');
            }}
            placeholder="you@example.com"
            value={email}
          />
          <AppInput
            errorText={passwordError}
            label="Password"
            onChangeText={(value) => {
              setPassword(value);
              setPasswordError('');
            }}
            passwordToggle
            placeholder="Enter your password"
            secureTextEntry
            value={password}
          />
          <AppButton
            disabled={submitting}
            label={submitting ? 'Logging in...' : 'Login'}
            onPress={handleLogin}
          />
          <AppButton
            label="Forgot password?"
            onPress={handleForgotPassword}
            variant="secondary"
          />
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
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  brand: { ...typography.heading, color: colors.navy900, marginBottom: spacing.xl },
  title: { ...typography.title, color: colors.navy950 },
  subtitle: { ...typography.body, color: colors.slate500, marginTop: spacing.sm },
  form: { gap: spacing.md, marginTop: spacing.xl },
  footer: { gap: spacing.sm, marginTop: spacing.xl },
  footerText: { ...typography.label, color: colors.slate700 },
  error: {
    ...typography.label,
    color: colors.danger,
    backgroundColor: '#FFF0F2',
    padding: spacing.md,
    marginTop: spacing.md,
  },
  notice: {
    ...typography.label,
    color: colors.success,
    backgroundColor: '#EAF8F4',
    padding: spacing.md,
    marginTop: spacing.md,
  },
});
