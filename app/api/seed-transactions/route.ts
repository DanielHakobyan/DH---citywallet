import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

type PersonaConfig = {
  categories: { cat: string; name: string; minAmt: number; maxAmt: number; timeBlocks: string[]; daysWeight: Record<string, number> }[];
  transactionsPerWeek: number;
};

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TIME_BLOCKS = ["morning", "lunch", "afternoon", "evening"];

const PERSONA_CONFIGS: Record<string, PersonaConfig> = {
  student: {
    transactionsPerWeek: 9,
    categories: [
      { cat: "coffee", name: "Campus Café", minAmt: 2.5, maxAmt: 5, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 3, Tuesday: 3, Wednesday: 3, Thursday: 3, Friday: 2, Saturday: 1, Sunday: 1 } },
      { cat: "fast_food", name: "Burger King", minAmt: 4, maxAmt: 8, timeBlocks: ["lunch", "afternoon"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 3, Saturday: 2, Sunday: 1 } },
      { cat: "bakery", name: "City Bakery", minAmt: 2, maxAmt: 5, timeBlocks: ["morning", "lunch"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 1, Sunday: 1 } },
      { cat: "food", name: "Campus Mensa", minAmt: 3, maxAmt: 7, timeBlocks: ["lunch"], daysWeight: { Monday: 3, Tuesday: 3, Wednesday: 3, Thursday: 3, Friday: 2, Saturday: 0, Sunday: 0 } },
      { cat: "bookstore", name: "Thalia Books", minAmt: 10, maxAmt: 25, timeBlocks: ["afternoon"], daysWeight: { Monday: 1, Tuesday: 1, Wednesday: 1, Thursday: 1, Friday: 1, Saturday: 2, Sunday: 0 } },
    ],
  },
  commuter: {
    transactionsPerWeek: 7,
    categories: [
      { cat: "coffee", name: "Starbucks", minAmt: 3, maxAmt: 5.5, timeBlocks: ["morning"], daysWeight: { Monday: 3, Tuesday: 3, Wednesday: 3, Thursday: 3, Friday: 3, Saturday: 0, Sunday: 0 } },
      { cat: "food", name: "Subway", minAmt: 7, maxAmt: 12, timeBlocks: ["lunch"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 0, Sunday: 0 } },
      { cat: "fast_food", name: "McDonald's", minAmt: 5, maxAmt: 9, timeBlocks: ["lunch", "afternoon"], daysWeight: { Monday: 1, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 1, Saturday: 0, Sunday: 0 } },
      { cat: "drinks", name: "Vapiano Bar", minAmt: 8, maxAmt: 18, timeBlocks: ["evening"], daysWeight: { Monday: 0, Tuesday: 0, Wednesday: 1, Thursday: 1, Friday: 3, Saturday: 2, Sunday: 0 } },
      { cat: "shopping", name: "Zara", minAmt: 20, maxAmt: 60, timeBlocks: ["afternoon"], daysWeight: { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 1, Friday: 1, Saturday: 3, Sunday: 0 } },
    ],
  },
  tourist: {
    transactionsPerWeek: 12,
    categories: [
      { cat: "food", name: "Restaurant Mitte", minAmt: 18, maxAmt: 35, timeBlocks: ["lunch", "evening"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 3, Saturday: 4, Sunday: 4 } },
      { cat: "coffee", name: "Café am See", minAmt: 4, maxAmt: 8, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 3, Sunday: 3 } },
      { cat: "shopping", name: "Souvenir Shop", minAmt: 12, maxAmt: 40, timeBlocks: ["afternoon"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 3, Sunday: 3 } },
      { cat: "drinks", name: "Berliner Bar", minAmt: 12, maxAmt: 28, timeBlocks: ["evening"], daysWeight: { Monday: 1, Tuesday: 1, Wednesday: 2, Thursday: 2, Friday: 3, Saturday: 4, Sunday: 3 } },
      { cat: "wellness", name: "Stadtbad Spa", minAmt: 15, maxAmt: 30, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 1, Tuesday: 1, Wednesday: 1, Thursday: 1, Friday: 1, Saturday: 2, Sunday: 2 } },
    ],
  },
  business: {
    transactionsPerWeek: 8,
    categories: [
      { cat: "coffee", name: "Café Einstein", minAmt: 8, maxAmt: 18, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 3, Tuesday: 3, Wednesday: 3, Thursday: 3, Friday: 2, Saturday: 0, Sunday: 0 } },
      { cat: "food", name: "Lutter & Wegner", minAmt: 25, maxAmt: 55, timeBlocks: ["lunch"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 0, Sunday: 0 } },
      { cat: "drinks", name: "Bar am Potsdamer", minAmt: 18, maxAmt: 35, timeBlocks: ["evening"], daysWeight: { Monday: 0, Tuesday: 0, Wednesday: 1, Thursday: 2, Friday: 3, Saturday: 1, Sunday: 0 } },
      { cat: "shopping", name: "Boss Store", minAmt: 80, maxAmt: 200, timeBlocks: ["afternoon"], daysWeight: { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 1, Friday: 1, Saturday: 2, Sunday: 0 } },
    ],
  },
  local: {
    transactionsPerWeek: 8,
    categories: [
      { cat: "coffee", name: "Kiez Café", minAmt: 2.5, maxAmt: 5, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 2, Sunday: 1 } },
      { cat: "food", name: "Lieblingsrestaurant", minAmt: 10, maxAmt: 20, timeBlocks: ["lunch", "evening"], daysWeight: { Monday: 1, Tuesday: 2, Wednesday: 1, Thursday: 2, Friday: 2, Saturday: 3, Sunday: 2 } },
      { cat: "drinks", name: "Stammkneipe", minAmt: 8, maxAmt: 22, timeBlocks: ["evening"], daysWeight: { Monday: 0, Tuesday: 0, Wednesday: 1, Thursday: 1, Friday: 2, Saturday: 3, Sunday: 2 } },
      { cat: "wellness", name: "Fitnessstudio", minAmt: 10, maxAmt: 25, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 2, Tuesday: 0, Wednesday: 2, Thursday: 0, Friday: 2, Saturday: 1, Sunday: 0 } },
      { cat: "shopping", name: "Wochenmarkt", minAmt: 8, maxAmt: 30, timeBlocks: ["morning", "afternoon"], daysWeight: { Monday: 1, Tuesday: 0, Wednesday: 1, Thursday: 0, Friday: 1, Saturday: 3, Sunday: 1 } },
      { cat: "fast_food", name: "Döner Kebab", minAmt: 5, maxAmt: 9, timeBlocks: ["lunch", "afternoon"], daysWeight: { Monday: 1, Tuesday: 1, Wednesday: 1, Thursday: 1, Friday: 2, Saturday: 1, Sunday: 0 } },
    ],
  },
};

