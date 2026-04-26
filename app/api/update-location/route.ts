import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { userId, lat, lng } = await req.json();
    if (!userId || lat == null || lng == null) {
      return NextResponse.json({ error: "Missing userId, lat, or lng" }, { status: 400 });
    }

    const supabase = createServerSupabase();

    // Merge location into the existing preferences JSONB
    const { data: user } = await supabase.from("users").select("preferences").eq("id", userId).single();
    const updatedPrefs = { ...(user?.preferences ?? {}), last_lat: lat, last_lng: lng, location_updated_at: new Date().toISOString() };

    await supabase.from("users").update({ preferences: updatedPrefs }).eq("id", userId);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
