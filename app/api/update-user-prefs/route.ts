import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { userId, behavioral_enabled } = await req.json();
    if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

    const supabase = createServerSupabase();

    // Get current preferences
    const { data: user } = await supabase.from("users").select("preferences").eq("id", userId).single();
    
    const updatedPrefs = { 
      ...(user?.preferences ?? {}), 
      behavioral_enabled: behavioral_enabled 
    };

    // Update with service role to bypass RLS if needed
    const { error } = await supabase.from("users").update({ preferences: updatedPrefs }).eq("id", userId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
