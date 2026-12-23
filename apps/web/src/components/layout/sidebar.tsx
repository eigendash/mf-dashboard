"use client";

import {
  LayoutDashboard,
  TrendingUp,
  PiggyBank,
  ReceiptText,
  Target,
  Landmark,
  Calculator,
  Lightbulb,
  X,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  buildGroupPath,
  extractGroupIdFromPath,
  isNavItemActive,
  type KnownPath,
} from "../../lib/url";
import { cn } from "../../lib/utils";
import { IconButton } from "../ui/icon-button";
import { ActionIcons } from "./action-icons";
import { useSidebar } from "./sidebar-context";

interface NavItem {
  title: string;
  path: "" | KnownPath;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  {
    title: "Dashboard",
    path: "",
    icon: LayoutDashboard,
  },
  {
    title: "Cash Flow",
    path: "cf",
    icon: TrendingUp,
  },
  // Backed by a local-only database that the static demo never has.
  ...(process.env.NEXT_PUBLIC_STATIC_DEMO_BUILD === "true"
    ? []
    : [{ title: "True Cash Flow", path: "true-cf" as const, icon: ReceiptText }]),
  {
    title: "Budget",
    path: "budget",
    icon: Target,
  },
  {
    title: "Assets",
    path: "bs",
    icon: PiggyBank,
  },
  {
    title: "Insights",
    path: "insights",
    icon: Lightbulb,
  },
  {
    title: "Linked Services",
    path: "accounts",
    icon: Landmark,
  },
  {
    title: "Simulator",
    path: "simulator",
    icon: Calculator,
  },
];

export function Sidebar() {
  const { isOpen, close } = useSidebar();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed left-0 top-14 z-30 hidden h-[calc(100dvh-3.5rem)] w-60 border-r bg-card lg:block">
        <NavContent />
      </aside>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden animate-[fadeIn_0.2s_ease-out]"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Mobile Sidebar */}
      {isOpen && (
        <aside className="fixed left-0 top-0 z-50 h-dvh w-72 bg-card shadow-2xl lg:hidden animate-[slideIn_0.25s_ease-out] flex flex-col">
          <div className="flex h-14 items-center justify-between border-b px-4 shrink-0">
            <span className="font-semibold text-foreground">Menu</span>
            <IconButton
              icon={<X className="h-5 w-5" />}
              onClick={close}
              ariaLabel="Close menu"
              className="-mr-2"
            />
          </div>
          <div className="flex-1 min-h-0">
            <NavContent onItemClick={close} />
          </div>
        </aside>
      )}
    </>
  );
}

interface NavContentProps {
  onItemClick?: () => void;
}

function NavContent({ onItemClick }: NavContentProps) {
  const pathname = usePathname();
  const groupId = extractGroupIdFromPath(pathname);

  return (
    <div className="flex flex-col h-full">
      <nav aria-label="Main" className="space-y-1 p-3 flex-1">
        {navItems.map((item) => {
          const href = buildGroupPath(groupId, item.path);
          const isActive = isNavItemActive(pathname, item.path, groupId);
          return (
            <Link
              key={item.path}
              href={href as Route}
              onClick={onItemClick}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-foreground/8 text-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
              scroll
            >
              <item.icon className="size-4" aria-hidden="true" />
              {item.title}
            </Link>
          );
        })}
      </nav>
      <ActionIcons variant="sidebar" />
    </div>
  );
}
