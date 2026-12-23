import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotificationPopover } from "./notification-popover";

afterEach(cleanup);

describe("NotificationPopover", () => {
  it("shows low balance alerts in a separate section from refresh status", () => {
    const onNavigate = vi.fn<() => void>();
    render(
      <NotificationPopover
        errorAccounts={[{ id: 1, mfId: "account-1", name: "銀行 A", status: "error" }]}
        updatingAccounts={[]}
        balanceAlerts={[{ accountId: 2, accountName: "銀行 B", forecastBalance: -60_000 }]}
        onNavigate={onNavigate}
      />,
    );

    const balanceSection = screen.getByRole("region", { name: "Low balance alerts" });
    const statusSection = screen.getByRole("region", { name: "Refresh status" });
    expect(balanceSection.parentElement?.className).toContain("max-h-[calc(100dvh-6rem)]");
    expect(balanceSection.parentElement?.className).toContain("overflow-y-auto");
    expect(within(balanceSection).getByText("銀行 B")).toBeTruthy();
    expect(balanceSection.textContent).toContain("Forecast balance-¥60,000");
    expect(within(balanceSection).getByText("-¥60,000").className).toContain(
      "text-balance-negative",
    );
    expect(within(balanceSection).getByRole("link").getAttribute("href")).toBe(
      "/cf#bank-forecast-account-2",
    );
    expect(within(statusSection).getByText("銀行 A")).toBeTruthy();
    const alertLink = within(balanceSection).getByRole("link");
    alertLink.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(alertLink);
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it("shows notifications with only low balance alerts", () => {
    render(
      <NotificationPopover
        errorAccounts={[]}
        updatingAccounts={[]}
        balanceAlerts={[{ accountId: 2, accountName: "銀行 B", forecastBalance: 100_000 }]}
      />,
    );

    expect(screen.getByRole("region", { name: "Low balance alerts" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Refresh status" })).toBeNull();
    expect(screen.queryByText("No notifications")).toBeNull();
  });

  it("notifies when a refresh status account is selected", () => {
    const onNavigate = vi.fn<() => void>();
    render(
      <NotificationPopover
        errorAccounts={[{ id: 1, mfId: "account-1", name: "銀行 A", status: "error" }]}
        updatingAccounts={[{ id: 2, mfId: "account-2", name: "カード A", status: "updating" }]}
        balanceAlerts={[]}
        onNavigate={onNavigate}
      />,
    );

    for (const link of screen.getAllByRole("link")) {
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link);
    }

    expect(onNavigate).toHaveBeenCalledTimes(2);
  });

  it("shows the empty state when there are no notifications", () => {
    render(<NotificationPopover errorAccounts={[]} updatingAccounts={[]} balanceAlerts={[]} />);

    expect(screen.getByText("No notifications")).toBeTruthy();
  });
});
