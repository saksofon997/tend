import { Chip } from "@/components/ui/chip";
import { lifeAreaIcon } from "@/lib/design/life-area-icons";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import type { LifeArea } from "@tend/domain";

interface LifeAreaChipProps {
  area: LifeArea | "all" | "none";
  selected?: boolean;
  onClick?: () => void;
}

export function LifeAreaChip({ area, selected, onClick }: LifeAreaChipProps) {
  const { t } = useI18n();

  if (area === "all" || area === "none") {
    return (
      <Chip selected={selected} onClick={onClick}>
        {t(area === "none" ? "common.none" : "common.all")}
      </Chip>
    );
  }

  return (
    <Chip icon={lifeAreaIcon(area)} selected={selected} onClick={onClick}>
      {t(LIFE_AREA_TRANSLATION_KEYS[area])}
    </Chip>
  );
}
