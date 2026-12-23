"use client";

import { Menu } from "@base-ui/react/menu";
import { Check, Palette } from "lucide-react";
import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, getTheme, setTheme, subscribeToTheme, THEMES } from "../../lib/theme";

export function ThemeMenu({ iconSize = "h-4.5 w-4.5" }: { iconSize?: string }) {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, () => DEFAULT_THEME);

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Theme"
        title="Theme"
        className="cursor-pointer rounded-lg p-2 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Palette className={iconSize} aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-50">
          <Menu.Popup className="w-48 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.RadioGroup value={theme} onValueChange={setTheme} aria-label="Theme">
              {THEMES.map(({ id, label, swatch }) => (
                <Menu.RadioItem
                  key={id}
                  value={id}
                  className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm outline-none data-[highlighted]:bg-accent"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-10 shrink-0 overflow-hidden rounded border"
                  >
                    {swatch.map((color) => (
                      <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="flex-1">{label}</span>
                  <Menu.RadioItemIndicator>
                    <Check className="size-4" aria-hidden="true" />
                  </Menu.RadioItemIndicator>
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
