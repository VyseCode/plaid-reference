export const INSTITUTIONS = [
  { slug: "northstar-bank", name: "Northstar Bank", type: "bank", country: "US", initials: "NB", primaryColor: "#1c5d74", capabilities: ["checking", "savings", "credit"] },
  { slug: "cedar-credit-union", name: "Cedar Credit Union", type: "credit_union", country: "US", initials: "CU", primaryColor: "#3f6b3a", capabilities: ["checking", "savings", "credit"] },
  { slug: "harbor-financial", name: "Harbor Financial", type: "bank", country: "US", initials: "HF", primaryColor: "#274c77", capabilities: ["checking", "savings"] },
  { slug: "meridian-bank", name: "Meridian Bank", type: "bank", country: "US", initials: "MB", primaryColor: "#6b4f3a", capabilities: ["checking", "savings", "credit"] },
  { slug: "summit-savings", name: "Summit Savings", type: "bank", country: "US", initials: "SS", primaryColor: "#7a4b52", capabilities: ["savings"] },
  { slug: "oakline-bank", name: "Oakline Bank", type: "bank", country: "US", initials: "OB", primaryColor: "#2f6656", capabilities: ["checking", "savings"] },
  { slug: "bluepeak-card", name: "Bluepeak Card", type: "card_issuer", country: "US", initials: "BC", primaryColor: "#2d4c87", capabilities: ["credit"] },
  { slug: "atlas-card", name: "Atlas Card", type: "card_issuer", country: "US", initials: "AC", primaryColor: "#4a4a4a", capabilities: ["credit"] },
  { slug: "verdant-bank", name: "Verdant Bank", type: "bank", country: "US", initials: "VB", primaryColor: "#3c6e47", capabilities: ["checking", "savings", "credit"] },
  { slug: "lakeshore-credit", name: "Lakeshore Credit", type: "credit_union", country: "US", initials: "LC", primaryColor: "#2b6270", capabilities: ["checking", "credit"] },
  { slug: "pinehurst-bank", name: "Pinehurst Bank", type: "bank", country: "US", initials: "PB", primaryColor: "#455a3f", capabilities: ["checking", "savings"] },
  { slug: "quartz-financial", name: "Quartz Financial", type: "bank", country: "US", initials: "QF", primaryColor: "#5d5a52", capabilities: ["checking", "savings", "credit"] },
  { slug: "crestline-bank", name: "Crestline Bank", type: "bank", country: "US", initials: "CB", primaryColor: "#33556b", capabilities: ["checking", "savings"] },
  { slug: "frontier-brokerage", name: "Frontier Brokerage", type: "brokerage", country: "US", initials: "FB", primaryColor: "#6d3f2e", capabilities: ["investment"] },
  { slug: "ironwood-bank", name: "Ironwood Bank", type: "bank", country: "US", initials: "IB", primaryColor: "#4c4f5a", capabilities: ["checking", "savings"] },
  { slug: "willow-credit-union", name: "Willow Credit Union", type: "credit_union", country: "US", initials: "WC", primaryColor: "#7a6334", capabilities: ["checking", "savings", "credit"] },
  { slug: "brightline-bank", name: "Brightline Bank", type: "bank", country: "US", initials: "BB", primaryColor: "#a2581f", capabilities: ["checking", "savings"] },
  { slug: "stonegate-bank", name: "Stonegate Bank", type: "bank", country: "US", initials: "SB", primaryColor: "#514b6b", capabilities: ["checking", "credit"] },
  { slug: "orchard-financial", name: "Orchard Financial", type: "bank", country: "US", initials: "OF", primaryColor: "#78633b", capabilities: ["checking", "savings"] },
  { slug: "ridgeline-card", name: "Ridgeline Card", type: "card_issuer", country: "US", initials: "RC", primaryColor: "#375f6b", capabilities: ["credit"] },
  { slug: "hollow-brokerage", name: "Hollow Brokerage", type: "brokerage", country: "US", initials: "HB", primaryColor: "#6b5744", capabilities: ["investment"] },
  { slug: "marlow-bank", name: "Marlow Bank", type: "bank", country: "US", initials: "MB", primaryColor: "#2c6b64", capabilities: ["checking", "savings"] },
  { slug: "fieldstone-credit", name: "Fieldstone Credit", type: "credit_union", country: "US", initials: "FC", primaryColor: "#5d6b3a", capabilities: ["checking", "savings", "credit"] },
  { slug: "pinnacle-bank", name: "Pinnacle Bank", type: "bank", country: "US", initials: "PN", primaryColor: "#3b5266", capabilities: ["checking", "savings", "credit"] },
];

