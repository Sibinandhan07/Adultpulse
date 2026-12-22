import { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, ViewProps } from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';

type AppCardProps = PropsWithChildren<ViewProps & {
  title?: string;
}>;

export function AppCard({ children, title, style, ...viewProps }: AppCardProps) {
  return (
    <View {...viewProps} style={[styles.card, style]}>
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.slate100,
    backgroundColor: colors.white,
    padding: spacing.lg,
    shadowColor: colors.navy950,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  title: {
    marginBottom: spacing.md,
    color: colors.navy900,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
});
