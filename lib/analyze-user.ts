import { createServerSupabase } from "./supabase-server";

export interface BehavioralProfile {
  topCategories: string[];
  avgSpend: number;
  peakHours: string[];
  peakDays: string[];
  inferredTraits: string[];
  declinedCategories: string[];
  acceptedCategories: string[];
  acceptanceRate: number;
  neverTriedButSimilarUsers: string[];
}

export async function analyzeUser(userId: string): Promise<BehavioralProfile> {
  const supabase = createServerSupabase();

  // 1. Fetch last 30 days of transactions
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data: txns } = await supabase
    .from("user_transactions")
    .select("*")
    .eq("user_id", userId)
    .gte("transaction_time", since30);

  const transactions = txns ?? [];

  // 2. Fetch offer interactions
  const { data: offerRows } = await supabase
    .from("offers")
    .select("status, context_used")
    .eq("user_id", userId)
    .in("status", ["accepted", "redeemed", "declined"]);

  const offerInteractions = offerRows ?? [];

  // ── Spending patterns ──────────────────────────────────────────
  const categoryCount: Record<string, number> = {};
  const hourCount: Record<string, number> = {};
  const dayCount: Record<string, number> = {};
  let totalSpend = 0;

  for (const t of transactions) {
    categoryCount[t.merchant_category] = (categoryCount[t.merchant_category] ?? 0) + 1;
    hourCount[t.time_block] = (hourCount[t.time_block] ?? 0) + 1;
    dayCount[t.day_of_week] = (dayCount[t.day_of_week] ?? 0) + 1;
    totalSpend += Number(t.amount_eur ?? 0);
  }

  const topCategories = Object.entries(categoryCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => k);

  const avgSpend = transactions.length > 0 ? +(totalSpend / transactions.length).toFixed(2) : 0;

  const peakHours = Object.entries(hourCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k]) => k);

  const peakDays = Object.entries(dayCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([k]) => k);

  // ── Inferred traits ────────────────────────────────────────────
  const inferredTraits: string[] = [];
  const now = new Date();
  const last7Days = transactions.filter(
    (t) => new Date(t.transaction_time) > new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  );
  const last14Days = transactions.filter(
    (t) => new Date(t.transaction_time) > new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
  );

  // daily_coffee_buyer: coffee txn on 4+ of last 7 unique days
  const coffeeDays = new Set(
    last7Days
      .filter((t) => t.merchant_category === "coffee")
      .map((t) => new Date(t.transaction_time).toDateString())
  );
  if (coffeeDays.size >= 4) inferredTraits.push("daily_coffee_buyer");

  // price_sensitive: 80%+ transactions under €12
  const underTwelveCount = transactions.filter((t) => Number(t.amount_eur) < 12).length;
  if (transactions.length > 0 && underTwelveCount / transactions.length >= 0.8) inferredTraits.push("price_sensitive");

  // lunch_explorer: 5+ different lunch merchants
  const lunchMerchants = new Set(
    transactions.filter((t) => t.time_block === "lunch").map((t) => t.merchant_name)
  );
  if (lunchMerchants.size >= 5) inferredTraits.push("lunch_explorer");

  // weekend_inactive: fewer than 2 txns on last 4 weekend days
  const weekendDays = ["Saturday", "Sunday"];
  const last4Weekends = transactions.filter((t) => weekendDays.includes(t.day_of_week)).length;
  if (last4Weekends < 2) inferredTraits.push("weekend_inactive");

  // evening_social: 4+ evening/bar transactions in last 2 weeks
  const eveningSocial = last14Days.filter(
    (t) => t.time_block === "evening" || t.merchant_category === "drinks"
  ).length;
  if (eveningSocial >= 4) inferredTraits.push("evening_social");

  // health_conscious: has wellness/gym/salad transactions
  const healthCategories = ["wellness", "gym", "sports", "salad"];
  const hasHealth = transactions.some((t) => healthCategories.includes(t.merchant_category));
  if (hasHealth) inferredTraits.push("health_conscious");

  // sweet_tooth: bakery/dessert 3+/week avg
  const sweetCount = transactions.filter((t) =>
    ["bakery", "dessert", "cafe"].includes(t.merchant_category)
  ).length;
  if (sweetCount / 4 >= 3) inferredTraits.push("sweet_tooth"); // over 4 weeks

  // ── Offer learning ─────────────────────────────────────────────
  const declinedCatCount: Record<string, number> = {};
  const acceptedCatCount: Record<string, number> = {};
  let accepted = 0;

  for (const o of offerInteractions) {
    const cat = o.context_used?.merchant_category ?? "";
    if (o.status === "declined") {
      declinedCatCount[cat] = (declinedCatCount[cat] ?? 0) + 1;
    } else {
      acceptedCatCount[cat] = (acceptedCatCount[cat] ?? 0) + 1;
      accepted++;
    }
  }

  const declinedCategories = Object.entries(declinedCatCount)
    .filter(([, count]) => count >= 2)
    .map(([k]) => k);

  const acceptedCategories = Object.entries(acceptedCatCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k]) => k);

  const acceptanceRate =
    offerInteractions.length > 0 ? +(accepted / offerInteractions.length).toFixed(2) : 0.5;

  // ── Collaborative filtering ────────────────────────────────────
  // Find users who share topCategories and see what else they buy
  let neverTriedButSimilarUsers: string[] = [];
  if (topCategories.length > 0) {
    // Get users who also spend heavily in the same top category
    const { data: similarUserTxns } = await supabase
      .from("user_transactions")
      .select("user_id, merchant_category")
      .eq("merchant_category", topCategories[0])
      .neq("user_id", userId)
      .limit(200);

    if (similarUserTxns?.length) {
      const similarUserIds = [...new Set(similarUserTxns.map((t: any) => t.user_id))].slice(0, 20);

      // Fetch ALL categories those similar users transact in
      const { data: similarAllTxns } = await supabase
        .from("user_transactions")
        .select("merchant_category")
        .in("user_id", similarUserIds);

      const similarCatCount: Record<string, number> = {};
      for (const t of similarAllTxns ?? []) {
        similarCatCount[t.merchant_category] = (similarCatCount[t.merchant_category] ?? 0) + 1;
      }

      // Categories they frequently use that this user hasn't tried
      const userCategories = new Set(transactions.map((t) => t.merchant_category));
      neverTriedButSimilarUsers = Object.entries(similarCatCount)
        .sort((a, b) => b[1] - a[1])
        .filter(([cat]) => !userCategories.has(cat))
        .slice(0, 3)
        .map(([cat]) => cat);
    }
  }

  return {
    topCategories,
    avgSpend,
    peakHours,
    peakDays,
    inferredTraits,
    declinedCategories,
    acceptedCategories,
    acceptanceRate,
    neverTriedButSimilarUsers,
  };
}
