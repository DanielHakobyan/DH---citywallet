import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

    const supabase = createServerSupabase();

    // Fetch ALL pending, non-expired offers for this user (both AI-generated and merchant-triggered)
    // Using simple filters only — no JSONB operators to avoid PostgREST syntax issues
    const { data: offers, error } = await supabase
      .from("offers")
      .select("*, merchants(*)")
      .eq("user_id", userId)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .limit(10);

    if (error) {
      console.error("[check-notifications] error:", error.message);
      return NextResponse.json({ offer: null, all: [] });
    }

    if (!offers?.length) {
      return NextResponse.json({ offer: null, all: [] });
    }

    // Prioritize merchant-triggered offers
    const merchantOffer = offers.find(o => o.context_used?.matched_by === "merchant_trigger");
    const primary = merchantOffer ?? offers[0];

    return NextResponse.json({ 
      offer: primary,
      merchant: primary.merchants,
      all: offers,
      unread_count: offers.length
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
