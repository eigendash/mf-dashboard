import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent, within } from "storybook/test";
import { ThemeMenu } from "./theme-menu";

const meta = {
  title: "Layout/ThemeMenu",
  component: ThemeMenu,
  tags: ["autodocs"],
  // The theme is page-wide, so put back what the other stories expect.
  beforeEach: () => () => {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem("theme");
  },
} satisfies Meta<typeof ThemeMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ChooseDark: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Theme" }));
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Dark" }));
    await expect(document.documentElement.dataset.theme).toBe("dark");
    await expect(localStorage.getItem("theme")).toBe("dark");
  },
};
