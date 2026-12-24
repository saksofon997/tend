import type { LifeArea } from "@tend/domain";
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
} from "lucide-react";

/** Keep in sync with apps/mobile/src/components/life-area-icon.tsx. */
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
