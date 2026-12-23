"use client";

import { X } from "lucide-react";
import { formatDate } from "../../lib/format";
import { displayLabel } from "../../lib/i18n-labels";
import { Badge } from "./badge";
import { Button } from "./button";

interface FilterBadgesProps {
  searchText?: string;
  selectedCategories: string[];
  /** "" stands for transactions without a sub-category. */
  selectedSubCategory?: string | null;
  selectedTypes: string[];
  selectedAccounts?: string[];
  selectedDate?: string | null;
  onRemoveSearch?: () => void;
  onRemoveCategory: (category: string) => void;
  onRemoveSubCategory?: () => void;
  onRemoveType: (type: string) => void;
  onRemoveAccount?: (account: string) => void;
  onRemoveDate?: () => void;
  onClearAll: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
};

export function FilterBadges({
  searchText,
  selectedCategories,
  selectedSubCategory = null,
  selectedTypes,
  selectedAccounts = [],
  selectedDate,
  onRemoveSearch,
  onRemoveCategory,
  onRemoveSubCategory,
  onRemoveType,
  onRemoveAccount,
  onRemoveDate,
  onClearAll,
}: FilterBadgesProps) {
  const filters = [
    ...(searchText
      ? [{ key: "search", name: "Search", value: searchText, onRemove: onRemoveSearch }]
      : []),
    ...(selectedDate
      ? [{ key: "date", name: "Date", value: formatDate(selectedDate), onRemove: onRemoveDate }]
      : []),
    ...selectedCategories.map((category) => ({
      key: `category-${category}`,
      name: "Category",
      value: displayLabel(category),
      onRemove: () => onRemoveCategory(category),
    })),
    ...(selectedSubCategory === null
      ? []
      : [
          {
            key: "sub-category",
            name: "Subcategory",
            value: selectedSubCategory ? displayLabel(selectedSubCategory) : "None",
            onRemove: onRemoveSubCategory,
          },
        ]),
    ...selectedTypes.map((type) => ({
      key: `type-${type}`,
      name: "Type",
      value: TYPE_LABELS[type] ?? type,
      onRemove: () => onRemoveType(type),
    })),
    ...selectedAccounts.map((account) => ({
      key: `account-${account}`,
      name: "Institution",
      value: displayLabel(account),
      onRemove: () => onRemoveAccount?.(account),
    })),
  ];

  if (filters.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.map(({ key, name, value, onRemove }) => (
        <Badge key={key} variant="secondary" className="gap-1">
          <span className="font-normal">{name}:</span>
          {value}
          <button
            type="button"
            onClick={onRemove}
            className="ml-1 cursor-pointer hover:text-foreground/60"
            aria-label={`Remove ${name.toLowerCase()} filter ${value}`}
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </Badge>
      ))}
      <Button variant="ghost" size="sm" onClick={onClearAll} className="h-6 px-2">
        Clear all
      </Button>
    </div>
  );
}
