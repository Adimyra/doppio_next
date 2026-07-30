"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useAdminItems } from "@/lib/admin";

/** Type-ahead book picker — search the catalog by name or code and
 *  pick from the matches, instead of typing a raw item code. When a
 *  CSV row's code wasn't found in the catalog, `hint` shows it so the
 *  admin can search for the right book instead. */
export function ItemPicker({
  selected,
  onSelect,
  hint,
}: {
  selected: { code: string; name: string } | null;
  onSelect: (item: { code: string; name: string } | null) => void;
  hint?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { items, isLoading } = useAdminItems(
    open && query.trim().length > 0,
    query.trim(),
    0,
    8
  );

  if (selected) {
    return (
      <div className="flex h-9 items-center justify-between gap-2 rounded-lg border border-input bg-primary/5 px-2.5 text-sm">
        <span className="truncate font-medium">{selected.name}</span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs text-muted-foreground">
            {selected.code}
          </span>
          <button
            type="button"
            aria-label="Clear selected item"
            onClick={() => onSelect(null)}
            className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={hint ? `"${hint}" not found — search instead...` : "Search book by name or code..."}
        className={hint ? "border-destructive pl-8" : "pl-8"}
      />
      {open && query.trim() ? (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border bg-popover shadow-md">
          {items.length ? (
            items.map((it) => (
              <button
                type="button"
                key={it.item_code}
                // onMouseDown so it fires before the input's onBlur closes us
                onMouseDown={() => {
                  onSelect({ code: it.item_code, name: it.item_name });
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
              >
                <span className="truncate">{it.item_name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {it.item_code}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              {isLoading ? "Searching..." : "No matching books."}
            </p>
          )}
        </div>
      ) : null}
      {hint ? (
        <p className="mt-1 text-xs text-destructive">
          Book code &quot;{hint}&quot; wasn&apos;t found in the catalog —
          search and pick the right one, or remove this row.
        </p>
      ) : null}
    </div>
  );
}
