"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useFrappeAuth, useFrappePostCall } from "frappe-react-sdk";
import { BellRing, Loader2, Phone } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useSessionUser, useWebsiteSettings } from "@/lib/website-settings";

/** 10 local digits from any way people type a number — strips the
 *  country code (+91 / 91) and a leading 0 before trimming. */
function localDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("91") && digits.length > 10) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length > 10) digits = digits.slice(1);
  return digits.slice(0, 10);
}

/**
 * Asks logged-in users without a mobile number (e.g. Google sign-ins)
 * to share one — for order updates, offers and events. Controlled by
 * AdiWebstore Settings → Mobile Number Prompt (on/off + re-ask
 * interval). Never shows again once a number is saved.
 */
export function MobileNumberPrompt() {
  const { currentUser } = useFrappeAuth();
  const { sessionUser, refresh } = useSessionUser();
  const ws = useWebsiteSettings();
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState("");
  const [saving, setSaving] = useState(false);
  const { call: updateProfile } = useFrappePostCall(
    "gitabook_next.website_api.update_my_profile"
  );

  const pathname = usePathname() ?? "";
  // a customer-facing nag — stay out of the Admin Panel
  const inAdmin = /^\/(en|hi)\/admin(\/|$)/.test(pathname);
  const enabled = ws?.ask_mobile_number !== 0 && !inAdmin;
  const intervalMs = Math.max(1, ws?.ask_mobile_interval || 1) * 60_000;
  const missingNumber =
    enabled &&
    !!currentUser &&
    !!sessionUser &&
    !sessionUser.mobile_no &&
    !sessionUser.phone;

  // initial ask + re-check on the configured interval while missing
  useEffect(() => {
    if (!missingNumber) {
      setOpen(false);
      return;
    }
    setOpen(true);
    const timer = setInterval(() => setOpen(true), intervalMs);
    return () => clearInterval(timer);
  }, [missingNumber, intervalMs]);

  if (!missingNumber) return null;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // +91 is fixed — the user types just the 10-digit number
    const digits = localDigits(mobile);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      toast.error("Please enter a valid 10-digit mobile number");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ mobile_no: `+91${digits}` });
      toast.success("Thank you! Number saved 🙏");
      refresh(); // sessionUser now has the number → never asks again
      setOpen(false);
    } catch {
      toast.error("Could not save the number, please try again");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && setOpen(false)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
            <BellRing className="size-5 text-primary" />
          </span>
          <DialogTitle className="text-center">
            जुड़े रहिए हमारे साथ
          </DialogTitle>
          <DialogDescription className="text-center">
            Share your mobile number so we can reach you about your
            orders, special offers and upcoming events.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="mt-2 space-y-3">
          {/* +91 fixed prefix — only the 10 digits are typed */}
          <div className="flex items-center overflow-hidden rounded-md border shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
            <span className="flex h-10 shrink-0 items-center gap-1.5 border-r bg-muted/60 px-3 text-sm font-medium text-foreground/80">
              <Phone className="size-4 text-muted-foreground" />
              +91
            </span>
            <Input
              type="tel"
              inputMode="numeric"
              autoFocus
              maxLength={10}
              placeholder="98XXXXXXXX"
              value={mobile}
              onChange={(e) => setMobile(localDigits(e.target.value))}
              className="h-10 rounded-none border-0 shadow-none tracking-wide focus-visible:ring-0"
            />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save my number"
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-muted-foreground"
            onClick={() => setOpen(false)}
          >
            Skip for now
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
