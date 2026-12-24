import { colors, fonts, radius, spacing } from "@/theme";
import { t } from "@i18n";
import type { TendItemType } from "@tend/domain";
import { CircleDot, Heart, type LucideIcon } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface TypeSelectorProps {
  value: TendItemType;
  onChange: (type: TendItemType) => void;
}

const OPTIONS: Array<{
  value: TendItemType;
  Icon: LucideIcon;
  ink: string;
  titleKey: "type.want" | "type.must";
  descriptionKey: "items.add.type.want.description" | "items.add.type.must.description";
}> = [
  {
    value: "want",
    Icon: Heart,
    ink: colors.want,
    titleKey: "type.want",
    descriptionKey: "items.add.type.want.description",
  },
  {
    value: "must",
    Icon: CircleDot,
    ink: colors.must,
    titleKey: "type.must",
    descriptionKey: "items.add.type.must.description",
  },
];

export function TypeSelector({ value, onChange }: TypeSelectorProps) {
  return (
    <View style={styles.container}>
      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const selected = value === option.value;
          const accent = option.value === "must" ? styles.mustOption : styles.wantOption;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[styles.option, selected ? accent : null]}
              onPress={() => onChange(option.value)}
            >
              <View style={styles.optionHeading}>
                <option.Icon size={16} strokeWidth={1.5} color={option.ink} />
                <Text style={styles.optionTitle}>{t(option.titleKey)}</Text>
              </View>
              <Text style={styles.optionDescription}>{t(option.descriptionKey)}</Text>
            </Pressable>
          );
        })}
      </View>

      {value === "must" ? (
        <Text style={styles.hintText}>{t("items.add.type.must.hint")}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  options: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  optionHeading: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  option: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    padding: spacing.md,
  },
  wantOption: {
    backgroundColor: colors.wantBg,
    borderColor: colors.wantBorder,
  },
  mustOption: {
    backgroundColor: colors.mustBg,
    borderColor: colors.mustBorder,
  },
  optionTitle: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  optionDescription: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
  hintText: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
