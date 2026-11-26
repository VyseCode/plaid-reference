#!/usr/bin/env bash
set -u

BASE="${BASE:-http://127.0.0.1:3241}"
TMP="$(mktemp -d)"
BODY="$TMP/body"
ALEX="$TMP/alex.cookies"
PRIYA="$TMP/priya.cookies"
FRESH="$TMP/fresh.cookies"
PASS=0
FAIL=0
status=""
MONTH="$(date -u +%Y-%m)"
PREV_MONTH="$(date -u -d "$(date -u +%Y-%m-01) -1 month" +%Y-%m)"

req() {
  local method="$1" url="$2" jar="${3:-}" data="${4:-}"
  local args=(-s -o "$BODY" -w '%{http_code}' -X "$method")
  if [ -n "$jar" ]; then args+=(-b "$jar"); fi
  if [ -n "$data" ]; then args+=(-H 'Content-Type: application/json' -d "$data"); fi
  status="$(curl "${args[@]}" "$url")"
}

login_cookie() {
  local email="$1" jar="$2"
  curl -s -c "$jar" -o /dev/null -X POST "$BASE/api/auth/login" \
    -H 'Content-Type: application/json' \
    -d "{\"email\":\"$email\",\"password\":\"password123\"}"
}

expect_status() {
  local name="$1" expected="$2"
  if [ "$status" = "$expected" ]; then
    PASS=$((PASS + 1))
    printf 'PASS  %-56s %s\n' "$name" "$status"
  else
    FAIL=$((FAIL + 1))
    printf 'FAIL  %-56s expected %s, got %s\n' "$name" "$expected" "$status"
  fi
}

expect_eq() {
  local name="$1" actual="$2" expected="$3"
  if [ "$actual" = "$expected" ]; then
    PASS=$((PASS + 1))
    printf 'PASS  %-56s %s\n' "$name" "$actual"
  else
    FAIL=$((FAIL + 1))
    printf 'FAIL  %-56s expected %s, got %s\n' "$name" "$expected" "$actual"
  fi
}

jq_value() { jq -r "$1" "$BODY" 2>/dev/null; }

section() { printf '\n== %s ==\n' "$1"; }

section "Auth"
login_cookie "alex@example.com" "$ALEX"
login_cookie "priya@example.com" "$PRIYA"

req POST "$BASE/api/auth/register" "" '{"name":"A","email":"bad","password":"short"}'
expect_status "register invalid payload" 400

FRESH_EMAIL="verify-$RANDOM$RANDOM@example.com"
req POST "$BASE/api/auth/register" "$FRESH" "{\"name\":\"Verify User\",\"email\":\"$FRESH_EMAIL\",\"password\":\"password123\"}"
expect_status "register new user" 201
expect_eq "register response email" "$(jq_value '.user.email')" "$FRESH_EMAIL"

req POST "$BASE/api/auth/register" "" "{\"name\":\"Verify User\",\"email\":\"$FRESH_EMAIL\",\"password\":\"password123\"}"
expect_status "register duplicate email" 409

req POST "$BASE/api/auth/login" "" '{"email":"alex@example.com","password":"wrong-password"}'
expect_status "login wrong password" 401

req POST "$BASE/api/auth/login" "$ALEX" '{"email":"alex@example.com","password":"password123"}'
expect_status "login correct credentials" 200

req GET "$BASE/api/auth/me" ""
expect_status "me anonymous" 401

req GET "$BASE/api/auth/me" "$ALEX"
expect_status "me authenticated" 200
expect_eq "me email" "$(jq_value '.user.email')" "alex@example.com"

req GET "$BASE/dashboard" ""
expect_status "protected page anonymous redirect" 307

req POST "$BASE/api/auth/logout" "$FRESH"
expect_status "logout" 200

req GET "$BASE/api/auth/me" "$FRESH"
expect_status "me after logout" 401

section "Institutions discovery"
req GET "$BASE/api/institutions" ""
expect_status "institutions list" 200
expect_eq "institutions total" "$(jq_value '.page.total')" "24"

req GET "$BASE/api/institutions?limit=5" ""
expect_status "institutions limit=5" 200
expect_eq "institutions page size" "$(jq_value '.items|length')" "5"

