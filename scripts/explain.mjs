import mongoose from "mongoose";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/plaid_ref";

async function report(label, collectionName, operation) {
  const collection = mongoose.connection.db.collection(collectionName);
  const explanation = await operation(collection);
  const stages = JSON.stringify(explanation.queryPlanner?.winningPlan ?? explanation);
  const indexes = [...new Set(stages.match(/indexName\":\"[^"]+/g) ?? [])].map((item) =>
    item.replace('indexName":"', ""),
  );
  console.log(`${label}: ${indexes.length ? indexes.join(", ") : "COLLSCAN (no index)"}`);
  return indexes;
}

async function main() {
  await mongoose.connect(URI);
  const userId = new mongoose.Types.ObjectId("65f000000000000000000001");

  await report("transactions by user + date desc", "transactions", (collection) =>
    collection.find({ user: userId }).sort({ date: -1 }).limit(20).explain(),
  );
  await report("transactions by user + category + date", "transactions", (collection) =>
    collection.find({ user: userId, category: "Groceries" }).sort({ date: -1 }).limit(20).explain(),
  );
  await report("transaction idempotency lookup", "transactions", (collection) =>
    collection.find({ user: userId, providerTxnId: "x" }).limit(1).explain(),
  );
  await report("accounts by user + type + status", "accounts", (collection) =>
    collection.find({ user: userId, type: "credit", status: "active" }).sort({ createdAt: -1 }).limit(20).explain(),
  );
  await report("budget uniqueness lookup", "budgets", (collection) =>
    collection.find({ user: userId, category: "Groceries", month: "2026-11" }).limit(1).explain(),
  );
  await report("links uniqueness lookup", "links", (collection) =>
    collection.find({ user: userId, institutionSlug: "northstar-bank" }).limit(1).explain(),
  );

  const indexes = await mongoose.connection.db
    .collection("transactions")
    .indexes();
  console.log(`transaction indexes: ${indexes.map((index) => index.name).join(", ")}`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