export const DEFAULT_RULES = [
  { keyword: "employer payroll", category: "Income", priority: 30 },
  { keyword: "payroll", category: "Income", priority: 28 },
  { keyword: "interest", category: "Income", priority: 22 },
  { keyword: "refund", category: "Income", priority: 22 },
  { keyword: "whole foods", category: "Groceries", priority: 24 },
  { keyword: "trader joe", category: "Groceries", priority: 24 },
  { keyword: "costco", category: "Groceries", priority: 24 },
  { keyword: "starbucks", category: "Dining", priority: 18 },
  { keyword: "blue bottle", category: "Dining", priority: 18 },
  { keyword: "chipotle", category: "Dining", priority: 18 },
  { keyword: "uber", category: "Transport", priority: 18 },
  { keyword: "lyft", category: "Transport", priority: 18 },
  { keyword: "shell", category: "Transport", priority: 14 },
  { keyword: "netflix", category: "Entertainment", priority: 18 },
  { keyword: "spotify", category: "Entertainment", priority: 18 },
  { keyword: "apple store", category: "Shopping", priority: 16 },
  { keyword: "amazon", category: "Shopping", priority: 12 },
  { keyword: "target", category: "Shopping", priority: 12 },
  { keyword: "etsy", category: "Shopping", priority: 12 },
  { keyword: "patagonia", category: "Shopping", priority: 12 },
  { keyword: "home depot", category: "Home", priority: 18 },
  { keyword: "cvs", category: "Health", priority: 18 },
  { keyword: "equinox", category: "Health", priority: 18 },
  { keyword: "delta", category: "Travel", priority: 18 },
  { keyword: "airbnb", category: "Travel", priority: 18 },
  { keyword: "duke energy", category: "Utilities", priority: 18 },
  { keyword: "comcast", category: "Utilities", priority: 18 },
  { keyword: "city power", category: "Utilities", priority: 18 },
  { keyword: "adobe", category: "Software", priority: 18 },
];

export const CATEGORY_COLORS = {
  Groceries: "#3f7d63",
  Dining: "#c2703a",
  Transport: "#3d6d8e",
  Shopping: "#8a5a83",
  Entertainment: "#b8892f",
  Home: "#5d7a4f",
  Health: "#a45156",
  Travel: "#3a7d86",
  Utilities: "#77694a",
  Software: "#52659a",
  Income: "#2f7a5b",
  Uncategorized: "#8b928d",
};

export const CATEGORIES = Object.keys(CATEGORY_COLORS);

const MERCHANTS = [
  { name: "Whole Foods Market", amount: 8640 },
  { name: "Trader Joe's", amount: 5230 },
  { name: "Costco Wholesale", amount: 12750 },
  { name: "Starbucks", amount: 640 },
  { name: "Blue Bottle Coffee", amount: 720 },
  { name: "Chipotle Mexican Grill", amount: 1350 },
  { name: "Uber", amount: 2280 },
  { name: "Lyft", amount: 2110 },
  { name: "Shell", amount: 4820 },
  { name: "Netflix", amount: 1549 },
  { name: "Spotify", amount: 1099 },
  { name: "Apple Store", amount: 9900 },
  { name: "Amazon", amount: 4780 },
  { name: "Target", amount: 6240 },
  { name: "Etsy", amount: 3850 },
  { name: "Patagonia", amount: 11200 },
  { name: "Home Depot", amount: 14600 },
  { name: "CVS Pharmacy", amount: 3150 },
  { name: "Equinox", amount: 6800 },
  { name: "Delta Air Lines", amount: 28400 },
  { name: "Airbnb", amount: 17600 },
  { name: "Duke Energy", amount: 9300 },
  { name: "Comcast", amount: 7900 },
  { name: "City Power & Water", amount: 6100 },
  { name: "Adobe", amount: 2299 },
];

const RECURRING = [
  { name: "Netflix", amount: 1549, day: 3 },
  { name: "Spotify", amount: 1099, day: 8 },
  { name: "Adobe", amount: 2299, day: 12 },
  { name: "Comcast", amount: 7900, day: 15 },
  { name: "Equinox", amount: 6800, day: 20 },
  { name: "Duke Energy", amount: 9300, day: 22 },
];

