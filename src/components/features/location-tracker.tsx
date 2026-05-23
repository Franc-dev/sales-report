"use client";

import { useEffect, useRef } from "react";

const PING_INTERVAL = 60_000;

export function LocationTracker() {
  const lastPosRef = useRef<{ lat: number; lng: number } | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    if (!("geolocation" in navigator)) return;

    async function send(lat: number, lng: number, acc: number | null) {
      if (
        lastPosRef.current &&
        lastPosRef.current.lat === lat &&
        lastPosRef.current.lng === lng
      ) {
        return;
      }
      lastPosRef.current = { lat, lng };

      try {
        const res = await fetch("/api/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latitude: lat, longitude: lng, accuracy: acc }),
        });
        if (!res.ok) console.warn("[LocationTracker] API returned", res.status);
      } catch (err) {
        console.warn("[LocationTracker] fetch error", err);
      }
    }

    function onPosition(pos: GeolocationPosition) {
      send(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy);
    }

    function onError(err: GeolocationPositionError) {
      console.warn("[LocationTracker] geolocation error", err.code, err.message);
      if (err.code === err.PERMISSION_DENIED) stoppedRef.current = true;
    }

    const watchId = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 60000,
    });

    const intervalId = setInterval(() => {
      if (stoppedRef.current) return;
      navigator.geolocation.getCurrentPosition(onPosition, onError, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      });
    }, PING_INTERVAL);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(intervalId);
      stoppedRef.current = true;
    };
  }, []);

  return null;
}