function rand(min: number, max: number) {
  return +(Math.random() * (max - min) + min).toFixed(2);
}

function weightedRandom(weights: Record<string, number>): string {
  const total = Object.values(weights).reduce((s, w) => s + w, 0);
  if (total === 0) return Object.keys(weights)[0];
  let r = Math.random() * total;
  for (const [key, w] of Object.entries(weights)) {
    r -= w;
    if (r <= 0) return key;
  }
  return Object.keys(weights)[0];
}

const TIME_BLOCK_HOURS: Record<string, [number, number]> = {
  morning: [7, 11],
  lunch: [12, 14],
  afternoon: [14, 18],
  evening: [18, 23],
};

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

    const supabase = createServerSupabase();

    // Get persona
    const { data: user } = await supabase.from("users").select("persona").eq("id", userId).single();
    const persona = (user?.persona ?? "local").toLowerCase();
    const config = PERSONA_CONFIGS[persona] ?? PERSONA_CONFIGS.local;

    // Generate 30 days of transactions
    const rows: any[] = [];
    const now = new Date();

    for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
      const date = new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000);
      const dayName = DAYS[date.getDay() === 0 ? 6 : date.getDay() - 1]; // Mon=0

      // Determine how many transactions this day (probabilistic)
      const txnsThisDay = Math.random() < config.transactionsPerWeek / 7 ? Math.ceil(Math.random() * 2) : 0;

      for (let i = 0; i < txnsThisDay; i++) {
        // Pick a category weighted by day
        const eligible = config.categories.filter((c) => (c.daysWeight[dayName] ?? 0) > 0);
        if (!eligible.length) continue;
        const weights: Record<string, number> = {};
        eligible.forEach((c, idx) => { weights[String(idx)] = c.daysWeight[dayName] ?? 1; });
        const pickedIdx = Number(weightedRandom(weights));
        const catConfig = eligible[pickedIdx];

        const timeBlock = catConfig.timeBlocks[Math.floor(Math.random() * catConfig.timeBlocks.length)];
        const [hMin, hMax] = TIME_BLOCK_HOURS[timeBlock];
        const hour = Math.floor(Math.random() * (hMax - hMin) + hMin);
        const minute = Math.floor(Math.random() * 60);
        const txDate = new Date(date);
        txDate.setHours(hour, minute, 0, 0);

        rows.push({
          user_id: userId,
          merchant_category: catConfig.cat,
          merchant_name: catConfig.name,
          amount_eur: rand(catConfig.minAmt, catConfig.maxAmt),
          transaction_time: txDate.toISOString(),
          day_of_week: dayName,
          time_block: timeBlock,
        });
      }
    }

    // Clear old seeded transactions and insert fresh ones
    await supabase.from("user_transactions").delete().eq("user_id", userId);
    const { error } = await supabase.from("user_transactions").insert(rows);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, seeded: rows.length, persona });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
