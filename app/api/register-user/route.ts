import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { id, email, name, persona, location_consent, preferences } = await req.json();
    const supabase = createServerSupabase();

    const { data: existing } = await supabase.from("users").select("id").eq("email", email).single();
    if (existing && existing.id !== id) {
      await supabase.from("users").delete().eq("email", email);
    }

    const { data, error } = await supabase.from("users").insert({
      id, email, name, persona, location_consent, preferences
    }).select("*").single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Auto-seed 30 days of persona-based transaction history (fire and forget)
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    fetch(`${baseUrl}/api/seed-transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: id })
    }).catch(() => {/* silent */});

    return NextResponse.json({ user: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
