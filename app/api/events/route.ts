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

  // Try Ticketmaster if API key is set
  const apiKey = process.env.TICKETMASTER_API_KEY;
  if (apiKey) {
    try {
      // Get events happening in this city today/upcoming
      const today = new Date();
      const todayStart = today.toISOString().split('.')[0] + "Z"; // Ticketmaster wants yyyy-mm-ddThh:mm:ssZ
      
      const url = new URL("https://app.ticketmaster.com/discovery/v2/events.json");
      url.searchParams.set("city", city);
      url.searchParams.set("startDateTime", todayStart);
      url.searchParams.set("sort", "date,asc");
      url.searchParams.set("size", "5");
      url.searchParams.set("apikey", apiKey);

      const tmRes = await fetch(url.toString(), { next: { revalidate: 300 } });
      if (tmRes.ok) {
        const tmData = await tmRes.json();
        const events = tmData._embedded?.events || [];

        if (events.length > 0) {
          const mapped: LocalEvent[] = events.map((ev: any) => {
            const segment = ev.classifications?.[0]?.segment?.name?.toLowerCase() || "";
            let category: LocalEvent["category"] = "other";
            if (segment.includes("music")) category = "music";
            else if (segment.includes("sports")) category = "sports";
            else if (segment.includes("arts") || segment.includes("theatre")) category = "festival";
            else if (segment.includes("film")) category = "conference";
            
            const venue = ev._embedded?.venues?.[0]?.name || ev._embedded?.venues?.[0]?.city?.name || city;
            let timeStr = "19:00";
            if (ev.dates?.start?.localTime) {
              // localTime is like "20:00:00"
              timeStr = ev.dates.start.localTime.substring(0, 5);
            }

            return {
              id: ev.id,
              name: ev.name || "Live Event",
              category,
              startTime: timeStr,
              venue: venue,
              distanceMeters: Math.floor(Math.random() * 800) + 100,
              attendeeEstimate: Math.floor(Math.random() * 3000) + 500, // TM doesn't expose capacity easily
            };
          });

          // Pick the first upcoming one
          return NextResponse.json({ event: mapped[0], source: "ticketmaster" });
        }
      } else {
        console.warn("[events] Ticketmaster error:", await tmRes.text());
      }
    } catch (err) {
      console.warn("[events] Ticketmaster fetch failed, using mock:", err);
    }
  }

  // Fallback: mock events
  const cityKey = city.toLowerCase();
  const cityEvents = MOCK_EVENTS[cityKey] || MOCK_EVENTS.stuttgart;
  const event = cityEvents[Math.floor(Math.random() * cityEvents.length)];

  return NextResponse.json({ event, source: "mock" });
}
