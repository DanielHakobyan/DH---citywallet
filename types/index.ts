export type Persona = "student" | "commuter" | "tourist" | "local" | "business";

export interface LocalEvent {
  id: string;
  name: string;
  category: "music" | "sports" | "food" | "festival" | "conference" | "other";
  startTime: string;
  venue: string;
  distanceMeters: number;
  attendeeEstimate: number;
}

export type ContextSignals = {
  motion: "idle" | "strolling" | "walking with purpose" | "cycling or transit";
  speed: number;
  dwellMinutes: number;
  location?: { lat: number; lng: number };
  battery: { level: number; charging: boolean; low: boolean };
  network: { effectiveType: string; justLeftHome: boolean };
  timeBlock: string;
  weather: { temp: number; feelsLike: number; description: string; isRaining: boolean };
  logicChains: string[];
  nearbyEvent?: LocalEvent | null;
};
