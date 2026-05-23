"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export interface RepLocation {
  repName: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: string | null;
}

export function LocationMap({ reps, className = "h-96" }: { reps: RepLocation[]; className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true }).setView([-1.2921, 36.8219], 6);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; <a href=\"https://openstreetmap.org/copyright\">OpenStreetMap</a>",
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => map.removeLayer(m));
    markersRef.current = [];

    reps.forEach((rep) => {
      if (rep.latitude == null || rep.longitude == null) return;
      const timeStr = rep.timestamp
        ? new Date(rep.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
        : "unknown";
      const marker = L.marker([rep.latitude, rep.longitude])
        .addTo(map)
        .bindPopup(
          `<strong>${rep.repName}</strong><br/>Last seen: ${timeStr}` +
            (rep.accuracy != null ? `<br/>Accuracy: ±${Math.round(rep.accuracy)}m` : "")
        );
      markersRef.current.push(marker);
    });

    if (markersRef.current.length > 0) {
      const group = L.featureGroup(markersRef.current);
      map.fitBounds(group.getBounds().pad(0.15));
    }
  }, [reps]);

  return <div ref={containerRef} className={`w-full ${className} rounded border border-border z-0`} />;
}
