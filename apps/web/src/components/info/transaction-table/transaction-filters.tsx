import { Search, X } from "lucide-react";
import { displayLabel } from "../../../lib/i18n-labels";
import { Button } from "../../ui/button";
import { FilterBadges } from "../../ui/filter-badges";
import { Input } from "../../ui/input";
import { MultiSelectFilter } from "../../ui/multi-select-filter";

interface TransactionFiltersProps {
  searchText: string;
  selectedCategories: string[];
  selectedSubCategory: string | null;
  selectedTypes: string[];
  selectedAccounts: string[];
  selectedDate: string | null;
  categories: string[];
  categoryCount: Map<string, number>;
  accounts: string[];
  accountCount: Map<string, number>;
  typeOptions: string[];
  onSearchChange: (value: string) => void;
  onCategoriesChange: (categories: string[]) => void;
  onTypesChange: (types: string[]) => void;
  onAccountsChange: (accounts: string[]) => void;
  onRemoveCategory: (category: string) => void;
  onRemoveSubCategory: () => void;
  onRemoveType: (type: string) => void;
  onRemoveAccount: (account: string) => void;
  onRemoveDate: () => void;
  onClearAll: () => void;
}

export function TransactionFilters({
  searchText,
  selectedCategories,
  selectedSubCategory,
  selectedTypes,
  selectedAccounts,
  selectedDate,
  categories,
  categoryCount,
  accounts,
  accountCount,
  typeOptions,
  onSearchChange,
  onCategoriesChange,
  onTypesChange,
  onAccountsChange,
  onRemoveCategory,
  onRemoveSubCategory,
  onRemoveType,
  onRemoveAccount,
  onRemoveDate,
  onClearAll,
}: TransactionFiltersProps) {
  const categoryLabel = (category: string) => {
    const count = categoryCount.get(category) ?? 0;
    return `${displayLabel(category)} (${count})`;
  };

  const typeLabel = (type: string) => {
    switch (type) {
      case "income":
        return "Income";
      case "expense":
        return "Expense";
      case "transfer":
        return "Transfer";
      default:
        return type;
    }
  };

  const accountLabel = (account: string) => {
    const count = accountCount.get(account) ?? 0;
    return `${displayLabel(account)} (${count})`;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search name, category, institution or amount"
            aria-label="Search transactions"
            value={searchText}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchText && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
        <MultiSelectFilter
          label="Categories"
          options={categories}
          selected={selectedCategories}
          onChange={onCategoriesChange}
          getLabel={categoryLabel}
        />
        {typeOptions.length > 0 && (
          <MultiSelectFilter
            label="Type"
            options={typeOptions}
            selected={selectedTypes}
            onChange={onTypesChange}
            getLabel={typeLabel}
          />
        )}
        <MultiSelectFilter
          label="Institutions"
          options={accounts}
          selected={selectedAccounts}
          onChange={onAccountsChange}
          getLabel={accountLabel}
        />
      </div>
      <FilterBadges
        searchText={searchText}
        selectedCategories={selectedCategories}
        selectedSubCategory={selectedSubCategory}
        selectedTypes={selectedTypes}
        selectedAccounts={selectedAccounts}
        selectedDate={selectedDate}
        onRemoveSearch={() => onSearchChange("")}
        onRemoveCategory={onRemoveCategory}
        onRemoveSubCategory={onRemoveSubCategory}
        onRemoveType={onRemoveType}
        onRemoveAccount={onRemoveAccount}
        onRemoveDate={onRemoveDate}
        onClearAll={onClearAll}
      />
    </div>
  );
}
