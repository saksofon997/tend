"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { useI18n } from "@/lib/i18n/client";
import { ChevronDown, User } from "lucide-react";
import { useRouter } from "next/navigation";

interface UserMenuProps {
  onOpenChange?: (open: boolean) => void;
}

export function UserMenu({ onOpenChange }: UserMenuProps) {
  const router = useRouter();
  const { locale, setLocale, t } = useI18n();
  const { signOut, signingOut } = useSignOut();

  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1 px-2"
          aria-label={t("account.menu")}
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
          {t("language.label")}
        </DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(value) => setLocale(value === "sr" ? "sr" : "en")}
        >
          <DropdownMenuRadioItem value="en">{t("language.english")}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="sr">{t("language.serbian")}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => router.push("/settings")}>
          {t("settings.open")}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={signingOut} onSelect={() => void signOut()}>
          {signingOut ? t("settings.signingOut") : t("settings.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
