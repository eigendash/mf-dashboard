"use client";

import { mfUrls } from "@mf-dashboard/meta/urls";
import { ExternalLink, HelpCircle, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type {
  CrawlerRunStepDetails,
  CrawlerRunStepStatus,
  CrawlerRunTimelineItem,
} from "../../../../crawler/src/crawler-run-state";
import { withBasePath } from "../../lib/base-path";
import {
  parseCrawlerRefreshStatus,
  unavailableCrawlerRefreshStatus,
  type CrawlerRefreshStatus,
} from "../../lib/crawler-refresh-status";
import { formatDateTime, formatElapsedTime, formatTime } from "../../lib/format";
import { Button } from "../ui/button";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { IconButton } from "../ui/icon-button";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { showToast } from "../ui/toaster";
import { ThemeMenu } from "./theme-menu";

interface ActionIconsProps {
  variant: "header" | "sidebar";
  notifications?: ReactNode;
  lastScrapedAt?: string | null;
}

interface CrawlerRefreshButtonState extends CrawlerRefreshStatus {
  isPending: boolean;
}

export function ActionIcons({ variant, notifications, lastScrapedAt }: ActionIconsProps) {
  const iconSize = variant === "header" ? "h-4.5 w-4.5" : "h-5 w-5";

  if (variant === "sidebar") {
    return (
      <div className="border-t p-4 flex items-center gap-1 lg:hidden">
        <HelpButton iconSize={iconSize} />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <LastUpdatedAt lastScrapedAt={lastScrapedAt ?? null} />
      <RefreshControl iconSize={iconSize} />
      {notifications}
      <MoneyForwardButton iconSize={iconSize} />
      <ThemeMenu iconSize={iconSize} />
      <HelpButton iconSize={iconSize} className="hidden lg:block" />
    </div>
  );
}

function showRefreshError() {
  showToast({
    type: "error",
    title: "Sync did not start",
    description: "The sync service did not accept the request. Try again in a moment.",
  });
}

function RefreshControl({ iconSize }: { iconSize: string }) {
  const router = useRouter();
  const wasRunningRef = useRef(false);
  const startRefreshInFlightRef = useRef(false);
  const pendingStatusRef = useRef<CrawlerRefreshStatus | null>(null);
  const pendingWasRunningRef = useRef(false);
  const previousRunIdRef = useRef<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [state, setState] = useState<CrawlerRefreshButtonState>({
    ...unavailableCrawlerRefreshStatus,
    isPending: true,
  });

  const applyStatus = useCallback(
    (nextStatus: CrawlerRefreshStatus) => {
      setState({ ...nextStatus, isPending: false });
      if (!nextStatus.running && nextStatus.latestRun?.runStatus !== "failed") {
        setPopoverOpen(false);
      }
      if (nextStatus.available && wasRunningRef.current && !nextStatus.running) {
        router.refresh();
      }
      if (nextStatus.available) {
        wasRunningRef.current = nextStatus.running;
      }
    },
    [router],
  );

  useEffect(() => {
    const events = new EventSource(withBasePath("/api/crawler/refresh/"));

    function setUnavailable() {
      setState({ ...unavailableCrawlerRefreshStatus, isPending: false });
      setPopoverOpen(false);
      wasRunningRef.current = false;
    }

    events.onmessage = (event) => {
      try {
        const nextStatus = parseCrawlerRefreshStatus(JSON.parse(event.data) as unknown, true);
        if (startRefreshInFlightRef.current) {
          pendingStatusRef.current = nextStatus;
          pendingWasRunningRef.current ||= nextStatus.running;
          return;
        }
        applyStatus(nextStatus);
      } catch {
        setUnavailable();
      }
    };
    events.onerror = () => {
      if (startRefreshInFlightRef.current) return;
      setState({ ...unavailableCrawlerRefreshStatus, isPending: false });
      setPopoverOpen(false);
    };

    return () => {
      events.close();
    };
  }, [applyStatus]);

  async function startRefresh() {
    if (!state.available || state.isPending || startRefreshInFlightRef.current) {
      return;
    }

    const statusBeforeRefresh = state;
    startRefreshInFlightRef.current = true;
    pendingStatusRef.current = null;
    pendingWasRunningRef.current = false;
    previousRunIdRef.current = state.latestRun?.runId ?? null;
    wasRunningRef.current = true;
    setPopoverOpen(false);
    setState((prev) => ({
      ...prev,
      running: true,
      latestRun: null,
      isPending: true,
    }));

    try {
      const res = await fetch(withBasePath("/api/crawler/refresh/"), { method: "POST" });
      const body: unknown = await res.json().catch(() => null);

      if (!res.ok && res.status !== 409) {
        showRefreshError();
        setState({ ...statusBeforeRefresh, isPending: false });
        return;
      }

      const nextStatus = parseCrawlerRefreshStatus(body, true);
      const runningStatus = nextStatus.running ? nextStatus : { ...nextStatus, running: true };
      wasRunningRef.current = true;
      setState({
        ...runningStatus,
        isPending: false,
      });
    } catch {
      showRefreshError();
      setState({ ...statusBeforeRefresh, isPending: false });
    } finally {
      startRefreshInFlightRef.current = false;
      const pendingStatus = pendingStatusRef.current as CrawlerRefreshStatus | null;
      const pendingRun = pendingStatus?.latestRun;
      const isNewTerminalRun =
        pendingRun !== null &&
        pendingRun !== undefined &&
        pendingRun.runStatus !== "running" &&
        pendingRun.runId !== previousRunIdRef.current;
      const shouldApplyPendingStatus = pendingWasRunningRef.current || isNewTerminalRun;
      pendingStatusRef.current = null;
      pendingWasRunningRef.current = false;
      previousRunIdRef.current = null;
      if (pendingStatus && shouldApplyPendingStatus) {
        applyStatus(pendingStatus);
      }
    }
  }

  const isFailed = !state.running && state.latestRun?.runStatus === "failed";
  const showsTimeline = state.running || isFailed;
  const isDisabled = state.isPending || !state.available;

  function handlePopoverOpenChange(open: boolean) {
    if (!open || showsTimeline) {
      setPopoverOpen(open);
      return;
    }
    void startRefresh();
  }

  let title = state.available
    ? "Refresh financial institution data"
    : "Refresh service not connected";
  let ariaLabel = title;
  if (state.running) {
    title = state.startedAt
      ? `Show sync timeline (started ${formatDateTime(state.startedAt)})`
      : "Show sync timeline";
    ariaLabel = "Show sync timeline";
  } else if (isFailed) {
    title = "Show sync failure details";
    ariaLabel = title;
  }

  return (
    <>
      <Popover open={popoverOpen && showsTimeline} onOpenChange={handlePopoverOpenChange}>
        <PopoverTrigger>
          <IconButton
            icon={
              <span className="relative block">
                <RefreshCw
                  className={`${iconSize} ${state.running ? "animate-spin text-primary/90" : ""}`}
                />
                {isFailed && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-background"
                  />
                )}
              </span>
            }
            ariaLabel={ariaLabel}
            disabled={isDisabled}
            title={title}
          />
        </PopoverTrigger>
        <PopoverContent
          ariaLabel={isFailed ? "Sync failure details" : "Sync timeline"}
          align="end"
          className="h-[min(32rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto"
        >
          <SyncTimelinePopover state={state} onRetry={() => void startRefresh()} />
        </PopoverContent>
      </Popover>
    </>
  );
}

const stepStatusPresentation: Record<CrawlerRunStepStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "font-semibold text-warning-foreground" },
  running: { label: "Running", className: "font-semibold text-primary" },
  done: { label: "Done", className: "font-semibold text-success" },
  warning: { label: "Warning", className: "font-semibold text-warning-foreground" },
  failed: { label: "Failed", className: "font-semibold text-destructive" },
  skipped: { label: "Skipped", className: "font-semibold text-transfer" },
};

