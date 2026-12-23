"use client";

import { Menu } from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { withBasePath } from "../../lib/base-path";
import { buildGroupPath, extractGroupIdFromPath } from "../../lib/url";
import { IconButton } from "../ui/icon-button";
import { ActionIcons } from "./action-icons";
import { GroupSelectorDisplay, groupSelectorContainerClassName } from "./group-selector-display";
import { GroupSelectorClient, type Group } from "./group-selector.client";
import { useSidebar } from "./sidebar-context";

interface HeaderProps {
  groups: Group[];
  defaultGroupId: string | null;
  notifications?: ReactNode;
}

export function Header({ groups, defaultGroupId, notifications }: HeaderProps) {
  const { toggle } = useSidebar();
  const pathname = usePathname();
  const urlGroupId = extractGroupIdFromPath(pathname);
  const selectedGroup =
    groups.find((group) => group.id === urlGroupId) ??
    groups.find((group) => group.id === defaultGroupId) ??
    null;

  let groupSelector: ReactNode = null;
  if (groups.length > 1 && defaultGroupId) {
    groupSelector = <GroupSelectorClient groups={groups} defaultGroupId={defaultGroupId} />;
  } else if (selectedGroup) {
    groupSelector = (
      <div className={groupSelectorContainerClassName}>
        <GroupSelectorDisplay name={selectedGroup.name} />
      </div>
    );
  }

  return (
    <header className="fixed top-0 z-50 w-full border-b bg-card text-foreground">
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        <div className="flex items-center min-w-0 gap-2">
          <IconButton
            icon={<Menu className="h-5 w-5" />}
            onClick={toggle}
            ariaLabel="Open menu"
            className="lg:hidden shrink-0"
          />
          <Link
            href={buildGroupPath(urlGroupId, "") as Route}
            className="hidden shrink-0 rounded-md lg:block"
          >
            <Image
              src={withBasePath("/logo.png")}
              alt="Go to dashboard"
              width={758}
              height={708}
              className="h-auto w-8"
            />
          </Link>
          <div className="flex flex-col gap-0.5">{groupSelector}</div>
        </div>
        <ActionIcons
          variant="header"
          notifications={notifications}
          lastScrapedAt={selectedGroup?.lastScrapedAt ?? null}
        />
      </div>
    </header>
  );
}
