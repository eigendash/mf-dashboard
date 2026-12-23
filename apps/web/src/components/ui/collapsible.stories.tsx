import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible";

const meta = {
  title: "UI/Collapsible",
  component: Collapsible,
  tags: ["autodocs"],
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

const content = (
  <>
    <CollapsibleTrigger>Details</CollapsibleTrigger>
    <CollapsibleContent>More information</CollapsibleContent>
  </>
);

export const Closed: Story = { args: { children: content } };
export const Open: Story = { args: { children: content, defaultOpen: true } };
