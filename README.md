# Ledgerline — Plaid-style personal finance dashboard

A **reference implementation inspired by Plaid**: linked accounts, simulated transaction sync, rule-based categorization, category budgets, recurring-charge detection and spending insights. Built with Next.js 16 App Router, React 19, Tailwind 4, TypeScript, MongoDB/Mongoose, bcryptjs, `jose` JWT cookies and zod.

> This project is an educational reference. **It does not connect to any real bank or external service.** See [Simulation boundary](#simulation-boundary).

## Features

- **Auth** — register, login, logout, `/api/auth/me`, HTTP-only JWT cookie, bcrypt password hashing, duplicate-email `409`, rate-limited public auth endpoints.
- **Institution catalog** — 24 simulated institutions with type/capability filters, prefix search and bounded pagination.
- **Account linking** — simulated credential check, duplicate-link protection, multiple accounts per link (checking/savings/credit/investment), masked numbers and balances.
- **Transaction sync** — deterministic local generation of dated merchant transactions with pending/posted state. Sync is **idempotent** by `providerTxnId`; repeat syncs add zero rows and preserve user categories.
- **Categorization** — 29 seeded keyword rules with priority; user re-categorization persists and can be applied to all history from the same merchant.
- **Budgets** — monthly per-category limits, posted-spend aggregation, warning/exceeded states, atomic month-scoped queries.
- **Insights** — inline SVG donut, six-month trend bars, top merchants and detected recurring charges (stable monthly day + amount over at least three months).
- **Lifecycle edge cases** — stale link requires reconnect, unlink hides accounts but keeps history and budgets, negative balances surfaced, budget overruns flagged.
- **UI** — original pine/sage visual identity, inline SVG icon set, responsive sidebar, loading/empty/error/not-found states, accessible labels and visible focus rings.

## Setup

Requirements: Node 20.9+, npm, MongoDB 7+ running locally.

```bash
npm install
cp .env.example .env.local   # edit values if needed
npm run seed                 # wipes ONLY the plaid_ref database
npm run dev                  # http://localhost:3000
```

Port used during verification: **3241** (`npm run start -- -p 3241`).

### Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/plaid_ref` | Database connection |
| `JWT_SECRET` | dev placeholder | HMAC secret for session cookies |
| `BANK_ADAPTER` | `local` | Adapter selected at the external boundary |

`.env.local` is ignored; `.env.example` is committed.

### Seed

```bash
npm run seed
```

Re-runnable and deterministic: 4 users, 24 institutions, 14 links, 26 accounts, 2,704 transactions, 116 rules, 24 budgets, 52 recurring records. All demo passwords are `password123`.

Demo accounts:

| Email | Notes |
| --- | --- |
| `alex@example.com` | 5 links (one unlinked, one overdrawn checking, two over-limit budgets) |
| `priya@example.com` | 3 links, one intentionally stale (`needs_reconnect`) |
| `marcus@example.com` | 3 links |
| `sofia@example.com` | 3 links including an investment account |

### Local deploy

```bash
npm run build && npm start
```

Production build is the deploy readiness gate. Run `npm run seed` against the target database before first use.

## API

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Create account, seed default rules, set session |
| POST | `/api/auth/login` | public | Verify password, set session |
| POST | `/api/auth/logout` | session | Clear cookie |
| GET | `/api/auth/me` | session | Current user |
| GET | `/api/institutions` | public, rate limited | Catalog: `q`, `type`, `page`, `limit` |
| GET | `/api/institutions/[slug]` | public | Institution detail |
| GET | `/api/links` | session | Linked institutions with account counts |
| POST | `/api/links` | session | Create/reactivate link + accounts + first sync |
| GET | `/api/links/[id]` | session | Link detail |
| DELETE | `/api/links/[id]` | session | Unlink; keeps history and budgets |
| POST | `/api/links/[id]/sync` | session | Idempotent transaction sync + balance refresh + recurring detection |
| POST | `/api/links/[id]/reconnect` | session | Renew simulated token; clears stale state |
| GET | `/api/accounts` | session | `q`, `type`, `status`, `page`, `limit` |
| GET | `/api/accounts/[id]` | session | Account detail |
| PATCH | `/api/accounts/[id]` | session | Rename account |
| GET | `/api/transactions` | session | `q`, `category`, `status`, `accountId`, `from`, `to`, `sort`, `page`, `limit` |
| GET | `/api/transactions/[id]` | session | Transaction detail |
| PATCH | `/api/transactions/[id]` | session | Recategorize; `applyToHistory` updates same merchant |
| GET | `/api/budgets` | session | `month=YYYY-MM`, progress and status |
| POST | `/api/budgets` | session | Create budget (`amount` in dollars) |
| PATCH | `/api/budgets/[id]` | session | Change limit/threshold |
| DELETE | `/api/budgets/[id]` | session | Delete budget |
| GET | `/api/rules` | session | Categorization rules |
| POST | `/api/rules` | session | Create rule |
| PATCH | `/api/rules/[id]` | session | Toggle or reprioritize |
| DELETE | `/api/rules/[id]` | session | Delete rule |
| GET | `/api/insights` | session | `month=YYYY-MM` aggregates, trends, recurring |

All list endpoints clamp `limit` to 1–100. Cross-user resource access returns `404` deliberately (anti-enumeration); anonymous mutation returns `401`.

## Simulation boundary

Only the **external bank boundary** is simulated. Everything else — permissions, state machines, categorization, aggregation, pagination and UI — is real application logic.

- `lib/bank-adapter.ts` defines the `BankAdapter` interface: `listInstitutions`, `authenticate`, `fetchAccounts`, `fetchTransactions`.
- `LocalBankAdapter` implements it with deterministic, hash-seeded data from `data/generator.mjs`. No network calls, no real credentials, no persisted secrets. `BANK_ADAPTER=local` selects it.
- Boundary validation lives in the adapter and route schemas (zod credential checks, token hash verification, sync-window validation). Adapter errors map to HTTP statuses in `lib/adapter-response.ts`.

**Swap path:** implement `BankAdapter` in `lib/plaid-adapter.ts` against a real provider, add a `plaid` branch to `getBankAdapter()` in `lib/bank-adapter.ts`, set `BANK_ADAPTER=plaid` and supply provider credentials via environment variables. The domain layer only consumes the interface, and `providerTxnId` already provides idempotency for provider webhooks/polls. Institution records in MongoDB can be refreshed from `listInstitutions()`.

## Scalability notes

- Cached Mongoose connection in `lib/db.ts` with `maxPoolSize: 10`, `minPoolSize: 2`, `bufferCommands: false`.
- Indexes on every sort/filter path: `{user,date}`, `{user,category,date}`, `{user,account,date}`, `{user,pending,date}`, `{user,type,status}`, `{user,createdAt}`, `{type,name}`, plus a text index on `merchant`.
- Unique compound indexes enforce one-per-user invariants: `{user,email}`, `{user,institutionSlug}` (links), `{user,externalId}` (accounts), `{user,providerTxnId}` and `{account,providerTxnId}` (transactions), `{user,category,month}` (budgets), `{user,keyword}` (rules), `{user,merchant,frequency}` (recurring).
- All lists paginated 1–100; queries use `.lean()` with explicit projections; account/institution lookups batch with bounded `$in` arrays (page size ≤ 100, catalog 24).
- Counters use atomic `$inc` (`syncCount`); balances and status use guarded `$set` updates scoped by `user`.
- Sync uses `bulkWrite` upserts with `$setOnInsert`, so re-runs and concurrent syncs cannot duplicate transactions or overwrite user edits.
- Public endpoints (`/api/institutions`, register, login) use an in-memory fixed-window limiter with a bounded key map (2,000 keys max).
- `npm run explain` prints winning-plan index names for the heaviest queries; all confirmed index-backed, no collection scans.

## Verification

```bash
npm run lint && npm run typecheck && npm run build && npm run seed
npm run start -- -p 3241
npm run verify            # 141 assertions
npm run explain           # index evidence
```

`scripts/verify.sh` covers the auth matrix, all list filters/pagination/empty states, every mutation with success/400/401/404, idempotent and concurrent sync, stale reconnect, unlink-with-budgets, negative balances, over-limit budgets, historical recategorization, rate limiting and every page status.

## Known limitations

- Local adapter data is generated for roughly 180 days; real multi-year history would need a provider cursor.
- Pending→posted transitions are inferred from the simulated "recent" window, not a real bank feed.
- The in-memory rate limiter is per process; a multi-instance deployment needs Redis or a shared store.
- Budgets are category-wide, not per-account; unlinking does not remove historical spend.
- Recurring detection matches stable monthly patterns only (no weekly/yearly generation in the seed).
- No email delivery, attachments, OAuth or multi-factor authentication.

## License

Reference implementation for demonstration purposes.
