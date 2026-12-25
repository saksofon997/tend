import { colors, fonts, radius, spacing } from "@/theme";
import type { ActivityEntryResponse } from "@/types";
import { t } from "@i18n";
import { formatDisplayDate } from "@utils/dates";
import { EllipsisVertical, Pencil, Trash2 } from "lucide-react-native";
import type { Ref } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function activityEventSummary(event: ActivityEntryResponse) {
  return `${event.itemName}, ${formatDisplayDate(event.tendedAt)}`;
}

interface ActivityRowSummaryProps {
  event: ActivityEntryResponse;
  actionsRef: Ref<View>;
  menuOpen: boolean;
  onOpenActions: () => void;
}

export function ActivityRowSummary({
  event,
  actionsRef,
  menuOpen,
  onOpenActions,
}: ActivityRowSummaryProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.name}>{event.itemName}</Text>
        <Text style={styles.meta}>{formatDisplayDate(event.tendedAt)}</Text>
        <Text style={styles.meta}>{t(event.itemType === "must" ? "type.must" : "type.want")}</Text>
      </View>
      <Pressable
        ref={actionsRef}
        accessibilityRole="button"
        accessibilityLabel={t("activity.actionsFor", { event: activityEventSummary(event) })}
        accessibilityState={{ expanded: menuOpen }}
        onPress={onOpenActions}
        style={({ pressed }) => [styles.trigger, pressed ? styles.pressed : null]}
      >
        <EllipsisVertical size={22} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}

interface ActivityActionsMenuProps {
  event: ActivityEntryResponse;
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

export function ActivityActionsMenu({
  event,
  visible,
  onClose,
  onEdit,
  onRemove,
}: ActivityActionsMenuProps) {
  const summary = activityEventSummary(event);
  const actions = [
    { label: t("activity.editEvent"), Icon: Pencil, color: colors.text, onPress: onEdit },
    { label: t("activity.removeEvent"), Icon: Trash2, color: colors.error, onPress: onRemove },
  ];

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessible={false} style={styles.backdrop} onPress={onClose} />
        <SafeAreaView edges={["bottom"]} style={styles.sheet} accessibilityViewIsModal>
          <ScrollView contentContainerStyle={styles.sheetContent}>
            <View accessible accessibilityRole="header" style={styles.sheetHeader}>
              <Text style={styles.name}>{event.itemName}</Text>
              <Text style={styles.meta}>{formatDisplayDate(event.tendedAt)}</Text>
            </View>
            {actions.map(({ label, Icon, color, onPress }) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`${label}: ${summary}`}
                onPress={onPress}
                style={({ pressed }) => [styles.option, pressed ? styles.pressed : null]}
              >
                <Icon size={20} color={color} />
                <Text style={[styles.optionText, { color }]}>{label}</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [styles.cancel, pressed ? styles.pressed : null]}
            >
              <Text style={styles.cancelText}>{t("common.cancel")}</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.lg,
  },
  text: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 26,
  },
  meta: {
    color: colors.textMuted,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  trigger: {
    alignItems: "center",
    borderRadius: radius.md,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  pressed: {
    backgroundColor: colors.primaryMuted,
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.text,
    opacity: 0.35,
  },
  sheet: {
    backgroundColor: colors.raised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: "85%",
  },
  sheetContent: {
    gap: spacing.sm,
    padding: spacing.lg,
  },
  sheetHeader: {
    marginBottom: spacing.sm,
  },
  option: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  optionText: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: 16,
  },
  cancel: {
    alignItems: "center",
    borderRadius: radius.md,
    justifyContent: "center",
    minHeight: 48,
    paddingVertical: spacing.sm,
  },
  cancelText: {
    color: colors.primary,
    fontFamily: fonts.bodySemibold,
    fontSize: 16,
  },
});