function SyncTimelinePopover({
  state,
  onRetry,
}: {
  state: CrawlerRefreshStatus;
  onRetry: () => void;
}) {
  const run = state.running && state.latestRun?.runStatus !== "running" ? null : state.latestRun;
  const failed = run?.runStatus === "failed";
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!state.running) return;

    setNow(Date.now());
    const intervalId = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(intervalId);
  }, [state.running]);

  const elapsedTime = state.startedAt
    ? formatElapsedTime(state.startedAt, run?.finishedAt ?? null, now)
    : null;

  return (
    <>
      {failed && <h2 className="font-semibold">Sync failed</h2>}
      <div
        className={`${failed ? "mt-1" : ""} flex items-center justify-between gap-4 text-sm text-muted-foreground`}
      >
        <p className="ml-auto tabular-nums">
          {state.startedAt ? `Started ${formatTime(state.startedAt)}` : "Latest sync status."}
          {elapsedTime && ` (${elapsedTime})`}
        </p>
      </div>

      <div className="mt-5 space-y-5 text-sm">
        <section aria-label="Timeline">
          {run && run.timeline.length > 0 ? (
            <TimelineList
              items={run.timeline}
              currentTimelineItemId={run.current?.timelineItemId ?? null}
            />
          ) : (
            <p className="mt-2 text-muted-foreground">No timeline yet.</p>
          )}
        </section>

        {run?.runStatus === "failed" && (
          <div className="flex justify-end border-t pt-4">
            <Button onClick={onRetry}>Refresh again</Button>
          </div>
        )}
      </div>
    </>
  );
}

function TimelineList({
  items,
  currentTimelineItemId,
}: {
  items: CrawlerRunTimelineItem[];
  currentTimelineItemId: string | null;
}) {
  return (
    <ol className="mt-2 space-y-2">
      {[...items].reverse().map((item) => (
        <TimelineListItem
          key={item.id}
          item={item}
          isCurrent={item.id === currentTimelineItemId}
          hideStatus={item.status === "running" && item.id !== currentTimelineItemId}
        />
      ))}
    </ol>
  );
}

