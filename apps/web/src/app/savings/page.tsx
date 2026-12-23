import type { Metadata } from "next";
import { SavingsContent } from "./savings-content";

export const metadata: Metadata = {
  title: "Savings",
};

export default function SavingsPage() {
  return <SavingsContent />;
}
