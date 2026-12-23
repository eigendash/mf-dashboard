import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BANK_FORECAST_ANCHOR_CHANGE_EVENT } from "./bank-cashflow-forecast-anchor";
import type { BankCashFlowForecastView } from "./bank-cashflow-forecast-data";
import { BankCashFlowForecastClient } from "./bank-cashflow-forecast.client";

const routerRefreshMock = vi.hoisted(() => vi.fn<() => void>());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: routerRefreshMock }) }));

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  routerRefreshMock.mockReset();
});

const forecast: BankCashFlowForecastView = {
  accountId: 1,
  accountName: "銀行 A",
  currentBalance: 100_000,
  forecastBoundaryDate: "2026-08-03",
  monthStartDate: "2026-08-01",
  forecastEndDate: "2026-08-31",
  openingBalance: 100_000,
  forecastEndBalance: 90_000,
  days: [
    {
      date: "2026-08-20",
      closingBalance: 90_000,
      events: [
        {
          id: "forecast-1",
          accountId: 1,
          date: "2026-08-20",
          amount: 10_000,
          direction: "expense",
          status: "forecast",
          description: "家賃",
          classification: "rent",
          recurringIdentity: "rent",
          evidence: {
            occurrenceCount: 3,
            dateRange: { from: "2026-05-20", to: "2026-07-20" },
            amountRange: { min: 10_000, max: 10_000 },
          },
          balanceAfter: 90_000,
        },
      ],
    },
  ],
};

