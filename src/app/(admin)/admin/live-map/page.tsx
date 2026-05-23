"use client";

import { useState, useEffect, useCallback } from "react";
import { Spinner } from "@/components/ui/spinner";
import { LocationMap, type RepLocation } from "@/components/features/location-map";
import { useCurrency } from "@/lib/currency";

export default function LiveMapPage() {
  const [reps, setReps] = useState<RepLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [testResult, setTestResult] = useState<string | null>(null);
  const { format } = useCurrency();
  void format;

  const fetchLocations = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/locations");
      setReps(await res.json());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
    const interval = setInterval(fetchLocations, 30_000);
    return () => clearInterval(interval);
  }, [fetchLocations]);

  async function testPing() {
    setTestResult("Requesting position...");
    if (!("geolocation" in navigator)) {
      setTestResult("ERROR: geolocation not available in this browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const payload = { latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setTestResult(`Got position: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)} — sending to API...`);
        try {
          const res = await fetch("/api/location", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          const text = await res.text();
          setTestResult(`API responded: ${res.status} ${text}`);
        } catch (err: any) {
          setTestResult(`Fetch failed: ${err.message}`);
        }
      },
      (err) => { setTestResult(`Geolocation error: code=${err.code} ${err.message}`); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const located = reps.filter((r) => r.latitude != null);
  const unknown = reps.filter((r) => r.latitude == null);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Live Map</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time location of active sales reps (updates every 30s)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={testPing}
            className="h-8 px-3 text-xs font-medium border border-border text-foreground hover:bg-muted transition-colors"
          >
            Test GPS Ping
          </button>
          <button
            onClick={fetchLocations}
            className="h-8 px-3 text-xs font-medium border border-border text-foreground hover:bg-muted transition-colors"
          >
            Refresh Now
          </button>
        </div>
      </div>

      {testResult && (
        <div className="border border-border bg-card p-3 text-xs font-mono text-foreground whitespace-pre-wrap break-all">
          {testResult}
        </div>
      )}

      {loading ? (
        <Spinner size="lg" text="Loading locations..." className="py-20" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <LocationMap reps={reps} className="h-[60vh]" />
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">
              Reps ({located.length}/{reps.length})
            </h2>

            <div className="space-y-2">
              {located.map((r) => (
                <div key={r.repName} className="border border-border bg-card p-3 space-y-1">
                  <p className="text-sm font-medium text-foreground">{r.repName}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {r.latitude?.toFixed(4)}, {r.longitude?.toFixed(4)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {r.timestamp
                      ? new Date(r.timestamp).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                    {r.accuracy != null ? ` (±${Math.round(r.accuracy)}m)` : ""}
                  </p>
                </div>
              ))}

              {unknown.map((r) => (
                <div key={r.repName} className="border border-border bg-muted/30 p-3">
                  <p className="text-sm font-medium text-muted-foreground">{r.repName}</p>
                  <p className="text-[11px] text-muted-foreground">No location data yet</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
