import type { Metadata } from "next";
import { InsightsContent } from "./insights-content";

export const metadata: Metadata = {
  title: "Financial Insights",
};

export default function InsightsPage() {
  return <InsightsContent />;
}
