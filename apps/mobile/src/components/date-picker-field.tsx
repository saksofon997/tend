import { todayDateInputValue } from "@/constants";
import { colors, dewSoft, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { formatDisplayDate } from "@utils/dates";
import { Calendar, X } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

interface DatePickerFieldProps {
  value: string;
  onChange: (value: string) => void;
  maxDate?: string;
  invalid?: boolean;
  accessibilityLabel?: string;
  placeholder?: string;
  allowEmpty?: boolean;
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
  allowEmpty = false,
}: DatePickerFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const maximumDate = useMemo(
    () => (maxDate ? parseDateInput(maxDate) : parseDateInput(todayDateInputValue())),
    [maxDate],
  );
  const displayedDate = value
    ? formatDisplayDate(value)
    : (placeholder ?? formatDisplayDate(todayDateInputValue()));
  const clearable = allowEmpty && Boolean(value);
  const selectedDate = useMemo(() => parseDateInput(value || todayDateInputValue()), [value]);

  useEffect(() => {
    if (!value) {
      setShowPicker(false);
    }
  }, [value]);

  function handleChange(event: DateTimePickerEvent, nextDate?: Date) {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    if (event.type === "dismissed" || !nextDate) {
      return;
    }

    onChange(formatDateInput(nextDate));
  }

  return (
    <View>
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityValue={{ text: displayedDate }}
          style={[
            styles.trigger,
            clearable ? styles.triggerClearable : null,
            invalid ? styles.triggerInvalid : null,
          ]}
          onPress={() => setShowPicker((open) => !open)}
        >
          <Calendar size={18} color={colors.textMuted} />
          <Text
            style={[styles.triggerText, !value && placeholder ? styles.triggerPlaceholder : null]}
          >
            {displayedDate}
          </Text>
        </Pressable>
        {clearable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("activity.search.clearDate")}
            style={styles.clear}
            onPress={() => onChange("")}
          >
            <X size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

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
  triggerClearable: {
    paddingRight: 48,
  },
  clear: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    top: 0,
    width: 48,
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