function TimelineListItem({
  item,
  isCurrent = false,
  hideStatus = false,
}: {
  item: CrawlerRunTimelineItem;
  isCurrent?: boolean;
  hideStatus?: boolean;
}) {
  const detail = formatStepMetadata(item);
  const status = stepStatusPresentation[item.status];

  return (
    <li className={`min-w-0 rounded-md border p-3 ${isCurrent ? "bg-muted/40" : ""}`}>
      <div className="flex min-w-0 items-start justify-between gap-3">
        <span className="min-w-0 break-words font-medium">{item.label}</span>
        {!hideStatus && (
          <span className={`shrink-0 text-xs ${status.className}`}>{status.label}</span>
        )}
      </div>
      {detail && <p className="mt-1 break-words text-muted-foreground">{detail}</p>}
      {item.reason && <p className="mt-1 break-words text-destructive">{item.reason.message}</p>}
    </li>
  );
}

function formatStepMetadata(item: CrawlerRunStepDetails): string | null {
  switch (item.metadata?.kind) {
    case "group":
      return item.metadata.groupName;
    case "month":
      return item.metadata.month;
    case "refresh": {
      const accounts = item.metadata.incompleteAccounts.join(", ");
      return accounts
        ? `${item.metadata.remainingAccounts} remaining: ${accounts}`
        : `${item.metadata.remainingAccounts} remaining`;
    }
    default:
      return null;
  }
}

interface LastUpdatedAtProps {
  lastScrapedAt: string | null;
}

function LastUpdatedAt({ lastScrapedAt }: LastUpdatedAtProps) {
  const formattedLastScrapedAt = lastScrapedAt ? formatDateTime(lastScrapedAt) : null;

  if (!formattedLastScrapedAt) {
    return null;
  }

  return (
    <time
      className="mr-1 hidden shrink-0 whitespace-nowrap text-xs text-muted-foreground sm:block"
      dateTime={lastScrapedAt ?? undefined}
    >
      Synced {formattedLastScrapedAt}
    </time>
  );
}

function HelpButton({ iconSize, className }: { iconSize: string; className?: string }) {
  return (
    <Dialog>
      <DialogTrigger className={className}>
        <IconButton icon={<HelpCircle className={iconSize} />} ariaLabel="Help" />
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <DialogTitle>About MoneyForward Me Dashboard</DialogTitle>
          <IconButton
            icon={
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.3c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .3Z" />
              </svg>
            }
            href="https://github.com/hiroppy/mf-dashboard"
            ariaLabel="GitHub repository"
            isExternal
          />
        </div>
        <DialogDescription asChild>
          <div className="mt-2 text-sm text-muted-foreground space-y-4">
            <p>A dashboard that automates and visualizes MoneyForward Me.</p>
            <div>
              <h3 className="font-semibold mb-2 text-foreground">Features</h3>
              <ul className="list-disc list-inside space-y-2 text-sm">
                <li>
                  <span className="font-medium text-foreground">
                    Bulk refresh of financial institutions
                  </span>
                  <span className="block ml-5 mt-1">
                    Automatically runs "Bulk refresh" for your registered financial institutions on
                    a schedule.
                  </span>
                </li>
                <li>
                  <span className="font-medium text-foreground">Visualize all your data</span>
                  <span className="block ml-5 mt-1">
                    View your assets, cash flow, portfolio, and other MoneyForward Me data on the
                    dashboard.
                  </span>
                </li>
                <li>
                  <span className="font-medium text-foreground">Slack notifications</span>
                  <span className="block ml-5 mt-1">
                    Automatically post day-over-day changes to Slack.
                  </span>
                </li>
                <li>
                  <span className="font-medium text-foreground">
                    Auto-categorize uncategorized transactions
                  </span>
                  <span className="block ml-5 mt-1">
                    Automatically categorize uncategorized transactions with fixed rules and
                    optional LLM inference.
                  </span>
                </li>
                <li>
                  <span className="font-medium text-foreground">Custom processing (Hooks)</span>
                  <span className="block ml-5 mt-1">Run your own scripts during scraping.</span>
                </li>
                <li>
                  <span className="font-medium text-foreground">AI assistant</span>
                  <span className="block ml-5 mt-1">
                    Query your household, asset, and investment data in natural language within the
                    web app.
                  </span>
                </li>
              </ul>
            </div>
            <div className="pt-2 border-t">
              <a
                href="https://github.com/hiroppy/mf-dashboard/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:underline"
              >
                Report bugs / request features
              </a>
            </div>
          </div>
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}

function MoneyForwardButton({ iconSize }: { iconSize: string }) {
  return (
    <IconButton
      icon={<ExternalLink className={iconSize} />}
      href={mfUrls.home}
      ariaLabel="Open Money Forward"
      title="Open Money Forward"
      isExternal
    />
  );
}
