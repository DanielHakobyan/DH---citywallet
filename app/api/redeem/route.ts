import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  const { token } = (await req.json()) as { token: string };
  const supabase = createServerSupabase();
  const { data: offer, error } = await supabase.from("offers").select("*, merchants(business_name)").eq("token", token).single();
  if (error || !offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  if (offer.status === "redeemed") return NextResponse.json({ error: "Already redeemed" }, { status: 400 });
  if (new Date(offer.expires_at).getTime() < Date.now()) return NextResponse.json({ error: "expired" }, { status: 400 });
  const { error: updateError } = await supabase.from("offers").update({ status: "redeemed" }).eq("id", offer.id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
  const savedAmount = Math.round((offer.discount_percent / 100) * 20 * 100) / 100;
  return NextResponse.json({ success: true, merchantName: offer.merchants.business_name, discountPercent: offer.discount_percent, savedAmount });
}
