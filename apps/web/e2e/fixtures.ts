export const pages = [
  { name: "Dashboard", path: "/", heading: "Dashboard" },
  { name: "Accounts", path: "/accounts", heading: "Linked Services" },
  {
    name: "Account demo_000001",
    path: "/accounts/demo_000001",
    heading: "SMBC Bank",
  },
  {
    name: "Account demo_000004",
    path: "/accounts/demo_000004",
    heading: "Japan Post Bank",
  },
  {
    name: "Account demo_000006",
    path: "/accounts/demo_000006",
    heading: "Rakuten Securities",
  },
  { name: "Balance Sheet", path: "/bs", heading: "Assets" },
  { name: "Cash Flow", path: "/cf", heading: "Cash Flow" },
  { name: "Cash Flow (monthly)", path: "/cf/2025-12", heading: "Cash Flow - Dec 2025" },
  { name: "Budget", path: "/budget", heading: /^Budget - / },
  {
    name: "Budget category (yearly)",
    path: "/budget/category/groceries/2025",
    heading: "Groceries - 2025",
  },
  { name: "Savings", path: "/savings", heading: /^Savings - / },
  { name: "Simulator", path: "/simulator", heading: "Simulator" },
  { name: "Insights", path: "/insights", heading: "Financial Insights" },
  {
    name: "Group dashboard",
    path: "/demo_group_001",
    heading: "Dashboard",
  },
  {
    name: "Group accounts",
    path: "/demo_group_001/accounts",
    heading: "Linked Services",
  },
  {
    name: "Group account",
    path: "/demo_group_001/accounts/demo_000005",
    heading: "SBI Securities",
  },
  { name: "Group balance sheet", path: "/demo_group_001/bs", heading: "Assets" },
  { name: "Group cash flow", path: "/demo_group_001/cf", heading: "Cash Flow" },
  {
    name: "Group cash flow (monthly)",
    path: "/demo_group_001/cf/2025-12",
    heading: "Cash Flow - Dec 2025",
  },
  { name: "Group savings", path: "/demo_group_001/savings", heading: /^Savings - / },
  {
    name: "Group insights",
    path: "/demo_group_001/insights",
    heading: "Financial Insights",
  },
  {
    name: "Group simulator",
    path: "/demo_group_001/simulator",
    heading: "Simulator",
  },
] as const;
