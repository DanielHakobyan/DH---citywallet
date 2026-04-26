"use client";

import { useEffect, useRef } from "react";

interface MiniMapProps {
  merchantLat: number;
  merchantLng: number;
  userLat?: number | null;
  userLng?: number | null;
  businessName: string;
}

export function MiniMap({ merchantLat, merchantLng, userLat, userLng, businessName }: MiniMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Dynamically load Leaflet CSS
    if (!document.querySelector('link[href*="leaflet"]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    import("leaflet").then((L) => {
      if (!mapRef.current || mapInstanceRef.current) return;

      // Fix default icon path issue with webpack
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current!, {
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        scrollWheelZoom: false,
        doubleClickZoom: false,
      });

      mapInstanceRef.current = map;

      // OSM tile layer
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
      }).addTo(map);

      // Merchant marker (amber)
      const merchantIcon = L.divIcon({
        html: `<div style="
          width:36px;height:36px;border-radius:50% 50% 50% 0;
          background:linear-gradient(135deg,#D97706,#F59E0B);
          transform:rotate(-45deg);
          border:3px solid white;
          box-shadow:0 4px 12px rgba(217,119,6,0.5);
        "></div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        className: "",
      });

      const merchantMarker = L.marker([merchantLat, merchantLng], { icon: merchantIcon }).addTo(map);
      merchantMarker.bindPopup(`<b style="color:#D97706">${businessName}</b>`);

      const bounds: [number, number][] = [[merchantLat, merchantLng]];

      // User marker (violet) if available
      if (userLat && userLng) {
        const userIcon = L.divIcon({
          html: `<div style="
            width:16px;height:16px;border-radius:50%;
            background:linear-gradient(135deg,#7c3aed,#a78bfa);
            border:3px solid white;
            box-shadow:0 0 0 4px rgba(124,58,237,0.25);
          "></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
          className: "",
        });
        L.marker([userLat, userLng], { icon: userIcon }).addTo(map).bindPopup("<b>You</b>");
        bounds.push([userLat, userLng]);

        // Draw line between user and merchant
        L.polyline([[userLat, userLng], [merchantLat, merchantLng]], {
          color: "#7c3aed",
          weight: 2,
          opacity: 0.5,
          dashArray: "6 4",
        }).addTo(map);
      }

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [30, 30] });
      } else {
        map.setView([merchantLat, merchantLng], 15);
      }
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [merchantLat, merchantLng, userLat, userLng, businessName]);

  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ height: 180 }}>
      <div ref={mapRef} style={{ width: "100%", height: "100%" }} />
      {/* Legend */}
      <div className="absolute bottom-2 left-2 z-[999] flex items-center gap-3 rounded-xl bg-black/60 backdrop-blur-md px-3 py-1.5 text-[10px] font-bold">
        <span className="flex items-center gap-1">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400" />
          {businessName}
        </span>
        {userLat && userLng && (
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-violet-400" />
            You
          </span>
        )}
      </div>
    </div>
  );
}
