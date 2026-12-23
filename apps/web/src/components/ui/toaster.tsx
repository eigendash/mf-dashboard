"use client";

import { Toast } from "@base-ui/react/toast";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./button";

const toastManager = Toast.createToastManager();

export function showToast(options: { title: string; description?: string; type?: "error" }) {
  toastManager.add({
    ...options,
    // Errors stay until dismissed.
    timeout: options.type === "error" ? 0 : 5000,
    priority: options.type === "error" ? "high" : "low",
  });
}

function ToastList() {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className={cn(
        "flex items-start gap-3 rounded-lg border bg-card p-4 text-sm shadow-lg transition-opacity",
        "data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
        toast.type === "error" && "border-destructive",
      )}
    >
      <div className="min-w-0 flex-1">
        <Toast.Title className="font-semibold" />
        <Toast.Description className="mt-1 text-muted-foreground" />
      </div>
      <Toast.Close
        render={
          <Button variant="ghost" size="icon" className="-mt-2 -mr-2" aria-label="Dismiss">
            <X aria-hidden="true" />
          </Button>
        }
      />
    </Toast.Root>
  ));
}

export function Toaster() {
  return (
    <Toast.Provider toastManager={toastManager}>
      <Toast.Portal>
        <Toast.Viewport className="fixed right-4 bottom-4 z-60 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
          <ToastList />
        </Toast.Viewport>
      </Toast.Portal>
    </Toast.Provider>
  );
}
