import { type TranslationKey, useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import type { TendItemType } from "@tend/domain";
import { CircleDot, Heart, type LucideIcon } from "lucide-react";

interface TypeSelectorProps {
  value: TendItemType;
  onChange: (type: TendItemType) => void;
}

const OPTIONS: Array<{
  value: TendItemType;
  Icon: LucideIcon;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
  accent: string;
  iconColor: string;
}> = [
  {
    value: "want",
    Icon: Heart,
    titleKey: "type.want",
    descriptionKey: "items.add.type.want.description",
    accent: "border-[var(--tend-type-want-border)] bg-[var(--tend-type-want-bg)]",
    iconColor: "text-[var(--tend-type-want)]",
  },
  {
    value: "must",
    Icon: CircleDot,
    titleKey: "type.must",
    descriptionKey: "items.add.type.must.description",
    accent: "border-[var(--tend-type-must-border)] bg-[var(--tend-type-must-bg)]",
    iconColor: "text-[var(--tend-type-must)]",
  },
];

export function TypeSelector({ value, onChange }: TypeSelectorProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {OPTIONS.map(({ value: option, Icon, titleKey, descriptionKey, accent, iconColor }) => {
          const selected = value === option;

          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option)}
              className={cn(
                "flex flex-col items-start rounded-[var(--tend-radius-md)] border p-3 text-left transition-colors duration-[var(--tend-duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-4",
                selected ? accent : "border-border hover:bg-[var(--tend-bg-raised)]",
              )}
            >
              <span className="flex items-center gap-2 font-medium">
                <Icon className={cn("size-4", iconColor)} strokeWidth={1.5} aria-hidden />
                {t(titleKey)}
              </span>
              <span className="mt-1 block text-pretty text-sm text-muted-foreground">
                {t(descriptionKey)}
              </span>
            </button>
          );
        })}
      </div>

      {value === "must" ? (
        <p className="text-sm text-muted-foreground">{t("items.add.type.must.hint")}</p>
      ) : null}
    </div>
  );
}