req GET "$BASE/api/institutions?q=North" ""
expect_status "institutions prefix search" 200
expect_eq "institutions search hit" "$(jq_value '.items[0].slug')" "northstar-bank"

req GET "$BASE/api/institutions?type=brokerage" ""
expect_status "institutions type filter" 200
expect_eq "institutions brokerage count" "$(jq_value '.page.total')" "2"

req GET "$BASE/api/institutions?page=3&limit=5" ""
expect_status "institutions page 3" 200
expect_eq "institutions page 3 has 5" "$(jq_value '.items|length')" "5"

req GET "$BASE/api/institutions?limit=101" ""
expect_status "institutions limit above bound" 400

req GET "$BASE/api/institutions/northstar-bank" ""
expect_status "institution detail" 200
expect_eq "institution detail name" "$(jq_value '.institution.name')" "Northstar Bank"

req GET "$BASE/api/institutions/does-not-exist" ""
expect_status "institution detail 404" 404

section "Accounts"
req GET "$BASE/api/accounts" "$ALEX"
expect_status "accounts list" 200
expect_eq "alex account count" "$(jq_value '.page.total')" "8"
ACCOUNT_ID="$(jq_value '.items[0].id')"

req GET "$BASE/api/accounts?type=credit" "$ALEX"
expect_status "accounts type filter" 200
expect_eq "accounts all credit" "$(jq_value '[.items[]|.type]|unique|join(",")')" "credit"

req GET "$BASE/api/accounts?status=unlinked" "$ALEX"
expect_status "accounts status filter" 200
expect_eq "accounts unlinked count" "$(jq_value '.page.total')" "2"

