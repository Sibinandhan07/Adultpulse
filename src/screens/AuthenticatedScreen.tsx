import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/AppButton';
import { AppRole } from '../services/auth';
import { colors, spacing, typography } from '../theme/tokens';

type AuthenticatedScreenProps = {
  role: AppRole;
  onLogout: () => void;
};

export function AuthenticatedScreen({ role, onLogout }: AuthenticatedScreenProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <Text style={styles.brand}>AdultPulse</Text>
        <Text style={styles.title}>{role} workspace</Text>
        <Text style={styles.body}>
          This protected area is available to authenticated {role.toLowerCase()} accounts.
        </Text>
        <AppButton label="Logout" onPress={onLogout} variant="secondary" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.slate50 },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  brand: { ...typography.heading, color: colors.navy900, marginBottom: spacing.xl },
  title: { ...typography.title, color: colors.navy950 },
  body: { ...typography.body, color: colors.slate500, marginVertical: spacing.lg },
});
