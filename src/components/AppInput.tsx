import { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme/tokens';

type AppInputProps = TextInputProps & {
  label: string;
  helperText?: string;
  errorText?: string;
};

export function AppInput({
  label,
  helperText,
  errorText,
  onFocus,
  onBlur,
  ...textInputProps
}: AppInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...textInputProps}
        accessibilityLabel={label}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        placeholderTextColor={colors.slate500}
        style={[
          styles.input,
          focused && styles.focused,
          Boolean(errorText) && styles.invalid,
        ]}
      />
      {Boolean(errorText) ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {errorText}
        </Text>
      ) : helperText ? (
        <Text style={styles.helper}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.navy900,
  },
  input: {
    minHeight: 52,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.slate300,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
    color: colors.navy950,
    fontSize: typography.body.fontSize,
  },
  focused: {
    borderColor: colors.cyan500,
    borderWidth: 2,
  },
  invalid: {
    borderColor: colors.danger,
  },
  helper: {
    ...typography.caption,
    color: colors.slate500,
  },
  error: {
    ...typography.caption,
    color: colors.danger,
  },
});