describe("BankCashFlowForecastClient", () => {
  it("最新残高がなくても銀行口座の手入力予定を管理できる", () => {
    render(
      <BankCashFlowForecastClient
        forecasts={[]}
        accounts={[{ id: 1, name: "銀行 A" }]}
        manualEventMinDate="2026-08-10"
      />,
    );

    expect(screen.getByText("Manual scheduled transactions")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("button", { name: "Add event" })).toBeTruthy();
    expect(
      screen.getByText(
        "The latest account balance required for the balance forecast is not available.",
      ),
    ).toBeTruthy();
  });

  it("入出金の変動がない口座も表示する", () => {
    render(
      <BankCashFlowForecastClient
        forecasts={[
          {
            ...forecast,
            accountId: 2,
            accountName: "銀行 B",
            days: [],
            forecastEndBalance: forecast.currentBalance,
          },
          {
            ...forecast,
            accountId: 3,
            accountName: "銀行 C",
            currentBalance: 200_000,
            days: [],
            forecastEndBalance: 200_000,
          },
          forecast,
        ]}
      />,
    );

    expect(screen.getAllByText("銀行 A").length).toBeGreaterThan(0);
    expect(screen.getAllByText("銀行 B").length).toBeGreaterThan(0);
    expect(screen.getAllByText("As of Aug 3 (0 events)")).toHaveLength(2);
    expect(
      screen
        .getAllByRole("button", { name: /Open transaction details for/ })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(["Open transaction details for 銀行 A"]);
    expect(
      screen.queryByRole("button", { name: "Open transaction details for 銀行 B" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Open transaction details for 銀行 C" }),
    ).toBeNull();
  });

  it("スマホでも口座名と残高を横並びにする", () => {
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    const header = screen
      .getByRole("button", { name: "Open transaction details for 銀行 A" })
      .querySelector(".justify-between");
    expect(header?.className).toContain("justify-between");
    expect(header?.className).not.toContain("flex-col");
    const card = screen.getByRole("button", { name: "Open transaction details for 銀行 A" });
    expect(card.className).toContain("cursor-pointer");
    expect(screen.getByText("As of Aug 3 (1 events)")).toBeTruthy();
    expect(screen.queryByText(/Transaction details \(/)).toBeNull();
  });

  it("残高と詳細期間を今月末の予測として表示する", () => {
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    expect(screen.getByText("Projected end-of-month balance")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    expect(screen.getByText("Actuals and forecast from Aug 1 through Aug 31")).toBeTruthy();
  });

  it("実績・予測の意味と今月予測の限界を説明する", () => {
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    expect(screen.queryByRole("heading", { name: "How to read this view" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "How to read this view" }));

    expect(screen.getByRole("heading", { name: "How to read this view" })).toBeTruthy();
    expect(
      screen.getByText("Deposits and withdrawals already retrieved from Money Forward."),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Date and amount are estimated from past recurring deposits and withdrawals/,
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Needs review")).toBeNull();
    expect(screen.getByText("Actual").className).not.toBe(screen.getByText("Scheduled").className);
    expect(screen.getByText("Balance-based")).toBeTruthy();
    expect(screen.getByText("Future deposits and withdrawals you have registered.")).toBeTruthy();
    expect(
      screen.getByText(
        /Shows actuals and forecast through the end of this month.*Manual entries for future months are reflected/,
      ),
    ).toBeTruthy();
  });

  it("詳細ボタンで日付別の入出金と取引後残高をダイアログに表示する", () => {
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    const trigger = screen.getByRole("button", { name: "Open transaction details for 銀行 A" });
    expect(screen.queryByText("家賃")).toBeNull();

    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "銀行 A transaction details" });
    expect(dialog.className).toContain("max-h-[calc(100dvh-2rem)]");
    expect(dialog.className).toContain("max-w-4xl");
    expect(dialog.className).toContain("overflow-hidden");
    expect(within(dialog).getByText("Current balance")).toBeTruthy();
    expect(within(dialog).getByText("Projected end-of-month balance")).toBeTruthy();
    const dialogHeader = within(dialog).getByRole("heading", {
      name: "銀行 A transaction details",
    }).parentElement?.parentElement;
    expect(dialogHeader?.className).toContain("grid-cols-[minmax(0,1fr)_auto]");
    expect(dialogHeader?.className).toContain("sm:grid-cols-[minmax(0,1fr)_auto_auto]");
    expect(within(dialog).getByText("Current balance").parentElement?.className).toContain(
      "row-start-2",
    );
    expect(within(dialog).getByRole("button", { name: "Close details" })).toBeTruthy();
    expect(screen.getByText("家賃").closest("div.overflow-y-auto")).toBeTruthy();
    expect(screen.getByText("家賃")).toBeTruthy();
    expect(screen.getByText(/Closing balance:/).textContent).toContain("¥90,000");
    expect(screen.queryByText(/Post-transaction balance:/)).toBeNull();
    expect(screen.getByText(/3 past/).textContent).toContain("¥10,000");
    const amount = screen.getByText("-¥10,000");
    expect(amount.className).toContain("text-balance-negative");
    expect(amount.parentElement?.className).toContain("text-right");
    expect(amount.closest("li")?.className).toContain("grid-cols-[minmax(0,1fr)_auto]");

    fireEvent.click(within(dialog).getByRole("button", { name: "Close details" }));
    expect(screen.queryByRole("dialog", { name: "銀行 A transaction details" })).toBeNull();
  });

  it("隔月候補の推定根拠に周期を表示する", () => {
    const recurringEvent = forecast.days[0]!.events[0]!;
    render(
      <BankCashFlowForecastClient
        forecasts={[
          {
            ...forecast,
            days: [
              {
                ...forecast.days[0]!,
                events: [
                  {
                    ...recurringEvent,
                    classification: "other",
                    recurrenceIntervalMonths: 2,
                  },
                ],
              },
            ],
          },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    expect(
      screen.getByText(/3 past bimonthly recurring deposit\/withdrawal occurrences/),
    ).toBeTruthy();
  });

  it("口座アンカーから対応する予想ダイアログを開く", async () => {
    window.history.replaceState(null, "", "/cf#bank-forecast-account-1");
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    expect(document.querySelector("#bank-forecast-account-1")).toBeTruthy();
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "銀行 A transaction details" })).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
    expect(window.location.hash).toBe("");

    window.history.replaceState(null, "", "/cf#bank-forecast-account-1");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "銀行 A transaction details" })).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Close details" }));

    window.history.replaceState(null, "", "/cf#bank-forecast-account-1");
    window.dispatchEvent(new Event(BANK_FORECAST_ANCHOR_CHANGE_EVENT));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "銀行 A transaction details" })).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Close details" }));
  });

  it("入出金がない口座もアンカーから予想ダイアログを開く", async () => {
    window.history.replaceState(null, "", "/cf#bank-forecast-account-1");
    render(
      <BankCashFlowForecastClient
        forecasts={[{ ...forecast, days: [], forecastEndBalance: forecast.currentBalance }]}
      />,
    );

    const dialog = await screen.findByRole("dialog", { name: "銀行 A transaction details" });
    expect(within(dialog).getByText("No transactions to display.")).toBeTruthy();
  });

  it("開いたダイアログで最後の入出金がなくなっても空状態を表示し続ける", () => {
    const { rerender } = render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    expect(screen.getByRole("dialog", { name: "銀行 A transaction details" })).toBeTruthy();

    rerender(
      <BankCashFlowForecastClient
        forecasts={[{ ...forecast, days: [], forecastEndBalance: forecast.currentBalance }]}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "銀行 A transaction details" });
    expect(within(dialog).getByText("No transactions to display.")).toBeTruthy();
    expect(screen.getByText("As of Aug 3 (0 events)")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Close details" }));
    expect(screen.queryByRole("dialog", { name: "銀行 A transaction details" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Open transaction details for 銀行 A" }),
    ).toBeNull();
  });

  it("Money Forwardの引き落とし予定額を根拠として表示する", () => {
    const confirmedForecast = structuredClone(forecast);
    confirmedForecast.days[0]!.events[0]!.amountSource = "scheduled_withdrawal";
    render(<BankCashFlowForecastClient forecasts={[confirmedForecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));

    expect(screen.getByText(/Scheduled withdrawal amount from Money Forward/)).toBeTruthy();
    expect(screen.getByText("Scheduled")).toBeTruthy();
  });

  it("定期予測をUIから却下する", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null));
    render(<BankCashFlowForecastClient forecasts={[forecast]} groupId="group-a" />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude from forecast" }));
    expect(screen.getByText("Are you sure you want to exclude this forecast?")).toBeTruthy();
    expect(
      screen.getByText(
        /If a transaction with the same name is detected again, it will automatically return to the forecast/,
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Exclude" }));

    await waitFor(() => expect(routerRefreshMock).toHaveBeenCalledOnce());
    expect(screen.queryByRole("group", { name: "Confirm forecast exclusion" })).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/bank-forecast/dismiss",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          accountId: 1,
          direction: "expense",
          recurringIdentity: "rent",
          dismissedThroughDate: "2026-07-20",
          groupId: "group-a",
        }),
      }),
    );
  });

  it("base path配下のAPIへ予測除外を送信する", async () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", "/dashboard");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null));
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude from forecast" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith(
      "/dashboard/api/bank-forecast/dismiss",
      expect.any(Object),
    );
  });

  it("確認をキャンセルした場合は除外しない", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude from forecast" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("group", { name: "Confirm forecast exclusion" })).toBeNull();
    expect(screen.getByRole("button", { name: "Exclude from forecast" })).toBeTruthy();
  });

  it("通信失敗時は予測除外エラーを表示する", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("network error"));
    render(<BankCashFlowForecastClient forecasts={[forecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude from forecast" }));
    fireEvent.click(screen.getByRole("button", { name: "Exclude" }));

    expect(await screen.findByText("Could not exclude the forecast.")).toBeTruthy();
    expect(routerRefreshMock).not.toHaveBeenCalled();
  });

  it("書き込み不可のデモでは除外操作を表示しない", () => {
    render(<BankCashFlowForecastClient forecasts={[forecast]} allowForecastChanges={false} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));

    expect(screen.queryByRole("button", { name: "Exclude from forecast" })).toBeNull();
  });

  it("カード利用残高を参考にした予測へラベルを表示する", () => {
    const liabilityForecast = structuredClone(forecast);
    liabilityForecast.days[0]!.events[0]!.amountSource = "liability";
    render(<BankCashFlowForecastClient forecasts={[liabilityForecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));

    expect(screen.getByText(/Based on the card balance in Money Forward/)).toBeTruthy();
    expect(screen.getByText("Balance-based")).toBeTruthy();
  });

  it("根拠が1日の場合は日付を範囲表記しない", () => {
    const singleDateForecast = structuredClone(forecast);
    singleDateForecast.days[0]!.events[0]!.evidence = {
      occurrenceCount: 1,
      dateRange: { from: "2026-07-25", to: "2026-07-25" },
      amountRange: { min: 300_000, max: 300_000 },
    };
    render(<BankCashFlowForecastClient forecasts={[singleDateForecast]} />);

    fireEvent.click(screen.getByRole("button", { name: "Open transaction details for 銀行 A" }));

    expect(screen.getByText(/1 past .*occurrences? \(Jul 25, ¥300,000\)/)).toBeTruthy();
    expect(screen.queryByText(/Jul 25 - Jul 25/)).toBeNull();
  });
});
