import { ContextSignals, LocalEvent } from "@/types";

export function buildContextChain(signals: ContextSignals) {
  const chains: string[] = [];

  // ── Existing context chains (unchanged) ──────────────────────
  if (signals.weather.temp < 10 && signals.motion === "strolling" && signals.battery.low) chains.push("LOW_BATTERY_COLD_STROLLER");
  if (signals.motion === "idle" && signals.timeBlock === "lunch") chains.push("IDLE_AT_LUNCH");
  if (signals.network.justLeftHome && signals.timeBlock === "morning_commute") chains.push("MORNING_DEPARTURE");
  if (signals.motion === "strolling" && signals.weather.isRaining) chains.push("RAIN_STROLLER");
  if (signals.motion === "idle" && signals.battery.charging) chains.push("CHARGING_AND_IDLE");

  // ── Event-based logic chains ──────────────────────────────────
  const event = signals.nearbyEvent;
  if (event) {
    if (event.category === "sports" && event.attendeeEstimate > 500) {
      chains.push("BIG_SPORTS_EVENT");
    }
    if (event.category === "music" || event.category === "festival") {
      chains.push("FESTIVAL_NEARBY");
    }
    if (event.category === "food") {
      chains.push("FOOD_EVENT");
    }
    if (event.category === "conference") {
      chains.push("CONFERENCE_NEARBY");
    }
    // Generic fallback — any event adds context
    if (!chains.some(c => ["BIG_SPORTS_EVENT","FESTIVAL_NEARBY","FOOD_EVENT","CONFERENCE_NEARBY"].includes(c))) {
      chains.push("EVENT_NEARBY");
    }
  }

  return chains.length ? chains : ["BASELINE_CONTEXTUAL_MATCH"];
}

export function getTimeBlock(date = new Date()) {
  const h = date.getHours();
  if (h >= 6 && h < 10) return "morning_commute";
  if (h >= 10 && h < 12) return "mid_morning";
  if (h >= 12 && h < 14) return "lunch";
  if (h >= 14 && h < 17) return "afternoon_slump";
  if (h >= 17 && h < 19) return "after_work";
  return "evening";
}

// Human-readable label for event chains (used in dashboard + prompts)
export function getEventChainLabel(chain: string): { icons: string[]; result: string; merchantCategories: string[] } {
  switch (chain) {
    case "BIG_SPORTS_EVENT":
      return { icons: ["🏟️", "🍺"], result: "Big match nearby — perfect time for drinks deals", merchantCategories: ["drinks", "food"] };
    case "FESTIVAL_NEARBY":
      return { icons: ["🎭", "☕"], result: "Festival nearby — escape the crowd or lean in", merchantCategories: ["coffee", "food", "wellness"] };
    case "FOOD_EVENT":
      return { icons: ["🍽️", "📍"], result: "Food event nearby — local discovery moment", merchantCategories: ["food"] };
    case "CONFERENCE_NEARBY":
      return { icons: ["💼", "☕"], result: "Conference crowd nearby — coffee & quick lunch", merchantCategories: ["coffee", "food"] };
    case "EVENT_NEARBY":
      return { icons: ["📅", "📍"], result: "Something's happening nearby", merchantCategories: ["food", "drinks"] };
    default:
      return { icons: [], result: "", merchantCategories: [] };
  }
}
