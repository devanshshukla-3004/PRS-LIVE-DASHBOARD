import { NextRequest, NextResponse } from "next/server";

type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number) {
  const toRad = (value: number) => value * Math.PI / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const value = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function classify(tags: Record<string, string>) {
  if (tags.amenity === "police") return "Police";
  if (tags.amenity === "fire_station") return "Fire station";
  if (tags.amenity === "hospital" || tags.healthcare === "hospital") return "Hospital";
  if (tags.emergency === "ambulance_station" || tags.emergency === "ambulance_service" || tags.amenity === "ambulance_station") return "Ambulance station";
  if (tags.amenity === "clinic" || tags.healthcare === "clinic") return "Clinic";
  if (tags.amenity === "pharmacy") return "Pharmacy";
  if (tags.shop === "tyres" || tags.shop === "car_repair" || tags.craft === "car_repair" || tags.amenity === "vehicle_inspection") return "Tyre / vehicle repair";
  return "Other support";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const latitude = Number(searchParams.get("latitude"));
  const longitude = Number(searchParams.get("longitude"));
  const requestedRadius = Number(searchParams.get("radiusKm") || "10");
  const radiusKm = Math.min(25, Math.max(1, Number.isFinite(requestedRadius) ? requestedRadius : 10));

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: "Valid latitude and longitude are required." }, { status: 400 });
  }

  const radiusMeters = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:20];(
    nwr["amenity"~"^(police|hospital|clinic|fire_station|pharmacy|ambulance_station)$"](around:${radiusMeters},${latitude},${longitude});
    nwr["emergency"~"^(ambulance_station|ambulance_service)$"](around:${radiusMeters},${latitude},${longitude});
    nwr["healthcare"~"^(hospital|clinic)$"](around:${radiusMeters},${latitude},${longitude});
    nwr["shop"~"^(tyres|car_repair)$"](around:${radiusMeters},${latitude},${longitude});
    nwr["craft"="car_repair"](around:${radiusMeters},${latitude},${longitude});
  );out center tags;`;

  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "PRS-Live-Dashboard/1.0" },
      body: new URLSearchParams({ data: query }).toString(),
      signal: AbortSignal.timeout(25000),
      next: { revalidate: 60 },
    });
    if (!response.ok) throw new Error(`Nearby data provider returned ${response.status}`);
    const payload = await response.json() as { elements?: OsmElement[] };
    const seen = new Set<string>();
    const places = (payload.elements || []).flatMap((element) => {
      const tags = element.tags || {};
      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      if (lat === undefined || lon === undefined) return [];
      const category = classify(tags);
      const key = `${element.type}-${element.id}`;
      if (seen.has(key)) return [];
      seen.add(key);
      const address = [tags["addr:housenumber"], tags["addr:street"], tags["addr:suburb"], tags["addr:city"]]
        .filter(Boolean).join(", ");
      return [{
        id: key,
        name: tags.name || tags.operator || category,
        category,
        latitude: lat,
        longitude: lon,
        distanceKm: distanceKm(latitude, longitude, lat, lon),
        ...(address ? { address } : {}),
        ...(tags.phone || tags["contact:phone"] ? { phone: tags.phone || tags["contact:phone"] } : {}),
        ...(tags.opening_hours ? { openingHours: tags.opening_hours } : {}),
      }];
    }).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 60);

    return NextResponse.json({ places, radiusKm, source: "OpenStreetMap" }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error && error.name === "TimeoutError"
        ? "Nearby search timed out. Please try again."
        : "Nearby service data is temporarily unavailable. Try again or use the Google Maps shortcuts.",
    }, { status: 502 });
  }
}