req GET "$BASE/api/accounts?q=Everyday" "$ALEX"
expect_status "accounts name prefix search" 200
if [ "$(jq_value '.page.total')" -ge 1 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s hits\n' "accounts name search has hits"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "accounts name search has hits"; fi

req GET "$BASE/api/accounts?page=99&limit=10" "$ALEX"
expect_status "accounts empty page" 200
expect_eq "accounts empty page items" "$(jq_value '.items|length')" "0"

req GET "$BASE/api/accounts/$ACCOUNT_ID" "$ALEX"
expect_status "account detail" 200
expect_eq "account detail id" "$(jq_value '.account.id')" "$ACCOUNT_ID"

req GET "$BASE/api/accounts/000000000000000000000000" "$ALEX"
expect_status "account detail 404" 404

req GET "$BASE/api/accounts" ""
expect_status "accounts anonymous" 401

req PATCH "$BASE/api/accounts/$ACCOUNT_ID" "$ALEX" '{"name":"Renamed Checking"}'
expect_status "account rename" 200
expect_eq "account renamed" "$(jq_value '.account.name')" "Renamed Checking"

req PATCH "$BASE/api/accounts/$ACCOUNT_ID" "$ALEX" '{"name":""}'
expect_status "account rename invalid" 400

req PATCH "$BASE/api/accounts/$ACCOUNT_ID" "$PRIYA" '{"name":"Cross User"}'
expect_status "account cross-user rename blocked" 404

NEGATIVE="$(curl -s -b "$ALEX" "$BASE/api/accounts?limit=100" | jq -r '[.items[]|select(.balance<0)]|length')"
expect_eq "negative balance edge present" "$NEGATIVE" "3"

section "Transactions"
req GET "$BASE/api/transactions?limit=2" "$ALEX"
expect_status "transactions list" 200
TXN_ID="$(jq_value '.items[0].id')"
TXN_MERCHANT="$(jq_value '.items[0].merchant')"
TXN_ACCOUNT="$(jq_value '.items[0].accountId')"

req GET "$BASE/api/transactions?q=Netflix&limit=5" "$ALEX"
expect_status "transactions merchant search" 200
expect_eq "transactions search all netflix" "$(jq_value '[.items[]|.merchant|test("Netflix")]|all')" "true"

req GET "$BASE/api/transactions?category=Groceries&limit=5" "$ALEX"
expect_status "transactions category filter" 200
expect_eq "transactions category all groceries" "$(jq_value '[.items[]|.category]|unique|join(",")')" "Groceries"

req GET "$BASE/api/transactions?status=pending&limit=5" "$ALEX"
expect_status "transactions pending filter" 200
expect_eq "transactions all pending" "$(jq_value '[.items[]|.pending]|all')" "true"

req GET "$BASE/api/transactions?accountId=$TXN_ACCOUNT&limit=5" "$ALEX"
expect_status "transactions account filter" 200
expect_eq "transactions all same account" "$(jq_value '[.items[]|.accountId]|unique|length')" "1"

req GET "$BASE/api/transactions?from=$PREV_MONTH-01&to=$PREV_MONTH-28&limit=5" "$ALEX"
expect_status "transactions date range filter" 200
expect_eq "transactions date range bounded" "$(jq_value '[.items[]|.date|.[0:7]]|unique|join(",")')" "$PREV_MONTH"

req GET "$BASE/api/transactions?sort=amount&limit=5" "$ALEX"
expect_status "transactions amount sort" 200

req GET "$BASE/api/transactions?page=2&limit=10" "$ALEX"
expect_status "transactions pagination" 200
expect_eq "transactions page size" "$(jq_value '.items|length')" "10"

req GET "$BASE/api/transactions?limit=0" "$ALEX"
expect_status "transactions limit below bound" 400

req GET "$BASE/api/transactions?limit=101" "$ALEX"
expect_status "transactions limit above bound" 400

req GET "$BASE/api/transactions/$TXN_ID" "$ALEX"
expect_status "transaction detail" 200
expect_eq "transaction detail id" "$(jq_value '.transaction.id')" "$TXN_ID"

req GET "$BASE/api/transactions/000000000000000000000000" "$ALEX"
expect_status "transaction detail 404" 404

req PATCH "$BASE/api/transactions/$TXN_ID" "$ALEX" '{"category":"Nope"}'
expect_status "transaction invalid category" 400

req PATCH "$BASE/api/transactions/$TXN_ID" "$ALEX" '{"category":"Health"}'
expect_status "transaction recategorize" 200
expect_eq "transaction category changed" "$(jq_value '.transaction.category')" "Health"
expect_eq "transaction source is user" "$(jq_value '.transaction.categorySource')" "user"

req PATCH "$BASE/api/transactions/$TXN_ID" "$ALEX" '{"category":"Travel","applyToHistory":true}'
expect_status "transaction recategorize history" 200
ENC_MERCHANT="$(printf '%s' "$TXN_MERCHANT" | jq -sRr @uri)"
HISTORY="$(curl -s -b "$ALEX" "$BASE/api/transactions?q=$ENC_MERCHANT&limit=100" | jq -r '[.items[]|select(.category=="Travel" and .categorySource=="user")]|length')"
if [ "$HISTORY" -ge 1 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s %s rows\n' "historical recategorization applied" "$HISTORY"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "historical recategorization applied"; fi

req PATCH "$BASE/api/transactions/$TXN_ID" "" '{"category":"Home"}'
expect_status "transaction anonymous mutation" 401

req PATCH "$BASE/api/transactions/$TXN_ID" "$PRIYA" '{"category":"Home"}'
expect_status "transaction cross-user mutation blocked" 404

section "Links, sync and edge cases"
req GET "$BASE/api/links" "$ALEX"
expect_status "links list" 200
NORTHSTAR="$(jq_value '.links[]|select(.institutionSlug=="northstar-bank")|.id')"

req GET "$BASE/api/links/$NORTHSTAR" "$ALEX"
expect_status "link detail" 200
expect_eq "link detail slug" "$(jq_value '.link.institutionSlug')" "northstar-bank"

req GET "$BASE/api/links/000000000000000000000000" "$ALEX"
expect_status "link detail 404" 404

req POST "$BASE/api/links" "$ALEX" '{"institutionSlug":"northstar-bank","credentials":{"username":"demo-user","password":"demo-pass"}}'
expect_status "duplicate link rejected" 409

req POST "$BASE/api/links" "$ALEX" '{"institutionSlug":"cedar-credit-union","credentials":{"username":"x","password":"y"}}'
expect_status "link invalid credentials" 400

req POST "$BASE/api/links" "$ALEX" '{"institutionSlug":"not-real","credentials":{"username":"demo-user","password":"demo-pass"}}'
expect_status "link unknown institution" 404

req POST "$BASE/api/links" "" '{"institutionSlug":"cedar-credit-union","credentials":{"username":"demo-user","password":"demo-pass"}}'
expect_status "link anonymous" 401

req POST "$BASE/api/links/$NORTHSTAR/sync" "$ALEX"
expect_status "sync active link" 200
expect_eq "sync idempotent added" "$(jq_value '.added')" "0"

req POST "$BASE/api/links/$NORTHSTAR/sync" "$ALEX"
expect_status "repeat sync" 200
expect_eq "repeat sync added" "$(jq_value '.added')" "0"

req GET "$BASE/api/links" "$PRIYA"
STALE="$(jq_value '.links[]|select(.status=="needs_reconnect")|.id')"
req POST "$BASE/api/links/$STALE/sync" "$PRIYA"
expect_status "stale sync rejected" 409

req POST "$BASE/api/links/$STALE/reconnect" "$PRIYA" '{"credentials":{"username":"demo-user","password":"demo-pass"}}'
expect_status "reconnect stale link" 200
expect_eq "reconnect status active" "$(jq_value '.link.status')" "active"

req POST "$BASE/api/links/$STALE/sync" "$PRIYA"
expect_status "sync after reconnect" 200

req GET "$BASE/api/links" "$ALEX"
SUMMIT="$(jq_value '.links[]|select(.institutionSlug=="summit-savings")|.id')"
req DELETE "$BASE/api/links/$SUMMIT" "$ALEX"
expect_status "unlink active link" 200
if [ "$(jq_value '.budgetsRetained')" -ge 1 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s %s budgets\n' "unlink retains budgets" "$(jq_value '.budgetsRetained')"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "unlink retains budgets"; fi

req POST "$BASE/api/links/$SUMMIT/sync" "$ALEX"
expect_status "sync unlinked rejected" 409

req DELETE "$BASE/api/links/$SUMMIT" "$ALEX"
expect_status "unlink twice 404" 404

req DELETE "$BASE/api/links/$NORTHSTAR" "$PRIYA"
expect_status "cross-user unlink blocked" 404

( curl -s -o /dev/null -b "$ALEX" -X POST "$BASE/api/links/$NORTHSTAR/sync" &
  curl -s -o /dev/null -b "$ALEX" -X POST "$BASE/api/links/$NORTHSTAR/sync" &
  wait )
CONCURRENT="$(curl -s -o /dev/null -w '%{http_code}' -b "$ALEX" -X POST "$BASE/api/links/$NORTHSTAR/sync")"
status="$CONCURRENT"
expect_status "concurrent sync no failure" 200

section "Budgets"
req GET "$BASE/api/budgets" "$ALEX"
expect_status "budgets list current month" 200
expect_eq "budget count" "$(jq_value '.budgets|length')" "6"
if [ "$(jq_value '[.budgets[]|select(.status=="exceeded")]|length')" -ge 1 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s\n' "budget exceeded edge present"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "budget exceeded edge present"; fi

req GET "$BASE/api/budgets?month=2020-01" "$ALEX"
expect_status "budgets empty month" 200
expect_eq "budgets empty month count" "$(jq_value '.budgets|length')" "0"

req GET "$BASE/api/budgets?month=bad" "$ALEX"
expect_status "budgets invalid month" 400

req POST "$BASE/api/budgets" "$ALEX" "{\"category\":\"Travel\",\"month\":\"$MONTH\",\"amount\":321.5}"
expect_status "budget create" 201
expect_eq "budget create limit" "$(jq_value '.budget.limitCents')" "32150"
BUDGET_ID="$(jq_value '.budget.id')"

req POST "$BASE/api/budgets" "$ALEX" "{\"category\":\"Travel\",\"month\":\"$MONTH\",\"amount\":100}"
expect_status "budget duplicate" 409

req POST "$BASE/api/budgets" "$ALEX" "{\"category\":\"Travel\",\"month\":\"$MONTH\",\"amount\":-5}"
expect_status "budget invalid amount" 400

req POST "$BASE/api/budgets" "$ALEX" "{\"category\":\"Nope\",\"month\":\"$MONTH\",\"amount\":100}"
expect_status "budget invalid category" 400

req PATCH "$BASE/api/budgets/$BUDGET_ID" "$ALEX" '{"amount":400}'
expect_status "budget update" 200
expect_eq "budget updated limit" "$(jq_value '.budget.limitCents')" "40000"

req PATCH "$BASE/api/budgets/$BUDGET_ID" "$PRIYA" '{"amount":900}'
expect_status "budget cross-user update blocked" 404

req DELETE "$BASE/api/budgets/$BUDGET_ID" "$ALEX"
expect_status "budget delete" 200

req DELETE "$BASE/api/budgets/$BUDGET_ID" "$ALEX"
expect_status "budget delete twice 404" 404

req GET "$BASE/api/budgets" ""
expect_status "budgets anonymous" 401

section "Rules"
req GET "$BASE/api/rules" "$ALEX"
expect_status "rules list" 200
expect_eq "default rule count" "$(jq_value '.rules|length')" "29"

req POST "$BASE/api/rules" "$ALEX" '{"keyword":"corner market","category":"Groceries","priority":25}'
expect_status "rule create" 201
RULE_ID="$(jq_value '.rules[]|select(.keyword=="corner market")|.id')"
expect_eq "rule created id present" "$([ -n "$RULE_ID" ] && echo yes || echo no)" "yes"

req POST "$BASE/api/rules" "$ALEX" '{"keyword":"corner market","category":"Dining"}'
expect_status "rule duplicate" 409

req POST "$BASE/api/rules" "$ALEX" '{"keyword":"another shop","category":"Nope"}'
expect_status "rule invalid category" 400

req PATCH "$BASE/api/rules/$RULE_ID" "$ALEX" '{"enabled":false}'
expect_status "rule toggle" 200
expect_eq "rule paused" "$(jq_value '.rules[]|select(.id=="'"$RULE_ID"'")|.enabled')" "false"

req DELETE "$BASE/api/rules/$RULE_ID" "$PRIYA"
expect_status "rule cross-user delete blocked" 404

req DELETE "$BASE/api/rules/$RULE_ID" "$ALEX"
expect_status "rule delete" 200

req DELETE "$BASE/api/rules/$RULE_ID" "$ALEX"
expect_status "rule delete twice 404" 404

section "Insights"
req GET "$BASE/api/insights" "$ALEX"
expect_status "insights" 200
if [ "$(jq_value '.totals.netWorthCents')" -gt 0 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s\n' "insights positive net worth"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "insights positive net worth"; fi
expect_eq "insights six month trend" "$(jq_value '.trend|length')" "6"
if [ "$(jq_value '.recurring|length')" -gt 0 ] 2>/dev/null; then PASS=$((PASS+1)); printf 'PASS  %-56s %s\n' "insights recurring detected" "$(jq_value '.recurring|length')"; else FAIL=$((FAIL+1)); printf 'FAIL  %-56s\n' "insights recurring detected"; fi

req GET "$BASE/api/insights?month=2026-13" "$ALEX"
expect_status "insights invalid month" 400

req GET "$BASE/api/insights" ""
expect_status "insights anonymous" 401

section "Pages"
for path in dashboard accounts transactions budgets insights institutions rules; do
  req GET "$BASE/$path" "$ALEX"
  expect_status "page /$path authenticated" 200
done
req GET "$BASE/" ""
expect_status "landing page anonymous" 200
req GET "$BASE/" "$ALEX"
expect_status "landing page authenticated redirect" 307
req GET "$BASE/login" ""
expect_status "login page" 200
req GET "$BASE/register" ""
expect_status "register page" 200
req GET "$BASE/no-such-page" "$ALEX"
expect_status "unknown page 404" 404

section "Rate limits"
RL_STATUS=""
for i in $(seq 1 75); do
  code="$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/institutions?limit=1")"
  if [ "$code" = "429" ]; then RL_STATUS=429; break; fi
done
status="$RL_STATUS"
expect_status "public catalog rate limit triggers 429" 429

printf '\n==================================\n'
printf 'RESULT: %s passed, %s failed\n' "$PASS" "$FAIL"
printf '==================================\n'
rm -rf "$TMP"
[ "$FAIL" -eq 0 ]
