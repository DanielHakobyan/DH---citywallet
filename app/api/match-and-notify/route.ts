import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { analyzeUser } from "@/lib/analyze-user";

// Haversine distance in km between two lat/lng points
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function POST(req: NextRequest) {
  try {
    const { merchantId, radiusKm = 10, nearbyEvent = null } = await req.json();
    if (!merchantId) return NextResponse.json({ error: "Missing merchantId" }, { status: 400 });

    const supabase = createServerSupabase();

    // 1. Fetch merchant
    const { data: merchant, error: merchantError } = await supabase
      .from("merchants").select("*").eq("id", merchantId).single();
    if (merchantError || !merchant) {
      return NextResponse.json({ error: "Merchant not found" }, { status: 404 });
    }

    // 2. Fetch all consenting users
    const { data: users, error: usersError } = await supabase
      .from("users").select("*").eq("location_consent", true);
    if (usersError || !users?.length) {
      return NextResponse.json({ error: "No users found — register a user account first" }, { status: 404 });
    }

    // 3. Deduplication: exclude users who already received an offer from this merchant today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const { data: todaysOffers } = await supabase
      .from("offers")
      .select("user_id")
      .eq("merchant_id", merchantId)
      .gte("expires_at", todayStart.toISOString())
      .in("status", ["pending", "accepted", "redeemed"]); // declined = reset, don't count

    const alreadySentToday = new Set((todaysOffers || []).map((o: any) => o.user_id));

    let eligibleUsers = users.filter((u: any) => !alreadySentToday.has(u.id));

    if (!eligibleUsers.length) {
      return NextResponse.json({
        error: "All matching users already received an offer from you today. Try again tomorrow.",
        deduped: true
      }, { status: 429 });
    }

    // 4. Proximity filter — only users within radiusKm of the merchant
    const merchantHasLocation = merchant.lat && merchant.lng && merchant.lat !== 0 && merchant.lng !== 0;

    if (merchantHasLocation) {
      const nearby = eligibleUsers.filter((u: any) => {
        const userLat = u.preferences?.last_lat;
        const userLng = u.preferences?.last_lng;
        if (!userLat || !userLng) return true; // include users with no location data (fallback)
        const dist = distanceKm(merchant.lat, merchant.lng, userLat, userLng);
        return dist <= radiusKm;
      });

      // Only apply proximity filter if it doesn't eliminate everyone
      if (nearby.length > 0) eligibleUsers = nearby;
    }

    // 5. Behavioral matching
    // We want to rank users based on their behavioral profile, not just stated preferences.
    // Instead of doing this via SQL (which is complex with JSON), we fetch basic profiles for eligible users.
    
    // We'll evaluate up to 20 users to save API time
    const evaluationPool = eligibleUsers.slice(0, 20);
    const scoredUsers = [];
    
    const merchantCat = merchant.category?.toLowerCase() || "";
    
    for (const u of evaluationPool) {
      // Is behavioral enabled?
      const behavioralEnabled = u.preferences?.behavioral_enabled !== false;
      let score = 0;
      let matchedByBehavior = false;
      
      if (behavioralEnabled) {
         let profile;
         try { profile = await analyzeUser(u.id); } catch { /* table might not exist */ }
         if (profile) {
            // Strong match: they spend a lot here
            if (profile.topCategories.includes(merchantCat)) {
               score += 10;
               matchedByBehavior = true;
            }
            // Discovery match: similar users like it
            else if (profile.neverTriedButSimilarUsers.includes(merchantCat)) {
               score += 5;
               matchedByBehavior = true;
            }
            
            // Penalty: they declined this category a lot
            if (profile.declinedCategories.includes(merchantCat)) {
               score -= 10;
            }
         }
      }
      
      // Fallback/additive: stated preferences
      const statedCats = (u.preferences?.categories || []).map((c: string) => c.toLowerCase());
      if (statedCats.includes(merchantCat)) {
        score += 5;
      }
      
      // We only include users who have at least *some* match (score > 0)
      if (score > 0) {
        scoredUsers.push({ user: u, score, matchedByBehavior });
      }
    }
    
    // Sort by score descending
    scoredUsers.sort((a, b) => b.score - a.score);
    
    // If no one matches specifically, fallback to random eligible users
    let targetUsers = scoredUsers.length > 0 
      ? scoredUsers.slice(0, 3).map(su => su.user) 
      : eligibleUsers.slice(0, 3);

    // 6. Generate personalized offer for each user
    const createdOffers: any[] = [];
    const errors: string[] = [];

    for (const user of targetUsers) {
      const now = new Date();
      const hour = now.getHours();
      const timeOfDay = hour < 6 ? "early morning" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "late night";
      const dayOfWeek = now.toLocaleDateString("en-US", { weekday: "long" });
      const userCategories = (user.preferences?.categories || []).join(", ");
      const userName = user.name || "there";
      const userFirstName = userName.split(" ")[0];

      // Build distance string if available
      let distanceStr = "";
      if (merchantHasLocation && user.preferences?.last_lat && user.preferences?.last_lng) {
        const dist = distanceKm(merchant.lat, merchant.lng, user.preferences.last_lat, user.preferences.last_lng);
        distanceStr = dist < 1 ? "less than 1km away" : `about ${dist.toFixed(1)}km away`;
      }

      // Behavioral profile
      let profile: Awaited<ReturnType<typeof analyzeUser>> | null = null;
      try { profile = await analyzeUser(user.id); } catch { /* table not ready */ }

      const behavioralSection = profile ? `
USER BEHAVIORAL PROFILE (last 30 days of real spending):
- Top spending categories: ${profile.topCategories.join(", ") || "unknown"}
- Avg spend per transaction: €${profile.avgSpend}
- Peak hours: ${profile.peakHours.join(", ") || "unknown"}
- Inferred behavioral traits: ${profile.inferredTraits.join(", ") || "none"}
- Categories similar users love that they haven't tried: ${profile.neverTriedButSimilarUsers.join(", ") || "none"}
- Declined offers for: ${profile.declinedCategories.join(", ") || "none"}` : "";

      const eventSection = nearbyEvent
        ? `\nCURRENT DEMAND CONTEXT:\n- Active event: ${nearbyEvent.name} (${nearbyEvent.attendeeEstimate} people, ${nearbyEvent.distanceMeters}m away, starts ${nearbyEvent.startTime})\n- Event type: ${nearbyEvent.category}\n- This is a HIGH DEMAND moment. Prioritize users moving slowly or near the event.`
        : "No special events. Normal personalization applies.";

      const prompt = `You are writing a SINGLE hyper-personalized push notification offer for ONE specific person. This is NOT a generic ad. It must feel like it was written exclusively for them.

ABOUT THIS PERSON:
- Name: ${userName} (address them by first name: ${userFirstName})
- Persona type: ${user.persona}
- Stated interests: ${userCategories}
- City: ${user.preferences?.city || "Stuttgart"}
- Right now it's: ${timeOfDay} on a ${dayOfWeek}
${distanceStr ? `- Distance to business: ${distanceStr}` : ""}
${eventSection}
${behavioralSection}

ABOUT THE BUSINESS SENDING THIS OFFER:
- Business: ${merchant.business_name}
- What they sell: ${merchant.category}
- Their campaign goal: ${merchant.rule || "Attract new customers with a compelling discount"}

YOUR TASK:
Write an offer that feels like it was written personally for ${userFirstName}.
- Use BEHAVIORAL DATA over stated preferences — if transactions show daily coffee, use that
- If they're price_sensitive, keep spend low and urgency high
- If merchant category is in neverTriedButSimilarUsers, frame as discovery
${distanceStr ? `- Mention the proximity naturally (they're ${distanceStr})` : ""}
- The "why" field must reference a behavioral signal ("you grab coffee every morning around this time")
- Never use: "exclusive", "limited time", "special offer", "deal"
- surprise_factor: true only if recommending outside their stated preferences based on behavioral data

Respond ONLY with raw JSON (no markdown, no code blocks):
{"headline":"max 8 words","body":"one punchy sentence","discount_percent":15,"why":"one sentence referencing a real behavioral signal","cta":"2-3 word action verb","surprise_factor":false,"color_theme":"warm|cool|energetic|cozy|urgent"}`;

      const aiRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.85,
          max_tokens: 350
        })
      });

      const aiData = await aiRes.json();
      const raw = aiData?.choices?.[0]?.message?.content || "{}";
      const clean = raw.replace(/```json/gi, "").replace(/```/g, "").trim();

      let parsed: any = {};
      try {
        parsed = JSON.parse(clean);
      } catch {
        errors.push(`Failed to parse AI for user ${user.id}`);
        parsed = {
          headline: `${merchant.business_name} is thinking of you, ${userFirstName}`,
          body: `Pop in to ${merchant.business_name} — it's a good ${timeOfDay} for it.`,
          discount_percent: 15,
          why: `You're nearby and love ${userCategories.split(",")[0]}.`,
          cta: "Check it out",
          color_theme: "warm",
          surprise_factor: false
        };
      }

      const discount = Math.min(Number(parsed.discount_percent || 15), 30);

      const { data, error } = await supabase.from("offers").insert({
        merchant_id: merchant.id,
        user_id: user.id,
        token: crypto.randomUUID(),
        expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        headline: parsed.headline || `${merchant.business_name} deal for ${userFirstName}`,
        body: parsed.body || "Exclusive local offer.",
        discount_percent: discount,
        status: "pending",
        context_used: {
          matched_by: "merchant_trigger",
          why: parsed.why || "",
          cta: parsed.cta || "Claim Now",
          color_theme: parsed.color_theme || "warm",
          distance: distanceStr || null,
          surprise_factor: parsed.surprise_factor ?? false,
        }
      }).select("*").single();

      if (data && !error) {
        createdOffers.push(data);
        console.log(`[match-and-notify] ✓ Offer sent to ${userFirstName} (${user.id})`);
      } else {
        const msg = `DB insert failed for user ${user.id}: ${error?.message} | code: ${error?.code}`;
        console.error("[match-and-notify]", msg);
        errors.push(msg);
      }
    }

    return NextResponse.json({
      matched: matchingUsers.length,
      offers_created: createdOffers,
      proximity_filtered: merchantHasLocation,
      radius_km: radiusKm,
      debug_errors: errors.length ? errors : undefined
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
