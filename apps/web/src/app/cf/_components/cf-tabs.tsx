"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../../components/ui/tabs";

/** Keeps the selected tab in the URL. */
export function CFTabs({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const handleChange = (tab: string) => {
    // Read the live URL: table filters are written to it without a navigation.
    const params = new URLSearchParams(window.location.search);
    if (tab === "transactions") params.set("tab", tab);
    else params.delete("tab");
    const query = params.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}` as Route, { scroll: false });
  };

  return (
    <Tabs
      value={searchParams.get("tab") === "transactions" ? "transactions" : "summary"}
      onValueChange={(value) => handleChange(String(value))}
    >
      {children}
    </Tabs>
  );
}

export function CFTabSelector() {
  return (
    <TabsList aria-label="View">
      <TabsTrigger value="summary">Summary</TabsTrigger>
      <TabsTrigger value="transactions">Transactions</TabsTrigger>
    </TabsList>
  );
}

interface CFTabContentProps {
  summaryContent: ReactNode;
  transactionsContent: ReactNode;
}

export function CFTabContent({ summaryContent, transactionsContent }: CFTabContentProps) {
  return (
    <>
      <TabsContent value="summary">{summaryContent}</TabsContent>
      <TabsContent value="transactions">{transactionsContent}</TabsContent>
    </>
  );
}
