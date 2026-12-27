import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const latitude = Number(params.get("latitude"));
  const longitude = Number(params.get("longitude"));

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: "Valid latitude and longitude are required." }, { status: 400 });
  }

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("current", "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day");
  url.searchParams.set("timezone", "auto");

  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      return NextResponse.json({ error: "Weather provider returned an error." }, { status: 502 });
    }
    const payload = await response.json();
    const current = payload?.current;
    if (!current || typeof current.temperature_2m !== "number") {
      return NextResponse.json({ error: "Current weather data is unavailable." }, { status: 502 });
    }
    return NextResponse.json({
      temperatureC: current.temperature_2m,
      apparentTemperatureC: typeof current.apparent_temperature === "number" ? current.apparent_temperature : null,
      relativeHumidity: typeof current.relative_humidity_2m === "number" ? current.relative_humidity_2m : null,
      weatherCode: typeof current.weather_code === "number" ? current.weather_code : null,
      isDay: typeof current.is_day === "number" ? current.is_day === 1 : null,
      fetchedAt: new Date().toISOString(),
      source: "Open-Meteo"
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the weather provider." }, { status: 502 });
  }
}
