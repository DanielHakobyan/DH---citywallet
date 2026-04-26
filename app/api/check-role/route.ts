import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { id, email } = await req.json();
    if (!id || !email) return NextResponse.json({ error: "Missing id or email" }, { status: 400 });

    const supabase = createServerSupabase();

    // Check users table
    const { data: userRow } = await supabase.from("users").select("id").eq("id", id).single();
    if (userRow) {
      return NextResponse.json({ role: "user", id: userRow.id });
    }

    // Check merchants table
    const { data: merchantRow } = await supabase.from("merchants").select("id, rule").eq("email", email).single();
    if (merchantRow) {
      return NextResponse.json({ 
        role: "merchant", 
        id: merchantRow.id,
        setup_complete: merchantRow.rule && merchantRow.rule !== "Pending setup"
      });
    }

    return NextResponse.json({ role: "none" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
