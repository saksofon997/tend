import { todayDateInputValue } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import { useFocusReturn } from "@hooks/useFocusReturn";
import { t } from "@i18n";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { formatDisplayDate } from "@utils/dates";
import { dateValueText, pickerTriggerAccessibility } from "@utils/pickerAccessibility";
import { Calendar } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

interface DatePickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  maxDate?: string;
  invalid?: boolean;
  accessibilityLabel?: string;
  placeholder?: string;
}

function parseDateInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDateInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function DatePickerField({
  value,
  onChange,
  maxDate,
  invalid = false,
  accessibilityLabel = t("items.add.lastTended.label"),
  placeholder,
}: DatePickerFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const { ref: triggerRef, returnFocus } = useFocusReturn();
  const maximumDate = useMemo(
    () => (maxDate ? parseDateInput(maxDate) : parseDateInput(todayDateInputValue())),
    [maxDate],
  );
  const selectedDate = useMemo(() => parseDateInput(value || todayDateInputValue()), [value]);

  useEffect(() => {
    if (!value) {
      setShowPicker(false);
    }
  }, [value]);

  function handleChange(event: DateTimePickerEvent, nextDate?: Date) {
    if (Platform.OS === "android") {
      setShowPicker(false);
      returnFocus();
    }

    if (event.type === "dismissed" || !nextDate) {
      return;
    }

    onChange(formatDateInput(nextDate));
  }

  return (
    <View>
      <Pressable
        ref={triggerRef}
        {...pickerTriggerAccessibility(
          accessibilityLabel,
          dateValueText(value, placeholder),
          showPicker,
        )}
        style={[styles.trigger, invalid ? styles.triggerInvalid : null]}
        onPress={() => setShowPicker((open) => !open)}
      >
        <Calendar size={18} color={colors.textMuted} />
        <Text
          style={[styles.triggerText, !value && placeholder ? styles.triggerPlaceholder : null]}
        >
          {value
            ? formatDisplayDate(value)
            : (placeholder ?? formatDisplayDate(todayDateInputValue()))}
        </Text>
      </Pressable>

      {showPicker ? (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          maximumDate={maximumDate}
          onChange={handleChange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignItems: "center",
    ...dewSoft,
    borderRadius: radius.md,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  triggerText: {
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
  },
  triggerPlaceholder: {
    color: colors.textMuted,
  },
  triggerInvalid: {
    borderColor: colors.error,
  },
});
