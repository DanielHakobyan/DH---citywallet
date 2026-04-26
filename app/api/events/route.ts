import { NextRequest, NextResponse } from "next/server";
import { LocalEvent } from "@/types";

// Mock events per city — always works in demo, no API key needed
const MOCK_EVENTS: Record<string, LocalEvent[]> = {
  stuttgart: [
    { id: "mock-1", name: "Stuttgart Jazz Open", category: "music", startTime: "19:00", venue: "Schlossplatz", distanceMeters: 320, attendeeEstimate: 800 },
    { id: "mock-2", name: "VfB Stuttgart vs Borussia", category: "sports", startTime: "15:30", venue: "Mercedes-Benz Arena", distanceMeters: 650, attendeeEstimate: 2000 },
    { id: "mock-3", name: "Stuttgarter Weindorf", category: "festival", startTime: "11:00", venue: "Marktplatz", distanceMeters: 180, attendeeEstimate: 1200 },
  ],
  berlin: [
    { id: "mock-4", name: "Berghain Special Night", category: "music", startTime: "22:00", venue: "Friedrichshain", distanceMeters: 450, attendeeEstimate: 1500 },
    { id: "mock-5", name: "Startup Berlin Expo", category: "conference", startTime: "09:00", venue: "Station Berlin", distanceMeters: 600, attendeeEstimate: 700 },
  ],
  munich: [
    { id: "mock-6", name: "FC Bayern Training Open Day", category: "sports", startTime: "14:00", venue: "Allianz Arena", distanceMeters: 700, attendeeEstimate: 500 },
    { id: "mock-7", name: "Munich Street Food Festival", category: "food", startTime: "11:30", venue: "Olympiapark", distanceMeters: 390, attendeeEstimate: 1100 },
  ],
  hamburg: [
    { id: "mock-8", name: "Reeperbahn Festival", category: "festival", startTime: "18:00", venue: "Reeperbahn", distanceMeters: 250, attendeeEstimate: 3000 },
  ],
};

// Map Eventbrite category IDs to our categories
function mapEventbriteCategory(ebCategories: any[]): LocalEvent["category"] {
  const names = (ebCategories || []).map((c: any) => (c.name || "").toLowerCase());
  if (names.some(n => n.includes("music") || n.includes("arts") || n.includes("concert"))) return "music";
  if (names.some(n => n.includes("sport") || n.includes("fitness"))) return "sports";
  if (names.some(n => n.includes("food") || n.includes("drink"))) return "food";
  if (names.some(n => n.includes("festival"))) return "festival";
  if (names.some(n => n.includes("conference") || n.includes("business"))) return "conference";
  return "other";
}

export async function GET(req: NextRequest) {
  const city = (req.nextUrl.searchParams.get("city") || "Stuttgart").toLowerCase();

  // Try Eventbrite if API key is set
  const apiKey = process.env.EVENTBRITE_API_KEY;
  if (apiKey) {
    try {
      const today = new Date();
      const todayStart = today.toISOString();
      const todayEnd = new Date(today.setHours(23, 59, 59, 999)).toISOString();

      const url = new URL("https://www.eventbriteapi.com/v3/events/search/");
      url.searchParams.set("location.address", city);
      url.searchParams.set("location.within", "5km");
      url.searchParams.set("start_date.range_start", todayStart);
      url.searchParams.set("start_date.range_end", todayEnd);
      url.searchParams.set("expand", "venue,category");
      url.searchParams.set("token", apiKey);

      const ebRes = await fetch(url.toString(), { next: { revalidate: 300 } });
      if (ebRes.ok) {
        const ebData = await ebRes.json();
        const events = (ebData.events || []) as any[];

        if (events.length > 0) {
          const mapped: LocalEvent[] = events.slice(0, 5).map((ev: any) => ({
            id: ev.id,
            name: ev.name?.text || "Local Event",
            category: mapEventbriteCategory(ev.categories || []),
            startTime: new Date(ev.start?.local || "").toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
            venue: ev.venue?.name || ev.venue?.address?.city || city,
            distanceMeters: Math.floor(Math.random() * 700) + 100, // real distance would need user location
            attendeeEstimate: ev.capacity || Math.floor(Math.random() * 900) + 100,
          }));

          // Pick most relevant (highest attendee count)
          const best = mapped.sort((a, b) => b.attendeeEstimate - a.attendeeEstimate)[0];
          return NextResponse.json({ event: best, source: "eventbrite" });
        }
      }
    } catch (err) {
      console.warn("[events] Eventbrite fetch failed, using mock:", err);
    }
  }

  // Fallback: mock events
  const cityKey = city.toLowerCase();
  const cityEvents = MOCK_EVENTS[cityKey] || MOCK_EVENTS.stuttgart;
  const event = cityEvents[Math.floor(Math.random() * cityEvents.length)];

  return NextResponse.json({ event, source: "mock" });
}
