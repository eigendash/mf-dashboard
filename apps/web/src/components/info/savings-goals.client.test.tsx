import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Assignment, Goal, GoalView } from "../../lib/savings";
import { SavingsGoals } from "./savings-goals.client";

const refresh = vi.fn<() => void>();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const goals: Goal[] = [
  { id: "a", name: "Goal A", kind: "purpose" },
  { id: "b", name: "Goal B", kind: "savings" },
];
const views = goals.map((goal): GoalView => ({
  ...goal,
  saved: 0,
  planned: 0,
  spent: 0,
  available: 0,
  assigned: 0,
  done: false,
  needed: 1000,
  status: "behind",
}));

const request = vi.fn<typeof fetch>();

beforeEach(() => {
  request.mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderGoals = (assignments: Record<string, Assignment> = {}) =>
  render(
    <SavingsGoals
      goals={views}
      storedGoals={goals}
      assignments={assignments}
      withdrawals={[]}
      revision={7}
      month="2027-01"
      today="2027-01-10"
      left={1500}
      canAssign
      canEdit
    />,
  );

const sent = () => JSON.parse(request.mock.calls[0][1]?.body as string);

describe("SavingsGoals", () => {
  it("saves the month's amounts with the revision and leaves out zeros", async () => {
    renderGoals({ b: { amount: 200 } });
    fireEvent.click(screen.getByRole("button", { name: "Fill suggested" }));
    fireEvent.click(screen.getByRole("button", { name: "Save amounts" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(sent()).toEqual({
      revision: 7,
      assignments: { "2027-01": { a: { amount: 1000 }, b: { amount: 500 } } },
    });
  });

  it("keeps the amounts and explains it when another window saved first", async () => {
    request.mockResolvedValue(new Response("{}", { status: 409 }));
    renderGoals();
    fireEvent.click(screen.getByRole("button", { name: "Fill suggested" }));
    fireEvent.click(screen.getByRole("button", { name: "Save amounts" }));
    expect((await screen.findByRole("alert")).textContent).toContain("another window");
    expect(screen.getByLabelText<HTMLInputElement>("Goal A amount for Jan 2027").value).toBe(
      "1,000",
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});
