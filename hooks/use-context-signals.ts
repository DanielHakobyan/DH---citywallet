"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { buildContextChain, getTimeBlock } from "@/lib/context-chain";
import { ContextSignals, LocalEvent } from "@/types";

type PositionSample = { lat: number; lng: number; t: number };

const distMeters = (a: PositionSample, b: PositionSample) => {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = dLng * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  return Math.sqrt(dLat * dLat + x * x) * R;
};

export function useContextSignals(city = "Stuttgart") {
  const [signals, setSignals] = useState<ContextSignals | null>(null);
  const samples = useRef<PositionSample[]>([]);
  const [weather, setWeather] = useState<ContextSignals["weather"]>({ temp: 15, feelsLike: 15, description: "clear", isRaining: false });
  const [nearbyEvent, setNearbyEvent] = useState<LocalEvent | null>(null);

  // Fetch weather (existing — unchanged)
  useEffect(() => {
    fetch(`/api/weather?city=${encodeURIComponent(city)}`)
      .then((r) => r.json())
      .then((data) =>
        setWeather({
          temp: data.temp ?? data.main?.temp ?? 15,
          feelsLike: data.feelsLike ?? data.main?.feels_like ?? 15,
          description: data.description ?? data.weather?.[0]?.description ?? "clear",
          isRaining: data.isRaining ?? (data.weather ?? []).some((w: { main?: string }) => w.main?.toLowerCase().includes("rain"))
        })
      )
      .catch(() => undefined);
  }, [city]);

  // Fetch nearby events (new)
  useEffect(() => {
    fetch(`/api/events?city=${encodeURIComponent(city)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.event) setNearbyEvent(data.event);
      })
      .catch(() => undefined);
    // Refresh every 30 minutes — events don't change often
  }, [city]);

  // Main signals loop (weather and nearbyEvent both feed in)
  useEffect(() => {
    let watchId = -1;
    let stop = false;
    const tick = async () => {
      if (stop) return;
      const connection = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
      const currentNetwork = connection?.effectiveType ?? "unknown";
      const prev = localStorage.getItem("citywallet-network");
      const changedAt = Number(localStorage.getItem("citywallet-network-ts") ?? Date.now());
      const justLeftHome = prev === "wifi" && currentNetwork === "4g" && Date.now() - changedAt < 30 * 60 * 1000;
      localStorage.setItem("citywallet-network", currentNetwork);
      localStorage.setItem("citywallet-network-ts", String(Date.now()));

      const battery = (await (navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.()) ?? {
        level: 1,
        charging: false
      };
      const latest = samples.current.at(-1) ?? { lat: 48.7758, lng: 9.1829, t: Date.now() };
      const oldest = samples.current[0] ?? latest;
      const speed = samples.current.length > 1 ? distMeters(oldest, latest) / Math.max((latest.t - oldest.t) / 1000, 1) : 0;
      const motion: ContextSignals["motion"] =
        speed < 0.3 ? "idle" : speed < 1.5 ? "strolling" : speed <= 3 ? "walking with purpose" : "cycling or transit";
      const dwellMinutes = samples.current.every((s) => distMeters(s, latest) < 50) ? Math.round((Date.now() - oldest.t) / 60000) : 0;

      const next: ContextSignals = {
        motion,
        speed,
        dwellMinutes,
        location: { lat: latest.lat, lng: latest.lng },
        battery: { level: battery.level, charging: battery.charging, low: battery.level < 0.2 && !battery.charging },
        network: { effectiveType: currentNetwork, justLeftHome },
        timeBlock: getTimeBlock(),
        weather,
        nearbyEvent, // ← injected
        logicChains: []
      };
      next.logicChains = buildContextChain(next);
      setSignals(next);
    };

    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition((p) => {
        samples.current = [...samples.current.slice(-2), { lat: p.coords.latitude, lng: p.coords.longitude, t: Date.now() }];
      });
    }
    tick();
    const id = setInterval(tick, 30000);
    return () => {
      stop = true;
      if (watchId !== -1) navigator.geolocation.clearWatch(watchId);
      clearInterval(id);
    };
  }, [weather, nearbyEvent]); // nearbyEvent added to deps

  return useMemo(() => signals, [signals]);
}
