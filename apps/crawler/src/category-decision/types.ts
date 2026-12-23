export interface CategoryRuleConfig {
  accountName?: string;
  descriptionContains?: string;
  category: string;
  subCategory: string;
}

/** A category Money Forward uses when it could not tell the merchant, for example 電子マネー. */
export interface ReclassifiedCategory {
  category: string;
  subCategory: string;
  /** Often right already, so only a rule may change it, never the model. */
  rulesOnly?: boolean;
}

export interface CategoryDecisionConfig {
  llm?: {
    enabled?: boolean;
    maxPerRun?: number;
    minConfidence?: number;
    /** Offer the model only categories that a rule uses, not every one in Money Forward. */
    onlyRuleCategories?: boolean;
  };
  reclassify?: ReclassifiedCategory[];
  rules?: CategoryRuleConfig[];
}

export interface NormalizedCategoryDecisionConfig {
  llm: {
    enabled: boolean;
    maxPerRun: number;
    minConfidence: number;
    onlyRuleCategories?: boolean;
  };
  /** Treated like 未分類. Empty unless set in the file. */
  reclassify?: ReclassifiedCategory[];
  rules: CategoryRuleConfig[];
}

export interface CategoryDecision {
  source: "rule" | "llm";
  category: string;
  subCategory: string;
  confidence: number;
  reason: string;
}

export interface LLMCategoryDecision {
  source: "llm";
  largeCategoryId: string;
  middleCategoryId: string;
  confidence: number;
  reason: string;
}

export interface CategoryCandidate {
  largeCategoryId: string;
  largeCategoryName: string;
  middleCategoryId: string;
  middleCategoryName: string;
  isIncome: boolean;
}

export interface TransactionForCategorization {
  mfId: string;
  date: string;
  amount: number;
  type: "income" | "expense";
  accountName?: string;
  description: string;
  category: string | null;
  subCategory: string | null;
  isTransfer: boolean;
  isExcludedFromCalculation: boolean;
}

export interface ResolvedCategoryDecision {
  transaction: TransactionForCategorization;
  decision: CategoryDecision;
  candidate: CategoryCandidate;
}

export type LLMCategoryDecider = (
  transaction: TransactionForCategorization,
  candidates: CategoryCandidate[],
) => Promise<LLMCategoryDecision | null>;

export interface CategoryDecisionUsage {
  llmCallsUsed: number;
}
