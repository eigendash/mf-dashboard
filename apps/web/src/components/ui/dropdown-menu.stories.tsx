import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Archive, MoreHorizontal, Pencil } from "lucide-react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { Button } from "./button";
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from "./dropdown-menu";

const onEdit = fn();

const meta = {
  title: "UI/DropdownMenu",
  component: DropdownMenu,
  tags: ["autodocs"],
  args: {
    trigger: (
      <Button variant="ghost" size="icon" aria-label="Actions">
        <MoreHorizontal aria-hidden="true" />
      </Button>
    ),
    children: (
      <>
        <DropdownMenuItem icon={Pencil} onClick={onEdit}>
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={Archive} onClick={fn()} disabled>
          Archive
        </DropdownMenuItem>
      </>
    ),
  },
} satisfies Meta<typeof DropdownMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ChoosesAnItem: Story = {
  play: async ({ canvasElement }) => {
    onEdit.mockClear();
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    await expect(onEdit).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
};
