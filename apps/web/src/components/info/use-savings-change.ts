"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { withBasePath } from "../../lib/base-path";
import type { SavingsConfig } from "../../lib/savings";
import { showToast } from "../ui/toaster";

export type SavingsSections = Partial<Omit<SavingsConfig, "version" | "revision">>;

export function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Saves part of the savings file and reloads the page's data. */
export function useSavingsChange(revision: number) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function save(change: SavingsSections, message: string, onSaved?: () => void) {
    setError(null);
    startTransition(async () => {
      const response = await fetch(withBasePath("/api/savings"), {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ revision, ...change }),
      }).catch(() => null);

      if (!response?.ok) {
        setError(
          response?.status === 409
            ? "Your savings were changed in another window. Reload the page and try again."
            : "Could not save. Your changes are still here.",
        );
        return;
      }
      startTransition(() => {
        onSaved?.();
        router.refresh();
      });
      showToast({ title: message });
    });
  }

  return { save, isPending, error, clearError: () => setError(null) };
}
