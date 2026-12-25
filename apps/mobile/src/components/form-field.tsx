import { colors, fonts, radius, spacing } from "@/theme";
import { ErrorReveal } from "@components/error-reveal";
import type { ReactNode, Ref } from "react";
import { StyleSheet, Text, View } from "react-native";

interface FormFieldProps {
  label: string;
  helper?: string;
  error?: string;
  fieldRef?: Ref<View>;
  required?: boolean;
  counter?: { length: number; max: number };
  children: ReactNode;
}

export function FormField({
  label,
  helper,
  error,
  fieldRef,
  required,
  counter,
  children,
}: FormFieldProps) {
  const counterAtMax = counter ? counter.length >= counter.max : false;

  return (
    <View ref={fieldRef} collapsable={false} style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.fieldRequired}> *</Text> : null}
      </Text>
      {helper ? <Text style={styles.fieldHelper}>{helper}</Text> : null}
      <View>
        {children}
        {counter ? (
          <View style={[styles.counterRow, error ? styles.counterRowWithError : null]}>
            {error ? (
              <Text accessibilityRole="alert" style={[styles.fieldError, styles.fieldErrorInRow]}>
                {error}
              </Text>
            ) : null}
            <Text
              style={[styles.fieldCounter, counterAtMax ? styles.fieldCounterAtMax : null]}
              accessibilityLabel={`${counter.length} of ${counter.max} characters`}
            >
              {counter.length}/{counter.max}
            </Text>
          </View>
        ) : (
          <ErrorReveal message={error}>
            {(message) => (
              <Text accessibilityRole="alert" style={[styles.fieldError, styles.fieldErrorAlone]}>
                {message}
              </Text>
            )}
          </ErrorReveal>
        )}
      </View>
    </View>
  );
}

export const formInputStyles = StyleSheet.create({
  input: {
    backgroundColor: colors.card,
    borderColor: colors.borderSubtle,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  inputInvalid: {
    borderColor: colors.error,
  },
});

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    color: colors.text,
    fontFamily: fonts.bodySemibold,
    fontSize: 14,
  },
  fieldHelper: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 13,
  },
  fieldRequired: {
    color: colors.textMuted,
    fontFamily: fonts.bodySemibold,
  },
  counterRow: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: spacing.sm,
    minHeight: 18,
  },
  counterRowWithError: {
    justifyContent: "space-between",
  },
  fieldError: {
    color: colors.error,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
  },
  fieldErrorInRow: {
    flex: 1,
    marginRight: spacing.sm,
  },
  fieldErrorAlone: {
    paddingTop: spacing.sm,
  },
  fieldCounter: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
  },
  fieldCounterAtMax: {
    color: colors.error,
  },
});
