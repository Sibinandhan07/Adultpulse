import { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { registerUser } from '../services/registration';
import { colors, radii, spacing, typography } from '../theme/tokens';

type RegisterScreenProps = {
  onBack: () => void;
  onLogin: () => void;
};

type FieldErrors = Partial<
  Record<'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword', string>
>;

export function RegisterScreen({ onBack, onLogin }: RegisterScreenProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors: FieldErrors = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      nextErrors.phone = 'Enter a valid phone number.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.';
    } else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
      nextErrors.password = 'Use upper and lower case letters and a number.';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async () => {
    setFormError('');
    setSuccessMessage('');
    if (!validate()) return;

    setSubmitting(true);
    const result = await registerUser({
      fullName,
      email,
      phone,
      password,
      role: 'Adult Learner',
    });
    setSubmitting(false);

    if (result.status === 'duplicate') {
      setErrors((current) => ({
        ...current,
        email: 'This email address is already registered.',
      }));
      return;
    }
    if (result.status === 'error') {
      setFormError(result.message);
      return;
    }

    setSuccessMessage(
      result.needsEmailConfirmation
        ? 'Registration successful. Check your email to confirm your account.'
        : 'Registration successful. Your AdultPulse account is ready.',
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>AdultPulse</Text>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Start learning with tools designed for adult learners.</Text>

        {formError ? (
          <Text accessibilityLiveRegion="polite" style={styles.formError}>{formError}</Text>
        ) : null}
        {successMessage ? (
          <Text accessibilityLiveRegion="polite" style={styles.success}>{successMessage}</Text>
        ) : null}

        <View style={styles.form}>
          <AppInput
            errorText={errors.fullName}
            label="Full name"
            onChangeText={(value) => {
              setFullName(value);
              setErrors((current) => ({ ...current, fullName: undefined }));
            }}
            placeholder="Your name"
            value={fullName}
          />
          <AppInput
            autoCapitalize="none"
            errorText={errors.email}
            keyboardType="email-address"
            label="Email address"
            onChangeText={(value) => {
              setEmail(value);
              setErrors((current) => ({ ...current, email: undefined }));
            }}
            placeholder="you@example.com"
            value={email}
          />
          <AppInput
            errorText={errors.phone}
            keyboardType="phone-pad"
            label="Phone number"
            onChangeText={(value) => {
              setPhone(value);
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
            placeholder="+1 555 010 2000"
            value={phone}
          />
          <AppInput
            errorText={errors.password}
            label="Password"
            onChangeText={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="Create a password"
            secureTextEntry
            value={password}
          />
          <AppInput
            errorText={errors.confirmPassword}
            label="Confirm password"
            onChangeText={(value) => {
              setConfirmPassword(value);
              setErrors((current) => ({ ...current, confirmPassword: undefined }));
            }}
            placeholder="Repeat your password"
            secureTextEntry
            value={confirmPassword}
          />

          <AppButton
            disabled={submitting}
            label={submitting ? 'Creating account...' : 'Register'}
            onPress={handleRegister}
          />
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
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  brand: { ...typography.heading, color: colors.navy900, marginBottom: spacing.lg },
  title: { ...typography.title, color: colors.navy950 },
  subtitle: { ...typography.body, color: colors.slate500, marginTop: spacing.sm },
  form: { gap: spacing.md, marginTop: spacing.lg },
  formError: {
    ...typography.label,
    color: colors.danger,
    backgroundColor: '#FFF0F2',
    borderRadius: radii.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  success: {
    ...typography.label,
    color: colors.success,
    backgroundColor: '#EAF8F4',
    borderRadius: radii.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  footer: { gap: spacing.sm, marginTop: spacing.xl },
  footerText: { ...typography.label, color: colors.slate700 },
});
