import { z } from "zod";
import {
  generateAccounts,
  generateTransactions,
  hashString,
  INSTITUTIONS,
  type AdapterAccountSeed,
  type AdapterTransactionSeed,
  type InstitutionSeed,
} from "@/data/generator.mjs";

export class AdapterError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = "AdapterError";
  }
}

export interface AuthenticateInput {
  institutionSlug: string;
  userId: string;
  credentials: { username: string; password: string };
}

export interface AuthenticateResult {
  accessToken: string;
  accounts: AdapterAccountSeed[];
}

export interface FetchInput {
  accessToken: string;
  userId: string;
  institutionSlug: string;
  account: AdapterAccountSeed;
  since: Date;
  until: Date;
}

export interface TokenInput {
  accessToken: string;
  userId: string;
  institutionSlug: string;
}

export interface BankAdapter {
  readonly name: string;
  listInstitutions(): InstitutionSeed[];
  authenticate(input: AuthenticateInput): Promise<AuthenticateResult>;
  fetchAccounts(input: TokenInput): Promise<AdapterAccountSeed[]>;
  fetchTransactions(input: FetchInput): Promise<AdapterTransactionSeed[]>;
}

const credentialsSchema = z.object({
  username: z.string().trim().min(3, "Enter the simulated username"),
  password: z.string().min(3, "Enter the simulated password"),
});

function tokenFor(userId: string, institutionSlug: string): string {
  return `local.${hashString(`${userId}:${institutionSlug}`).toString(36)}`;
}

export class LocalBankAdapter implements BankAdapter {
  readonly name = "local";

  listInstitutions(): InstitutionSeed[] {
    return INSTITUTIONS.map((item) => ({ ...item, capabilities: [...item.capabilities] }));
  }

  async authenticate(input: AuthenticateInput): Promise<AuthenticateResult> {
    const credentials = credentialsSchema.parse(input.credentials);
    const institution = INSTITUTIONS.find((item) => item.slug === input.institutionSlug);
    if (!institution) {
      throw new AdapterError("Institution not found", "INSTITUTION_NOT_FOUND");
    }
    if (credentials.username.toLowerCase() === "error") {
      throw new AdapterError(
        "The institution rejected these simulated credentials",
        "AUTH_REJECTED",
      );
    }
    return {
      accessToken: tokenFor(input.userId, input.institutionSlug),
      accounts: generateAccounts(input.userId, input.institutionSlug),
    };
  }

  async fetchAccounts(input: TokenInput): Promise<AdapterAccountSeed[]> {
    const expected = tokenFor(input.userId, input.institutionSlug);
    if (input.accessToken !== expected) {
      throw new AdapterError("Access token is no longer valid", "TOKEN_INVALID");
    }
    return generateAccounts(input.userId, input.institutionSlug);
  }

  async fetchTransactions(input: FetchInput): Promise<AdapterTransactionSeed[]> {
    const expected = tokenFor(input.userId, input.institutionSlug);
    if (input.accessToken !== expected) {
      throw new AdapterError("Access token is no longer valid", "TOKEN_INVALID");
    }
    if (input.until.getTime() < input.since.getTime()) {
      throw new AdapterError("Invalid sync window", "BAD_WINDOW");
    }
    return generateTransactions(
      input.userId,
      input.institutionSlug,
      input.account,
      input.since,
      input.until,
    );
  }
}

let adapter: BankAdapter | null = null;

export function getBankAdapter(): BankAdapter {
  if (adapter) return adapter;
  const requested = process.env.BANK_ADAPTER || "local";
  if (requested !== "local") {
    throw new Error(
      `Unsupported BANK_ADAPTER "${requested}". Implement BankAdapter and register it in lib/bank-adapter.ts.`,
    );
  }
  adapter = new LocalBankAdapter();
  return adapter;
}
