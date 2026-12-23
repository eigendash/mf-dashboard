import { expect, type Page, test } from "@playwright/test";

function getCard(page: Page, title: string) {
  return page
    .getByText(title, { exact: true })
    .locator("xpath=ancestor::div[contains(@class, 'rounded-xl')][1]");
}

test.describe("Financial interactions", () => {
  test("switches the asset comparison period", async ({ page }) => {
    await page.goto("/");

    const card = getCard(page, "Asset Allocation");
    const daily = card.getByRole("button", { name: "Daily" });
    const weekly = card.getByRole("button", { name: "Weekly" });
    const monthly = card.getByRole("button", { name: "Monthly" });

    await expect(daily).toHaveAttribute("aria-pressed", "true");
    const dailyText = await card.textContent();

    await weekly.click();
    await expect(weekly).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => card.textContent()).not.toBe(dailyText);
    const weeklyText = await card.textContent();

    await monthly.click();
    await expect(monthly).toHaveAttribute("aria-pressed", "true");
    await expect.poll(() => card.textContent()).not.toBe(weeklyText);
  });

  test("shares the gain filter across asset summaries and holdings", async ({ page }) => {
    await page.goto("/bs");

    const gainCard = getCard(page, "Unrealized Gain/Loss");
    const holdingsCard = getCard(page, "Holdings");
    const gainFilter = page.getByRole("combobox", { name: "Select gain/loss filter" });
    const allHoldingsText = await holdingsCard.textContent();

    await gainFilter.click();
    await page.getByRole("option", { name: "Unrealized losses" }).click();

    await expect(gainFilter).toContainText("Unrealized losses");
    await expect(gainCard.getByText("Top Losers", { exact: true })).toBeVisible();
    await expect(gainCard.getByText("Top Gainers", { exact: true })).toHaveCount(0);
    await expect.poll(() => holdingsCard.textContent()).not.toBe(allHoldingsText);
    const lossHoldingsText = await holdingsCard.textContent();

    await gainFilter.click();
    await page.getByRole("option", { name: "Unrealized gains" }).click();

    await expect(gainFilter).toContainText("Unrealized gains");
    await expect(gainCard.getByText("Top Gainers", { exact: true })).toBeVisible();
    await expect(gainCard.getByText("Top Losers", { exact: true })).toHaveCount(0);
    await expect.poll(() => holdingsCard.textContent()).not.toBe(lossHoldingsText);
  });

  test("opens, sorts, closes, and reopens transaction details", async ({ page }) => {
    await page.goto("/cf");

    const expenseCard = getCard(page, "Expenses by Category").first();
    const categoryButton = expenseCard.getByRole("button").first();
    await expect(categoryButton).toBeEnabled();
    await categoryButton.click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Transactions", { exact: true })).toBeVisible();

    const sort = dialog.getByRole("combobox", { name: "Sort order" });
    await expect(sort).toContainText("By amount");
    await sort.click();
    await page.getByRole("option", { name: "By date" }).click();
    await expect(sort).toContainText("By date");

    await dialog.getByRole("button", { name: "Close details" }).click();
    await expect(dialog).toBeHidden();
    await categoryButton.click();
    await expect(
      page.getByRole("dialog").getByRole("combobox", { name: "Sort order" }),
    ).toContainText("By amount");
  });
});
