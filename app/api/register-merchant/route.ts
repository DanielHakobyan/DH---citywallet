import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { id, email, business_name } = await req.json();
    const supabase = createServerSupabase();

    // Self-healing: if the merchant was manually deleted from Supabase Auth but left in the public table
    const { data: existing } = await supabase.from("merchants").select("id").eq("email", email).single();
    if (existing && existing.id !== id) {
      await supabase.from("merchants").delete().eq("email", email);
    }

    const { data, error } = await supabase.from("merchants").insert({
      id,
      email,
      business_name,
      active: true,
      category: "Pending",
      city: "Pending",
      address: "Pending",
      rule: "Pending setup",
      lat: 0,
      lng: 0
    }).select("*").single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ merchant: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