export function hashString(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function makeRng(seed) {
  let state = typeof seed === "string" ? hashString(seed) : seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function categorize(merchant, rules) {
  const haystack = merchant.toLowerCase();
  let best = null;
  let bestPriority = -1;
  for (const rule of rules) {
    const keyword = String(rule.keyword).toLowerCase();
    if (keyword && haystack.includes(keyword) && rule.priority > bestPriority) {
      best = rule;
      bestPriority = rule.priority;
    }
  }
  return best ? best.category : "Uncategorized";
}

function maskFor(userId, institutionSlug, index) {
  const rng = makeRng(`${userId}|${institutionSlug}|mask|${index}`);
  return String(1000 + Math.floor(rng() * 8999));
}

export function generateAccounts(userId, institutionSlug) {
  const institution = INSTITUTIONS.find((item) => item.slug === institutionSlug);
  if (!institution) return [];
  const rng = makeRng(`${userId}|${institutionSlug}|accounts`);
  const count = institution.capabilities.length >= 3 ? 3 : institution.capabilities.length;
  return institution.capabilities.slice(0, count).map((type, index) => {
    const mask = maskFor(userId, institutionSlug, index);
    const credit = type === "credit";
    const investment = type === "investment";
    const raw = Math.round((rng() * (investment ? 9000000 : 480000) + 25000) / 100) * 100;
    const overdrawn = institutionSlug === "northstar-bank" && type === "checking";
    const balance = credit ? -raw : overdrawn ? -8520 : raw;
    const available = credit ? Math.max(0, Math.round(raw * 0.72)) : balance;
    const names = {
      checking: "Everyday Checking",
      savings: "Reserve Savings",
      credit: "Platinum Credit",
      investment: "Growth Portfolio",
    };
    return {
      externalId: `${institutionSlug}-${mask}`,
      name: names[type],
      type,
      mask,
      balance,
      availableBalance: available,
      currency: "USD",
    };
  });
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

export function generateTransactions(userId, institutionSlug, account, since, until) {
  const output = [];
  const start = new Date(since);
  const end = new Date(until);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(23, 59, 59, 999);
  const now = new Date();
  const dayMs = 86400000;

  for (let time = start.getTime(); time <= end.getTime(); time += dayMs) {
    const date = new Date(time);
    const dayKey = isoDay(date);
    const dayOfMonth = date.getUTCDate();
    const isRecent = time >= now.getTime() - 6 * dayMs;
    const rng = makeRng(`${userId}|${institutionSlug}|${account.externalId}|${dayKey}`);
    let ordinal = 0;

    for (const item of RECURRING) {
      if (dayOfMonth !== item.day) continue;
      const jitter = Math.floor(rng() * 5) - 2;
      const pendingRoll = rng();
      output.push({
        providerTxnId: `${account.externalId}-rec-${dayKey}-${item.name.replace(/\s+/g, "").toLowerCase()}`,
        merchant: item.name,
        amount: -item.amount + jitter,
        date: new Date(time).toISOString(),
        pending: isRecent && pendingRoll > 0.5,
        currency: "USD",
      });
    }

    if (dayOfMonth === 1 || dayOfMonth === 15) {
      output.push({
        providerTxnId: `${account.externalId}-pay-${dayKey}`,
        merchant: "Employer Payroll",
        amount: 245000 + Math.floor(rng() * 12000),
        date: new Date(time).toISOString(),
        pending: false,
        currency: "USD",
      });
    }

    if (account.type === "investment") continue;
    const chance = account.type === "credit" ? 0.34 : 0.26;
    const count = rng() < chance ? 1 : rng() < 0.07 ? 2 : 0;
    for (let i = 0; i < count; i += 1) {
      const merchant = MERCHANTS[Math.floor(rng() * MERCHANTS.length)];
      const jitter = 0.78 + rng() * 0.44;
      const amount = -Math.round(merchant.amount * jitter);
      ordinal += 1;
      output.push({
        providerTxnId: `${account.externalId}-${dayKey}-${ordinal}`,
        merchant: merchant.name,
        amount,
        date: new Date(time).toISOString(),
        pending: isRecent,
        currency: "USD",
      });
    }
  }
  return output;
}
