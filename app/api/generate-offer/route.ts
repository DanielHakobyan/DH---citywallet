import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { analyzeUser } from "@/lib/analyze-user";
import { ContextSignals } from "@/types";

const parseMaxDiscount = (rule: string) => Number(rule.match(/max\s+(\d+)%/i)?.[1] ?? 20);

export async function POST(req: NextRequest) {
  const { userId, contextSignals, merchantId } = (await req.json()) as {
    userId?: string;
    contextSignals: ContextSignals;
    merchantId?: string;
  };
  const preview = req.nextUrl.searchParams.get("preview") === "true";
  const supabase = createServerSupabase();

  let user: any = null;
  let userError: any = null;
  if (preview) {
    const { data: fallbackUser, error } = await supabase.from("users").select("*").limit(1).single();
    user = fallbackUser;
    userError = error;
  } else {
    const result = await supabase.from("users").select("*").eq("id", userId).single();
    user = result.data;
    userError = result.error;
  }
  if (userError) return NextResponse.json({ error: userError.message }, { status: 400 });

  let categories: string[] = user.preferences?.categories ?? ["coffee"];

  let merchantQuery = supabase.from("merchants").select("*").eq("active", true);
  let merchantsRes = merchantId
    ? await merchantQuery.eq("id", merchantId)
    : await merchantQuery.in("category", categories);

  if (!merchantsRes.data || merchantsRes.data.length === 0) {
    merchantsRes = await supabase.from("merchants").select("*").eq("active", true);
  }

  if (merchantsRes.error || !merchantsRes.data?.length) {
    return NextResponse.json({ error: "No merchants available." }, { status: 400 });
  }

  const merchants = merchantsRes.data;
  const merchant = merchants[Math.floor(Math.random() * merchants.length)];

  // Behavioral analysis (non-blocking — falls back to empty profile if disabled or table not ready)
  let profile: Awaited<ReturnType<typeof analyzeUser>> | null = null;
  const behavioralEnabled = user.preferences?.behavioral_enabled !== false;
  if (!preview && userId && behavioralEnabled) {
    try { profile = await analyzeUser(userId); } catch { /* table might not exist yet */ }
  }

  const userName = user.name || "there";
  const userFirstName = userName.split(" ")[0];
  const now = new Date();
  const hour = now.getHours();
  const timeOfDay = hour < 6 ? "early morning" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "late night";
  const dayOfWeek = now.toLocaleDateString("en-US", { weekday: "long" });
  const motionContext = contextSignals.motion === "strolling"
    ? "casually strolling (3–5 km/h), relaxed and browsing"
    : contextSignals.motion === "idle"
    ? "stationary — either waiting somewhere or resting"
    : "moving quickly, probably in transit";
  const batteryContext = contextSignals.battery.low
    ? "battery is low (under 20%) — they may be in a hurry"
    : contextSignals.battery.charging
    ? "phone is charging — they're settled somewhere"
    : "phone battery is fine";
  const weatherContext = `${contextSignals.weather.temp}°C, ${contextSignals.weather.description}, feels like ${contextSignals.weather.feelsLike}°C`;

  const behavioralSection = profile ? `
USER BEHAVIORAL PROFILE (last 30 days of real spending):
- Top spending categories: ${profile.topCategories.join(", ") || "unknown"}
- Average spend per transaction: €${profile.avgSpend}
- Most active hours: ${profile.peakHours.join(", ") || "unknown"}
- Most active days: ${profile.peakDays.join(", ") || "unknown"}
- Inferred behavioral traits: ${profile.inferredTraits.join(", ") || "none detected"}
- Categories they previously declined offers for: ${profile.declinedCategories.join(", ") || "none"}
- Categories they accepted offers for: ${profile.acceptedCategories.join(", ") || "none"}
- Categories they NEVER tried but similar users love: ${profile.neverTriedButSimilarUsers.join(", ") || "none"}
- Offer acceptance rate: ${(profile.acceptanceRate * 100).toFixed(0)}%` : "";

  const nearbyEvent = contextSignals.nearbyEvent;
  const eventSection = nearbyEvent
    ? `\nNEARBY EVENT RIGHT NOW:\n- Event: ${nearbyEvent.name}\n- Type: ${nearbyEvent.category}\n- Distance: ${nearbyEvent.distanceMeters}m away\n- Starts: ${nearbyEvent.startTime}\n- Expected crowd: ~${nearbyEvent.attendeeEstimate} people`
    : "";

  const prompt = `You are a hyper-personalization engine for a city wallet app.
Your job is to find the ONE offer this specific person needs RIGHT NOW — even if they never explicitly asked for it.

PERSON:
- Name: ${userName} (use first name: ${userFirstName})
- Stated persona: ${user.persona}
- Stated interests: ${categories.join(", ")}
- City: ${user.preferences?.city || "Stuttgart"}

LIVE CONTEXT RIGHT NOW:
- It's ${timeOfDay} on ${dayOfWeek}
- Movement: ${motionContext}
- Weather: ${weatherContext}
- Battery: ${batteryContext}
${eventSection}
${behavioralSection}

AVAILABLE MERCHANT:
- Name: ${merchant.business_name}
- Category: ${merchant.category}
- Campaign: ${merchant.rule || "Great local deals"}

IMPORTANT RULES:
- Do NOT just match stated category to category — use behavioral signals
- If user is 'price_sensitive', keep discount and implied spend low
- If they declined this category 3+ times, offer a different angle
- If it's their peak hour, urgency framing works
- If merchant category is in neverTriedButSimilarUsers, frame as discovery: "Something different today?"
- The headline must feel like it was written by someone who knows this person
- Never use: "exclusive", "limited time", "special offer", "deal"
- surprise_factor = true only if recommending outside their stated preferences based on behavioral data
- If there's a nearby event: big sports → people want drinks/food BEFORE it starts; festival → offer escape (quiet cafe) or lean in (street food); conference → professional tone, quality coffee, quick service. Mention the event SUBTLY if relevant: "Before the match kicks off..." or "Taking a break from the festival?"

Respond ONLY with raw JSON, no markdown:
{"headline":"max 8 words, feels personal","body":"one natural sentence","discount_percent":15,"cta":"2-3 words","why":"one sentence — which behavioral signal triggered this","surprise_factor":false,"color_theme":"warm|cool|energetic|cozy|urgent"}`;

  const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: [{ role: "user", content: prompt }], temperature: 0.8, max_tokens: 350 }),
  });
  const aiData = await aiRes.json();
  const content = aiData?.choices?.[0]?.message?.content || "{}";
  const cleanContent = content.replace(/```json/i, "").replace(/```/g, "").trim();
  let parsed: any = {};
  try { parsed = JSON.parse(cleanContent); } catch { console.error("Groq parse fail:", cleanContent); }

  const discount = Math.min(Number(parsed.discount_percent ?? 10), parseMaxDiscount(merchant.rule || "20%"));

  if (preview) {
    return NextResponse.json({
      offer: {
        id: "preview-offer",
        token: crypto.randomUUID(),
        expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        headline: parsed.headline ?? "Perfect city pick for now",
        body: parsed.body ?? "Limited-time offer nearby.",
        discount_percent: discount,
        context_used: {
          matched_by: "user_trigger",
          why: parsed.why ?? "Context aligns with merchant goals.",
          cta: parsed.cta ?? "Claim now",
          color_theme: parsed.color_theme ?? "cool",
          surprise_factor: parsed.surprise_factor ?? false,
        },
        status: "pending",
      },
      merchant,
      context: contextSignals,
    });
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

  const { data: offer, error: offerError } = await supabase
    .from("offers")
    .insert({
      merchant_id: merchant.id,
      user_id: user.id,
      token,
      expires_at: expiresAt,
      headline: parsed.headline ?? "Perfect city pick for now",
      body: parsed.body ?? "Limited-time offer nearby.",
      discount_percent: discount,
      status: "pending",
      context_used: {
        ...contextSignals,
        matched_by: "user_trigger",
        color_theme: parsed.color_theme ?? "cool",
        why: parsed.why ?? "Context aligns with merchant goals.",
        cta: parsed.cta ?? "Claim now",
        surprise_factor: parsed.surprise_factor ?? false,
      },
    })
    .select("*")
    .single();

  if (offerError) return NextResponse.json({ error: offerError.message }, { status: 500 });
  return NextResponse.json({ offer, merchant, context: contextSignals });
}
