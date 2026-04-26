import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST(req: NextRequest) {
  try {
    const { merchantId, lat, lng, rule, category } = await req.json();
    if (!merchantId) return NextResponse.json({ error: "Missing merchantId" }, { status: 400 });

    const supabase = createServerSupabase();
    const update: Record<string, any> = {};
    if (lat != null) update.lat = lat;
    if (lng != null) update.lng = lng;
    if (rule != null) update.rule = rule;
    if (category != null) update.category = category;

    const { error } = await supabase.from("merchants").update(update).eq("id", merchantId);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
