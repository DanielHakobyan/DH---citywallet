import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";

export async function POST() {
  const supabase = createServerSupabase();
  const merchants = [
    { email: "cafe@citywallet.local", business_name: "Cafe Muller", category: "coffee", city: "Stuttgart", address: "Konigstrasse 1", lat: 48.7758, lng: 9.1829, rule: "Fill quiet afternoon 2-5pm, max 15% off, we have phone charging spots", active: true },
    { email: "pasta@citywallet.local", business_name: "Pasta Bella", category: "food", city: "Stuttgart", address: "Marktplatz 2", lat: 48.7784, lng: 9.18, rule: "Lunch crowd 11am-2pm, max 20% off pasta specials", active: true },
    { email: "sport@citywallet.local", business_name: "SportScheck", category: "sports", city: "Stuttgart", address: "Hauptstatter Str. 3", lat: 48.774, lng: 9.177, rule: "Weekend slow, max 10% off accessories", active: true },
    { email: "wellness@citywallet.local", business_name: "Wellness Hub", category: "wellness", city: "Stuttgart", address: "Calwer Str. 4", lat: 48.78, lng: 9.185, rule: "Monday mornings dead, max 25% off first visit", active: true },
    { email: "brauhaus@citywallet.local", business_name: "Brauhaus Stuttgart", category: "drinks", city: "Stuttgart", address: "Rotebuhlplatz 5", lat: 48.772, lng: 9.181, rule: "Happy hour boost 5-7pm, max 15% off", active: true }
  ];
  const { data, error } = await supabase.from("merchants").upsert(merchants, { onConflict: "email" }).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, merchants: data });
}
