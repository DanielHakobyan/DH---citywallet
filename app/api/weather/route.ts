import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const city = req.nextUrl.searchParams.get("city") ?? "Stuttgart";
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return NextResponse.json({ temp: 15, feelsLike: 15, description: "clear", isRaining: false });
  const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${key}`);
  const data = await res.json();
  return NextResponse.json({
    temp: data.main?.temp ?? 15,
    feelsLike: data.main?.feels_like ?? 15,
    description: data.weather?.[0]?.description ?? "clear",
    isRaining: (data.weather ?? []).some((w: { main?: string }) => w.main?.toLowerCase().includes("rain"))
  });
}
