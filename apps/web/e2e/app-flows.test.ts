import { expect, type Page, test } from "@playwright/test";

async function expectHeading(page: Page, name: string | RegExp) {
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

function normalizePathname(pathname: string) {
  return pathname === "/" ? pathname : pathname.replace(/\/$/, "");
}

async function expectLocation(page: Page, pathname: string, search = "") {
  await expect.poll(() => normalizePathname(new URL(page.url()).pathname)).toBe(pathname);
  await expect.poll(() => new URL(page.url()).search).toBe(search);
}

async function navigateFromMenu(page: Page, name: string) {
  const menuButton = page.getByRole("button", { name: "Open menu" });

  if (await menuButton.isVisible()) {
    await menuButton.click();
  }

  await page.getByRole("link", { name, exact: true }).click();
}

test.describe("App flows", () => {
  test("renders primary chart pages without release warnings", async ({ page }) => {
    const releaseWarnings: string[] = [];
    const warningPatterns = [
      "metadataBase property in metadata export is not set",
      "of chart should be greater than 0",
      "has either width or height modified, but not the other",
    ];

    page.on("console", (message) => {
      if (
        message.type() === "warning" &&
        warningPatterns.some((pattern) => message.text().includes(pattern))
      ) {
        releaseWarnings.push(message.text());
      }
    });

    const chartPages = [
      { path: "/", heading: "Dashboard" },
      { path: "/cf", heading: "Cash Flow" },
      { path: "/bs", heading: "Assets" },
      { path: "/insights", heading: "Insights" },
      { path: "/simulator", heading: "Simulator" },
    ];

    for (const { path, heading } of chartPages) {
      await page.goto(path);
      await expectHeading(page, heading);
    }

    expect(releaseWarnings).toEqual([]);
  });

  test("shows the monthly bank cash flow forecast on default and group cash-flow pages", async ({
    page,
  }) => {
    for (const path of ["/cf", "/demo_group_002/cf"]) {
      await test.step(`Inspect bank cash flow forecast at ${path}`, async () => {
        await page.goto(path);
        await expectHeading(page, "Cash Flow");

        await expect(page.getByText(/^[A-Z][a-z]+ Forecast by Bank$/)).toBeVisible();
        await expect(page.getByText("Current balance").first()).toBeVisible();
        await expect(page.getByText("Projected end-of-month balance").first()).toBeVisible();
        await expect(page.getByRole("combobox", { name: "Select month" })).toHaveCount(0);

        const details = page.getByRole("button", {
          name: "Open transaction details for SMBC Bank",
        });
        await expect(page.getByRole("dialog")).toHaveCount(0);

        await details.click();

        const dialog = page.getByRole("dialog", { name: "SMBC Bank transaction details" });
        await expect(dialog.getByText("給与振込")).toBeVisible();
        await expect(dialog.getByText("Forecast").first()).toBeVisible();
        await expect(dialog.getByText(/Closing balance:/).first()).toBeVisible();
        await dialog.getByRole("button", { name: "Close details" }).click();

        await page
          .getByRole("button", { name: "Open transaction details for Rakuten Bank" })
          .click();
        const actualDialog = page.getByRole("dialog", { name: "Rakuten Bank transaction details" });
        await expect(actualDialog.getByText("Actual").first()).toBeVisible();
        await actualDialog.getByRole("button", { name: "Close details" }).click();
      });
    }

    await test.step("Exclude banks outside the selected group", async () => {
      await page.goto("/demo_group_001/cf");
      await expectHeading(page, "Cash Flow");
      await expect(page.getByText(/^[A-Z][a-z]+ Forecast by Bank$/)).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Open transaction details for SMBC Bank" }),
      ).toHaveCount(0);
    });
  });

  test("navigates between primary pages from the sidebar", async ({ page }) => {
    // This scenario compiles and visits six routes. WebKit on CI can exceed
    // Playwright's 30-second default while the Next.js dev server warms up.
    test.setTimeout(60_000);

    await page.goto("/");
    await expectHeading(page, "Dashboard");

    const destinations = [
      { link: "Cash Flow", path: "/cf", heading: "Cash Flow" },
      { link: "Assets", path: "/bs", heading: "Assets" },
      { link: "Insights", path: "/insights", heading: "Insights" },
      { link: "Linked Services", path: "/accounts", heading: "Linked Services" },
      { link: "Simulator", path: "/simulator", heading: "Simulator" },
      { link: "Dashboard", path: "/", heading: "Dashboard" },
    ] as const;

    for (const { link, path, heading } of destinations) {
      await test.step(`Navigate to ${heading}`, async () => {
        await navigateFromMenu(page, link);
        await expectLocation(page, path);
        await expectHeading(page, heading);
      });
    }
  });

  test("keeps navigation in the selected group context", async ({ page }) => {
    // This scenario performs multiple client-side route transitions and select
    // animations, which can exceed the default timeout on mobile WebKit in CI.
    test.setTimeout(60_000);

    await page.goto("/cf");
    await expectHeading(page, "Cash Flow");

    await page.getByRole("combobox", { name: "Select group" }).click();
    await page.getByRole("option", { name: "Investments" }).click();

    await expectLocation(page, "/demo_group_001/cf");
    await expectHeading(page, "Cash Flow");
    await expect(page.getByRole("combobox", { name: "Select group" })).toContainText("Investments");

    const destinations = [
      { link: "Assets", path: "/demo_group_001/bs", heading: "Assets" },
      {
        link: "Insights",
        path: "/demo_group_001/insights",
        heading: "Financial Insights",
      },
      {
        link: "Linked Services",
        path: "/demo_group_001/accounts",
        heading: "Linked Services",
      },
      {
        link: "Simulator",
        path: "/demo_group_001/simulator",
        heading: "Simulator",
      },
      {
        link: "Dashboard",
        path: "/demo_group_001",
        heading: "Dashboard",
      },
      { link: "Cash Flow", path: "/demo_group_001/cf", heading: "Cash Flow" },
    ] as const;

    for (const { link, path, heading } of destinations) {
      await test.step(`Keep group context while navigating to ${heading}`, async () => {
        await navigateFromMenu(page, link);
        await expectLocation(page, path);
        await expectHeading(page, heading);
      });
    }

    await page.getByRole("combobox", { name: "Select group" }).click();
    await page.getByRole("option", { name: /^All accounts/ }).click();

    await expectLocation(page, "/cf");
    await expectHeading(page, "Cash Flow");
  });

  test("uses cash-flow tabs and monthly navigation", async ({ page }) => {
    await page.goto("/cf");
    await expectHeading(page, "Cash Flow");
    await expect(page.getByText("Total Income").first()).toBeVisible();

    await page.getByRole("tab", { name: "Transactions" }).click();
    await expectLocation(page, "/cf", "?tab=transactions");
    await expect(page.getByText("Transactions").first()).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Search transactions" })).toBeVisible();

    await page.getByRole("tab", { name: "Summary" }).click();
    await expectLocation(page, "/cf");

    // Older years start closed.
    await page.getByRole("button", { name: /^2025/ }).click();
    await page.locator('a[href="/cf/2025-12/"]').click();
    await expectLocation(page, "/cf/2025-12");
    await expectHeading(page, "Cash Flow - Dec 2025");
    await expect(page.getByRole("combobox", { name: "Select month" })).toContainText("Dec 2025");

    await page.getByRole("link", { name: "Previous month" }).click();
    await expectLocation(page, "/cf/2025-11");
    await expectHeading(page, "Cash Flow - Nov 2025");
  });

  test("keeps transaction filters in the address", async ({ page }) => {
    await page.goto("/cf/2025-12/?type=expense&q=food");
    const search = page.getByRole("textbox", { name: "Search transactions" });
    await expect(search).toHaveValue("food");
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(search).toHaveValue("");
    await expectLocation(page, "/cf/2025-12");
  });

  test("moves between months on the savings page", async ({ page }) => {
    await page.goto("/savings");
    await expectHeading(page, /^Savings - /);
    await expect(page.getByRole("list", { name: "Goals" })).toContainText("Emergency fund");
    await expect(page.getByText("In the bank now")).toBeVisible();
    await page.getByRole("link", { name: "Next month" }).click();
    await expect(page).toHaveURL(/\/savings\/\d{4}-\d{2}\/$/);
    await expectHeading(page, /^Savings - /);

    const missing = await page.goto("/savings/1990-01");
    expect(missing?.status()).toBe(404);
  });

  test("opens the transactions behind a budget line", async ({ page }) => {
    await page.goto("/budget/2025-12");
    await expectHeading(page, "Budget - Dec 2025");
    await page.getByRole("button", { name: "Groceries details" }).click();
    await page.locator('a[href*="category="]').first().click();
    await expectHeading(page, "Cash Flow - Dec 2025");
    await expect(page.getByRole("button", { name: /^Remove .* filter/ }).first()).toBeVisible();
  });

  test("shows a budget category over a year and filters it by month", async ({ page }) => {
    await page.goto("/budget/2025-12");
    await page.getByRole("link", { name: "Groceries, all 2025 transactions" }).first().click();
    await expectLocation(page, "/budget/category/groceries/2025");
    await expectHeading(page, "Groceries - 2025");

    const month = page.getByRole("button", { name: /^Dec 2025, / });
    await month.click();
    await expect(month).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Show all months" }).click();
    await expect(month).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("combobox", { name: "Select budget category" }).click();
    await page.getByRole("option", { name: "Transport" }).click();
    await expectLocation(page, "/budget/category/transport/2025");
    await page.getByRole("link", { name: "Back to Budget" }).click();
    await expectHeading(page, /^Budget - /);

    const missing = await page.goto("/budget/category/missing/2025");
    expect(missing?.status()).toBe(404);
  });

  test("disables monthly navigation at the available date boundaries", async ({ page }) => {
    await page.goto("/cf/2025-02");
    await expectHeading(page, "Cash Flow - Feb 2025");
    await expect(page.getByRole("link", { name: "Previous month" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Next month" })).toBeVisible();

    await page.goto("/cf");
    const monthHrefs = await page.locator('a[href^="/cf/"]').evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href"))
        .filter((href): href is string => href !== null && /^\/cf\/\d{4}-\d{2}\/$/.test(href))
        .sort(),
    );
    const latestMonthHref = monthHrefs.at(-1);
    if (!latestMonthHref) {
      throw new Error("Expected at least one monthly cash-flow link");
    }

    await page.goto(latestMonthHref);
    await expect(page.getByRole("link", { name: "Next month" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Previous month" })).toBeVisible();
  });

  test("opens account details from the accounts overview", async ({ page }) => {
    await page.goto("/accounts");
    await expectHeading(page, "Linked Services");
    await expect(page.getByText("OK:")).toBeVisible();
    await expect(page.getByText("Errors: 1")).toBeVisible();

    await page.getByRole("link", { name: /^SMBC Bank / }).click();
    await expectLocation(page, "/accounts/demo_000001");
    await expectHeading(page, "SMBC Bank");
    await expect(page.getByRole("main").getByText("Savings").first()).toBeVisible();
    await expect(page.getByText("Transactions").first()).toBeVisible();

    await page.goto("/accounts");
    await page.getByRole("link", { name: /^SMBC Card \(NL\)/ }).click();
    await expectLocation(page, "/accounts/demo_000007");
    await expectHeading(page, "SMBC Card (NL)");
    await expect(page.getByText("金融機関のメンテナンス中")).toBeVisible();
  });

  test("opens account details without leaving the selected group", async ({ page }) => {
    await page.goto("/demo_group_001/accounts");
    await expectHeading(page, "Linked Services");

    await page.getByRole("link", { name: /^SBI Securities Automatic/ }).click();
    await expectLocation(page, "/demo_group_001/accounts/demo_000005");
    await expectHeading(page, "SBI Securities");
    await expect(page.getByRole("combobox", { name: "Select group" })).toContainText("Investments");
  });

  test("renders the financial insight sections", async ({ page }) => {
    await page.goto("/insights");
    await expectHeading(page, "Financial Insights");

    for (const section of [
      "Savings Health",
      "Financial Health Score",
      "Income & Expense Balance",
      "Spending Patterns",
      "Investment Performance",
      "Liability Analysis",
    ]) {
      await expect(page.getByText(section, { exact: true })).toBeVisible();
    }
    await expect(page.getByText(/Analyzed on:/)).toBeVisible();
  });

  test("updates simulator projections when a preset is selected", async ({ page }) => {
    await page.goto("/simulator");
    await expectHeading(page, "Simulator");

    const returnRate = page.getByRole("slider", { name: "Expected return" });
    await expect(returnRate).toHaveAttribute("aria-valuenow", "5");

    await page.getByRole("combobox", { name: "Product preset" }).click();
    await page.getByRole("option", { name: "S&P 500" }).click();

    await expect(returnRate).toHaveAttribute("aria-valuenow", "10");
    await expect(page.getByText("Total principal", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Total after tax/).first()).toBeVisible();
  });

  test("handles invalid dynamic routes", async ({ page }) => {
    const lcpWarnings: string[] = [];
    page.on("console", (message) => {
      if (
        message.type() === "warning" &&
        message.text().includes("detected as the Largest Contentful Paint")
      ) {
        lcpWarnings.push(message.text());
      }
    });

    const invalidPaths = [
      "/unknown-group",
      "/accounts/unknown-account",
      "/demo_group_001/accounts/unknown-account",
      "/cf/1900-01",
      "/demo_group_001/cf/1900-01",
    ];

    for (const path of invalidPaths) {
      await test.step(`Reject ${path}`, async () => {
        await page.goto(path);
        await expectHeading(page, "Page not found");
        await expect(page.getByRole("link", { name: "Back to dashboard" })).toBeVisible();
      });
    }

    expect(lcpWarnings).toEqual([]);
  });
});
