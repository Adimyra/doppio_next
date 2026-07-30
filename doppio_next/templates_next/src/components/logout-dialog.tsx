"use client";

import { useState } from "react";
import { useFrappeAuth } from "frappe-react-sdk";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";

/** Confirm-before-logout modal, shared by the public navbar and the
 *  Admin Panel. On confirm it ends the Frappe session and then does a
 *  full page load to /login — a client-side route change isn't enough,
 *  since cached session state (avatar, admin access, SWR data) would
 *  survive it and the UI could still look logged in. */
export function LogoutConfirmDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { logout } = useFrappeAuth();
  const { lang, t } = useI18n();
  const [busy, setBusy] = useState(false);

  async function onConfirm() {
    setBusy(true);
    try {
      await logout();
    } catch {
      // session may already be expired server-side — the hard
      // redirect below still resets the client either way
    }
    // full reload so nothing of the session survives in memory
    window.location.href = `/gbs/${lang}/login`;
  }

  return (
    <Dialog open={open} onOpenChange={busy ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LogOut className="size-4" />
            {t("logout.title")}
          </DialogTitle>
          <DialogDescription>{t("logout.text")}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            {t("common.cancel")}
          </Button>
          <Button type="button" disabled={busy} onClick={onConfirm}>
            {busy ? t("logout.busy") : t("nav.logout")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
