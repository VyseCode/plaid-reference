export type InstitutionType =
  | "bank"
  | "credit_union"
  | "card_issuer"
  | "brokerage";

export interface InstitutionSeed {
  slug: string;
  name: string;
  type: InstitutionType;
  country: string;
  initials: string;
  primaryColor: string;
  capabilities: string[];
}

export interface RuleSeed {
  keyword: string;
  category: string;
  priority: number;
}

export interface AdapterAccountSeed {
  externalId: string;
  name: string;
  type: string;
  mask: string;
  balance: number;
  availableBalance: number;
  currency: string;
}

export interface AdapterTransactionSeed {
  providerTxnId: string;
  merchant: string;
  amount: number;
  date: string;
  pending: boolean;
  currency: string;
}

export declare const INSTITUTIONS: InstitutionSeed[];
export declare const DEFAULT_RULES: RuleSeed[];
export declare const CATEGORY_COLORS: Record<string, string>;
export declare const CATEGORIES: string[];

export declare function hashString(input: string): number;
export declare function makeRng(seed: string | number): () => number;
export declare function categorize(
  merchant: string,
  rules: Array<{ keyword: string; category: string; priority: number }>,
): string;
export declare function generateAccounts(
  userId: string,
  institutionSlug: string,
): AdapterAccountSeed[];
export declare function generateTransactions(
  userId: string,
  institutionSlug: string,
  account: AdapterAccountSeed,
  since: Date | string,
  until: Date | string,
): AdapterTransactionSeed[];
