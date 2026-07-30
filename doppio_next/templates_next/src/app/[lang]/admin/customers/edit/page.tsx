"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useFrappePostCall } from "frappe-react-sdk";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { Link, useLangRouter } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminCustomer,
  useAdminCustomerGroups,
  useAdminTerritories,
} from "@/lib/admin";

export default function AdminCustomerEditPage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
      <AdminCustomerEditContent />
    </Suspense>
  );
}

function AdminCustomerEditContent() {
  const params = useSearchParams();
  const name = params.get("name");
  const router = useLangRouter();
  const { customer, isLoading } = useAdminCustomer(name);
  const groups = useAdminCustomerGroups(true);
  const territories = useAdminTerritories(true);
  const { call: updateCustomer } = useFrappePostCall(
    "gitabook_next.website_api.admin_update_customer"
  );

  const [form, setForm] = useState({
    customer_name: "",
    customer_group: "",
    territory: "",
    mobile_no: "",
    email_id: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setForm({
        customer_name: customer.customer_name || "",
        customer_group: customer.customer_group || "",
        territory: customer.territory || "",
        mobile_no: customer.mobile_no || "",
        email_id: customer.email_id || "",
      });
    }
  }, [customer]);

  function set(field: keyof typeof form) {
    return (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name) return;
    setSaving(true);
    try {
      await updateCustomer({ name, customer: form });
      toast.success("Customer updated");
      router.push("/admin/customers");
    } catch {
      toast.error("Could not save the customer");
    } finally {
      setSaving(false);
    }
  }

  if (!name) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        No customer specified.
      </div>
    );
  }
  if (isLoading || !customer) return <Skeleton className="h-72 rounded-xl" />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/admin/customers">
          <ArrowLeft className="size-4" />
          Back to customers
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit customer</h1>
        <p className="text-muted-foreground">{name}</p>
      </div>

      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="cust-name" className="mb-1.5 text-sm">
                Name *
              </Label>
              <Input
                id="cust-name"
                value={form.customer_name}
                onChange={set("customer_name")}
                required
              />
            </div>
            <div>
              <Label htmlFor="cust-group" className="mb-1.5 text-sm">
                Customer group
              </Label>
              <select
                id="cust-group"
                value={form.customer_group}
                onChange={set("customer_group")}
                className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {groups.map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="cust-territory" className="mb-1.5 text-sm">
                Territory
              </Label>
              <select
                id="cust-territory"
                value={form.territory}
                onChange={set("territory")}
                className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {territories.map((t) => (
                  <option key={t.name} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="cust-mobile" className="mb-1.5 text-sm">
                Mobile
              </Label>
              <Input
                id="cust-mobile"
                value={form.mobile_no}
                onChange={set("mobile_no")}
              />
            </div>
            <div>
              <Label htmlFor="cust-email" className="mb-1.5 text-sm">
                Email
              </Label>
              <Input
                id="cust-email"
                type="email"
                value={form.email_id}
                onChange={set("email_id")}
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </Button>
              <Button asChild variant="ghost">
                <Link href="/admin/customers">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
