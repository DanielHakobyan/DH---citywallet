import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

    const supabase = createServerSupabase();
    const { data, error } = await supabase
      .from("users")
      .select("id, name, preferences")
      .eq("id", userId)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
