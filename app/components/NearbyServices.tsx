"use client";

import { useMemo, useState } from "react";
import { Ambulance, Building2, Car, Flame, LocateFixed, MapPin, Navigation, Phone, Pill, Shield, Siren } from "lucide-react";

type Place = {
  id: string;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  address?: string;
  phone?: string;
  openingHours?: string;
};

type NearbyResponse = { places: Place[]; radiusKm: number; source: string; error?: string };

const iconFor = (category: string) => {
  if (category === "Ambulance station") return Ambulance;
  if (category === "Police") return Shield;
  if (category === "Fire station") return Flame;
  if (category === "Hospital" || category === "Clinic") return Building2;
  if (category === "Pharmacy") return Pill;
  if (category === "Tyre / vehicle repair") return Car;
  return Siren;
};

export default function NearbyServices({ gpsLocation }: { gpsLocation: { latitude: number; longitude: number } | null }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [searched, setSearched] = useState(false);
  const [radius, setRadius] = useState(10);
  const [origin, setOrigin] = useState<{ latitude: number; longitude: number } | null>(null);

  const grouped = useMemo(() => {
    const priority = ["Ambulance station", "Hospital", "Police", "Fire station", "Clinic", "Pharmacy", "Tyre / vehicle repair"];
    return [...places].sort((a, b) => {
      const ai = priority.indexOf(a.category);
      const bi = priority.indexOf(b.category);
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.distanceKm - b.distanceKm;
    });
  }, [places]);

  const findServices = async () => {
    setBusy(true);
    setError("");
    setSearched(true);
    const searchAt = async (latitude: number, longitude: number, locationSource: string) => {
      setOrigin({ latitude, longitude });
      setSource(locationSource);
      const response = await fetch(`/api/nearby?latitude=${latitude}&longitude=${longitude}&radiusKm=${radius}`, { cache: "no-store" });
      const data = await response.json() as NearbyResponse;
      if (!response.ok) throw new Error(data.error || "Nearby services could not be loaded.");
      setPlaces(data.places || []);
    };

    if (gpsLocation) {
      try { await searchAt(gpsLocation.latitude, gpsLocation.longitude, "PRS NEO-6M GPS"); }
      catch (err) { setError(err instanceof Error ? err.message : "Nearby search failed."); }
      finally { setBusy(false); }
      return;
    }

    if (!navigator.geolocation) {
      setError("This browser does not support location access. Open Google Maps and search nearby services manually.");
      setBusy(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await searchAt(position.coords.latitude, position.coords.longitude, "Browser location");
        } catch (err) {
          setError(err instanceof Error ? err.message : "Nearby search failed.");
        } finally { setBusy(false); }
      },
      (geoError) => {
        setError(geoError.code === geoError.PERMISSION_DENIED
          ? "Location permission was denied. Allow location access in your browser, or use the manual Google Maps search below."
          : "Current location could not be detected. Check device location settings and try again.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const mapSearch = origin
    ? `https://www.google.com/maps/search/emergency+services/@${origin.latitude},${origin.longitude},13z`
    : "https://www.google.com/maps/search/ambulance+hospital+police+near+me/";

  return <section id="nearby-assistance" className="panel mt-5 p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-[11px] tracking-[.18em] text-cyan-200">ROAD-SIDE SUPPORT · LOCATION AWARE</p>
        <h2 className="mt-1 text-lg font-semibold">Nearby emergency assistance</h2>
        <p className="mt-1 max-w-2xl text-xs muted">Find nearby emergency and roadside services around the PRS vehicle location or your current browser location.</p>
      </div>
      <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-100">LOCATION-BASED SEARCH</span>
    </div>

    <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
      <div className="rounded-xl border border-white/10 bg-black/20 p-3">
        <p className="text-[10px] uppercase tracking-wider muted">Location source</p>
        <p className="mt-1 text-sm font-medium">{gpsLocation ? "PRS GPS fix available" : "Browser location required"}</p>
        <p className="mt-1 text-[10px] muted">{gpsLocation ? "Uses the latest valid NEO-6M coordinates." : "Your browser will ask permission when you search."}</p>
      </div>
      <label className="block text-xs muted">Search radius
        <select value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#0c1520] px-3 py-2 text-sm text-slate-100">
          <option value={5}>5 km</option><option value={10}>10 km</option><option value={15}>15 km</option><option value={25}>25 km</option>
        </select>
      </label>
      <button onClick={findServices} disabled={busy} className="flex items-center justify-center gap-2 rounded-lg bg-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-wait disabled:opacity-60">
        <LocateFixed size={16}/>{busy ? "Finding services…" : "Find nearby services"}
      </button>
    </div>

    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <a href="tel:112" className="flex items-center gap-2 rounded-xl border border-red-300/25 bg-red-300/10 p-3 text-sm font-semibold text-red-100"><Phone size={16}/> Emergency 112</a>
      <a href="https://www.google.com/maps/search/ambulance+near+me/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-200"><Ambulance size={16} className="text-cyan-200"/> Ambulance search</a>
      <a href="https://www.google.com/maps/search/police+station+near+me/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-200"><Shield size={16} className="text-cyan-200"/> Police search</a>
      <a href="https://www.google.com/maps/search/hospital+near+me/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-200"><Building2 size={16} className="text-cyan-200"/> Hospital search</a>
    </div>

    {error && <div role="alert" className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-xs leading-5 text-amber-100">{error}</div>}
    {searched && !busy && !error && <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs muted">
      <span>{grouped.length} mapped services found · {source} · within {radius} km</span>
      {origin && <a href={mapSearch} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan-200 underline underline-offset-4">Open area in Google Maps <Navigation size={12}/></a>}
    </div>}
    {busy && <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-6 text-center text-sm muted">Searching OpenStreetMap service locations…</div>}
    {searched && !busy && !error && <div className="mt-4 grid gap-3 md:grid-cols-2">
      {grouped.length ? grouped.map((place) => {
        const Icon = iconFor(place.category);
        return <article key={place.id} className="rounded-xl border border-white/10 bg-black/20 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3"><span className="rounded-lg bg-cyan-300/10 p-2 text-cyan-200"><Icon size={18}/></span><div className="min-w-0"><p className="text-[10px] uppercase tracking-wider text-cyan-200">{place.category}</p><h3 className="mt-1 truncate text-sm font-semibold">{place.name}</h3></div></div>
            <span className="shrink-0 rounded-full bg-white/5 px-2.5 py-1 text-xs font-semibold tabular-nums">{place.distanceKm.toFixed(1)} km</span>
          </div>
          {place.address && <p className="mt-2 text-xs muted">{place.address}</p>}
          {place.phone && <a href={`tel:${place.phone.replace(/[^+\d]/g, "")}`} className="mt-2 inline-block text-xs text-cyan-200">{place.phone}</a>}
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan-200 underline underline-offset-4">Directions <Navigation size={12}/></a>
            <a href={`https://www.openstreetmap.org/?mlat=${place.latitude}&mlon=${place.longitude}#map=17/${place.latitude}/${place.longitude}`} target="_blank" rel="noreferrer" className="text-slate-400 underline underline-offset-4">View map</a>
          </div>
        </article>;
      }) : <div className="rounded-xl border border-dashed border-white/10 p-6 text-center md:col-span-2"><MapPin size={22} className="mx-auto text-slate-500"/><p className="mt-2 text-sm font-medium">No mapped services found in this radius.</p><p className="mt-1 text-xs muted">Increase the search radius or use the Google Maps shortcuts above. OpenStreetMap coverage may be incomplete.</p></div>}
    </div>}
    <p className="mt-4 text-[10px] leading-5 muted">Service listings are sourced from OpenStreetMap and may be incomplete or outdated. Always verify availability. In an emergency in India, call 112; this dashboard does not dispatch an ambulance or police unit automatically.</p>
  </section>;
}
