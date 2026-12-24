import { colors, radius } from "@/theme";
import type { LifeArea, TendStatus } from "@tend/domain";
import {
  Baby,
  Car,
  CookingPot,
  Feather,
  FileText,
  Flower2,
  Hammer,
  HeartPulse,
  House,
  type LucideIcon,
  MessageCircleHeart,
  PawPrint,
  Sprout,
  TreePine,
  Wallet,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";

/** Keep in sync with apps/web/lib/design/life-area-icons.ts. */
const LIFE_AREA_ICONS: Record<LifeArea, LucideIcon> = {
  finance: Wallet,
  food_kitchen: CookingPot,
  health: HeartPulse,
  home_maintenance: Hammer,
  household: House,
  kids_family: Baby,
  life_admin: FileText,
  outdoor: TreePine,
  personal: Feather,
  pets: PawPrint,
  relationships: MessageCircleHeart,
  self_care: Flower2,
  vehicle: Car,
};

export function lifeAreaIcon(area: LifeArea | null | undefined): LucideIcon {
  return area ? LIFE_AREA_ICONS[area] : Sprout;
}

const STATUS_TILE: Record<TendStatus, { backgroundColor: string; ink: string }> = {
  fresh: { backgroundColor: colors.freshBg, ink: colors.fresh },
  getting_stale: { backgroundColor: colors.staleBg, ink: colors.stale },
  needs_attention: { backgroundColor: colors.attentionBg, ink: colors.attention },
};

/** Decorative: the area and status are always written out nearby. */
export function LifeAreaTile({
  area,
  status,
  raised = false,
}: { area: LifeArea | null; status: TendStatus; raised?: boolean }) {
  const Icon = lifeAreaIcon(area);
  const { backgroundColor, ink } = STATUS_TILE[status];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { backgroundColor: raised ? colors.raised : backgroundColor }]}
    >
      <Icon key={status} size={20} strokeWidth={1.5} color={ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    borderColor: colors.borderSubtle,
    borderRadius: radius.round,
    borderWidth: 1,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
});
