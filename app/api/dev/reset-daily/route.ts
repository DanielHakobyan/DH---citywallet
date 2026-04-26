import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

// DEV ONLY — resets the daily deduplication window for a merchant
// so you can re-trigger "Find me customers now" during testing
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not available in production" }, { status: 403 });
  }

  const { merchantId } = await req.json();
  const supabase = createServerSupabase();

  // Set all pending offers from this merchant to 'declined'
  // so the deduplication query (which only counts pending/active offers today) skips them
  const { error, count } = await supabase
    .from("offers")
    .update({ status: "declined" })
    .eq("merchant_id", merchantId)
    .eq("status", "pending");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, reset_count: count, message: "Daily limit reset — you can send offers again." });
}
