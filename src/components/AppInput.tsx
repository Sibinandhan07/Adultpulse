import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme/tokens';

type AppInputProps = TextInputProps & {
  label: string;
  helperText?: string;
  errorText?: string;
  passwordToggle?: boolean;
};

export function AppInput({
  label,
  helperText,
  errorText,
  passwordToggle = false,
  onFocus,
  onBlur,
  secureTextEntry,
  ...textInputProps
}: AppInputProps) {
  const [focused, setFocused] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPasswordField = passwordToggle || secureTextEntry;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View>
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
          secureTextEntry={isPasswordField ? !passwordVisible : secureTextEntry}
          style={[
            styles.input,
            passwordToggle && styles.inputWithToggle,
            focused && styles.focused,
            Boolean(errorText) && styles.invalid,
          ]}
        />
        {passwordToggle ? (
          <Pressable
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            onPress={() => setPasswordVisible((visible) => !visible)}
            style={styles.toggle}
          >
            <Text style={styles.toggleText}>{passwordVisible ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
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
  inputWithToggle: {
    paddingRight: 64,
  },
  toggle: {
    position: 'absolute',
    right: spacing.md,
    top: 16,
  },
  toggleText: {
    ...typography.caption,
    color: colors.navy800,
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
