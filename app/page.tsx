"use client";

import Link from "next/link";
import NearbyServices from "./components/NearbyServices";
import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertTriangle, BatteryCharging, BellRing, BellOff, Volume2, VolumeX, Clock3, Gauge, MapPin, Radio, ShieldCheck, Thermometer, Wifi, WifiOff, Zap, Cpu, CheckCircle2, CircleAlert, Maximize2, Minimize2 } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type HistoryPoint = {
  receivedAt: string;
  uptimeSeconds: number;
  vibrationScore: number;
  ax: number;
  ay: number;
  az: number;
  eventActive: boolean;
};
type LiveSnapshot = {
  connected: boolean;
  configured: boolean;
  telemetry: null | {
    deviceId: string;
    uptimeSeconds: number;
    receivedAt: string;
    mpu: { connected: boolean; ax: number; ay: number; az: number; vibrationScore: number; eventActive: boolean };
    gps: { fix: boolean; satellites: number; latitude: number | null; longitude: number | null };
    pressure: { connected: boolean; psi: number | null; simulated: boolean };
    temperature: { connected: boolean; celsius: number | null };
    oled: { connected: boolean };
  };
  history: HistoryPoint[];
  error?: string;
};


type WeatherSnapshot = {
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidity: number | null;
  weatherCode: number | null;
  isDay: boolean | null;
  fetchedAt: string;
  source: string;
};

type IncidentSnapshot = {
  id: string; deviceId: string; type: "VIBRATION_EVENT";
  status: "ACTIVE" | "RESOLVED" | "INTERRUPTED";
  startedAt: string; endedAt: string | null; durationSeconds: number | null;
  startLocation: { latitude: number; longitude: number; satellites: number } | null;
  endLocation: { latitude: number; longitude: number; satellites: number } | null;
  startVibration: { score: number; ax: number; ay: number; az: number };
  endVibration: { score: number; ax: number; ay: number; az: number } | null;
};
function Metric({ label, value, unit, icon: Icon, foot, alert = false }: {
  label: string; value: string; unit?: string; icon: typeof Activity; foot: string; alert?: boolean;
}) {
  return <div className="panel p-4 sm:p-5">
    <div className="flex items-center justify-between">
      <span className="text-[11px] uppercase tracking-[.17em] muted">{label}</span>
      <span className={"rounded-xl p-2 " + (alert ? "bg-amber-300/10 text-amber-200" : "bg-cyan-300/10 text-cyan-200")}><Icon size={17}/></span>
    </div>
    <div className="mt-4 flex items-baseline gap-2"><strong className="text-2xl font-semibold tracking-tight sm:text-3xl">{value}</strong>{unit && <span className="text-sm muted">{unit}</span>}</div>
    <p className="mt-2 text-xs muted">{foot}</p>
  </div>;
}

function StateLine({ label, value, good = false, warn = false }: { label: string; value: string; good?: boolean; warn?: boolean }) {
  return <div className="flex items-center justify-between gap-3 border-b border-white/5 py-3 last:border-0">
    <span className="text-sm muted">{label}</span>
    <span className={"text-xs font-medium " + (good ? "text-emerald-200" : warn ? "text-amber-200" : "text-slate-300")}>{value}</span>
  </div>;
}

export default function Home() {
  const [snapshot, setSnapshot] = useState<LiveSnapshot | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherLocation, setWeatherLocation] = useState("Jalandhar · fallback");
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [range, setRange] = useState<"1m" | "5m" | "15m">("5m");
  const [incidents, setIncidents] = useState<IncidentSnapshot[]>([]);
  const [incidentCounts, setIncidentCounts] = useState({ total: 0, active: 0, resolved: 0, interrupted: 0 });
  const [incidentError, setIncidentError] = useState("");
  const [eventNotice, setEventNotice] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [alertAcknowledged, setAlertAcknowledged] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const lastEventState = useRef<boolean | null>(null);
  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch("/api/telemetry", { cache: "no-store" });
        const data = await response.json() as LiveSnapshot;
        if (active) {
          setSnapshot(data);
          setLastChecked(new Date());
        }
      } catch {
        if (active) setSnapshot(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    poll();
    const timer = window.setInterval(poll, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    let active = true;
    const pollIncidents = async () => {
      try {
        const response = await fetch("/api/incidents", { cache: "no-store" });
        const data = await response.json();
        if (active && response.ok) {
          setIncidents(Array.isArray(data.incidents) ? data.incidents : []);
          setIncidentCounts(data.counts ?? { total: 0, active: 0, resolved: 0, interrupted: 0 });
          setIncidentError(data.error ?? "");
        } else if (active) setIncidentError(data.error ?? "Incident history unavailable");
      } catch {
        if (active) setIncidentError("Could not load incident history.");
      }
    };
    pollIncidents();
    const timer = window.setInterval(pollIncidents, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const exportIncidents = () => {
    const columns = ["Incident ID", "Device ID", "Status", "Started At", "Ended At", "Duration Seconds", "Start Latitude", "Start Longitude", "End Latitude", "End Longitude", "Start Vibration Score", "End Vibration Score"];
    const rows = incidents.map((item) => [
      item.id, item.deviceId, item.status, item.startedAt, item.endedAt ?? "",
      item.durationSeconds ?? "", item.startLocation?.latitude ?? "", item.startLocation?.longitude ?? "",
      item.endLocation?.latitude ?? "", item.endLocation?.longitude ?? "",
      item.startVibration.score, item.endVibration?.score ?? "",
    ]);
    const csv = [columns, ...rows].map((row) => row.map((value) => '"' + String(value).replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = "prs-incident-history.csv";
    downloadLink.click();
    URL.revokeObjectURL(url);
  };

  const telemetry = snapshot?.telemetry ?? null;
  useEffect(() => {
    let active = true;
    const loadWeather = async () => {
      const hasGps = Boolean(telemetry?.gps.fix &&
        telemetry.gps.latitude !== null && telemetry.gps.longitude !== null);
      const latitude = hasGps ? telemetry!.gps.latitude! : 31.3260;
      const longitude = hasGps ? telemetry!.gps.longitude! : 75.5762;
      try {
        const response = await fetch(`/api/weather?latitude=${latitude}&longitude=${longitude}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Weather unavailable");
        const data = await response.json() as WeatherSnapshot;
        if (active) {
          setWeather(data);
          setWeatherLocation(hasGps ? "Current GPS area" : "Jalandhar · fallback");
        }
      } catch {
        if (active) setWeather(null);
      }
    };
    loadWeather();
    const timer = window.setInterval(loadWeather, 10 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [telemetry?.gps.fix, telemetry?.gps.latitude, telemetry?.gps.longitude]);
  const fresh = Boolean(snapshot?.connected && telemetry &&
    Number.isFinite(new Date(telemetry.receivedAt).getTime()) &&
    Date.now() - new Date(telemetry.receivedAt).getTime() < 15000);
  const deviceOnline = Boolean(fresh && telemetry?.mpu.connected);
  const chartData = useMemo(() => {
    const points = snapshot?.history ?? [];
    const windowMs = range === "1m" ? 60000 : range === "5m" ? 300000 : 900000;
    const cutoff = Date.now() - windowMs;
    return points
      .filter((point) => new Date(point.receivedAt).getTime() >= cutoff)
      .map((point) => ({
        time: new Date(point.receivedAt).toLocaleTimeString([], { minute: "2-digit", second: "2-digit" }),
        timestamp: new Date(point.receivedAt).getTime(),
        vibrationScore: point.vibrationScore,
        eventActive: point.eventActive,
      }));
  }, [snapshot?.history, range]);

  const packetAge = telemetry ? Math.max(0, Math.floor((Date.now() - new Date(telemetry.receivedAt).getTime()) / 1000)) : null;
  const deviceState = loading ? "CONNECTING" : deviceOnline ? "ONLINE" : telemetry ? "STALE" : "OFFLINE";
  const statusTone = deviceOnline ? "text-emerald-200" : "text-amber-200";
  const lastPacket = telemetry ? new Date(telemetry.receivedAt).toLocaleTimeString() : "No packet received";
  const avgScore = chartData.length
    ? Math.round(chartData.reduce((sum, point) => sum + point.vibrationScore, 0) / chartData.length)
    : null;
  const maxScore = chartData.length ? Math.max(...chartData.map((point) => point.vibrationScore)) : null;
  const minScore = chartData.length ? Math.min(...chartData.map((point) => point.vibrationScore)) : null;
  const eventActiveSamples = chartData.filter((point) => point.eventActive).length;
  const uptimeLabel = telemetry ? Math.floor(telemetry.uptimeSeconds / 3600) + "h " + Math.floor((telemetry.uptimeSeconds % 3600) / 60) + "m" : "—";
  const liveEventActive = Boolean(fresh && telemetry?.mpu.eventActive);
  const alertTone = liveEventActive ? "warning" : deviceOnline ? "normal" : "system";
  const alertTitle = liveEventActive ? "Experimental vibration event active" : deviceOnline ? "No active device alert" : "Device connection needs attention";
  const alertDescription = liveEventActive
    ? "The ESP8266 firmware has raised its vibration event flag. Review the live readings and incident record; this is not confirmation of a puncture."
    : deviceOnline ? "Live telemetry is current and the firmware reports no active vibration event."
    : "No fresh authenticated telemetry is available. Check device power, Wi-Fi and the telemetry connection.";

  useEffect(() => {
    if (!fresh || !telemetry) return;
    const current = telemetry.mpu.eventActive;
    if (lastEventState.current === false && current) {
      setEventNotice("High vibration event started. Incident logging is active.");
      setAlertAcknowledged(false);
      if (soundEnabled && audioRef.current) {
        const ctx = audioRef.current;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = "sine"; oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start(); oscillator.stop(ctx.currentTime + 0.34);
      }
    }
    if (lastEventState.current === true && !current) {
      setEventNotice("Vibration event ended. End location and readings have been saved.");
      setAlertAcknowledged(false);
    }
    if (lastEventState.current === null && current) {
      setEventNotice("A vibration event is currently active.");
      setAlertAcknowledged(false);
    }
    lastEventState.current = current;
  }, [fresh, telemetry?.mpu.eventActive, soundEnabled]);

  const toggleAlertSound = async () => {
    if (soundEnabled) { setSoundEnabled(false); return; }
    try {
      const context = new window.AudioContext();
      await context.resume();
      audioRef.current = context;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine"; oscillator.frequency.value = 660;
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.2);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + 0.22);
      setSoundEnabled(true);
    } catch { setSoundEnabled(false); }
  };

  const togglePresentationMode = async () => {
    if (presentationMode) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
      setPresentationMode(false);
      return;
    }
    try {
      await document.documentElement.requestFullscreen();
      setPresentationMode(true);
    } catch {
      setPresentationMode(false);
    }
  };

  return <main className={"min-h-screen " + (presentationMode ? "presentation-mode" : "")}>
    <header className="border-b border-white/10 bg-[#090e15]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200"><Activity size={21}/></div>
          <div><div className="text-sm font-semibold tracking-[.14em]">PRS <span className="text-cyan-200">COMMAND CENTER</span></div><div className="text-[10px] tracking-[.2em] muted">PUNCTURE RESCUE SYSTEM · REAL-TIME MONITORING</div></div>
        </div>
        <div className="flex items-center gap-3 rounded-full border border-white/10 px-3 py-2">
          <span className={"h-2 w-2 rounded-full " + (deviceOnline ? "bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,.8)]" : "bg-amber-300")}/>
          <span className={"text-[11px] font-semibold tracking-[.14em] " + statusTone}>{deviceState}</span>
          <span className="hidden text-xs muted sm:inline">{telemetry?.deviceId ?? "PRS device not detected"}</span>
          <button onClick={togglePresentationMode} className="flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-semibold text-emerald-100 hover:bg-emerald-300/15">{presentationMode ? <Minimize2 size={12}/> : <Maximize2 size={12}/>} {presentationMode ? "Exit presentation" : "Presentation mode"}</button>
          <Link href="/simulation" className="rounded-full border border-cyan-200/20 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-semibold text-cyan-100 hover:bg-cyan-300/15">Simulation Lab</Link>
          <button onClick={async () => { await fetch("/api/auth", { method: "DELETE" }); window.location.href = "/login"; }} className="ml-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-slate-300 hover:border-cyan-200/30 hover:text-white">Lock</button>
        </div>
      </div>
    </header>
    <nav aria-label="Dashboard sections" className="dashboard-nav border-b border-white/[.07] bg-[#0a111a]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] gap-2 overflow-x-auto px-4 py-2.5 sm:px-7">
        {[["Overview","#overview"],["Device health","#device-health"],["Live signal","#live-signal"],["GPS","#gps-location"],["Nearby help","#nearby-assistance"],["Incidents","#incident-center"],["Integration","#integration-status"]].map(([label,href]) => <a key={href} href={href} className="shrink-0 rounded-lg border border-white/[.08] px-3 py-2 text-[11px] font-medium text-slate-300 transition hover:border-cyan-200/30 hover:bg-cyan-300/[.06] hover:text-cyan-100">{label}</a>)}
      </div>
    </nav>

    <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-7">
      <section className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div><p className="text-xs font-semibold tracking-[.24em] text-cyan-200">VEHICLE TELEMETRY / LIVE OPERATIONS</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">System overview<span className="text-cyan-200">.</span></h1><p className="mt-2 text-sm muted">Real-time ESP8266 telemetry, sensor health, GPS position and vibration event monitoring.</p></div>
        <div className="flex flex-wrap items-center gap-2 text-xs muted"><Clock3 size={14}/> Auto-refresh · 3 seconds <span className="mx-1 text-white/20">|</span> Checked {lastChecked ? lastChecked.toLocaleTimeString() : "—"}</div>
      </section>


      <section className="overview-grid mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="At a glance">
        <div className="overview-tile"><span className="overview-kicker">DEVICE LINK</span><strong className={deviceOnline ? "text-emerald-200" : "text-amber-200"}>{deviceState}</strong><small>{telemetry?.deviceId ?? "Waiting for device"}</small></div>
        <div className="overview-tile"><span className="overview-kicker">VIBRATION INDEX</span><strong>{fresh && telemetry ? Math.round(telemetry.mpu.vibrationScore) : "—"}</strong><small>{fresh ? "Latest MPU sample" : "No fresh sample"}</small></div>
        <div className="overview-tile"><span className="overview-kicker">GPS RECEIVER</span><strong className={fresh && telemetry?.gps.fix ? "text-emerald-200" : "text-amber-200"}>{fresh && telemetry?.gps.fix ? "FIX" : "NO FIX"}</strong><small>{fresh && telemetry ? telemetry.gps.satellites + " satellites" : "Awaiting receiver data"}</small></div>
        <div className="overview-tile"><span className="overview-kicker">OPEN INCIDENTS</span><strong className={incidentCounts.active ? "text-amber-200" : ""}>{incidentCounts.active}</strong><small>{incidentCounts.total} total records · {incidentCounts.resolved} resolved</small></div>
      </section>
      <section className="panel mb-6 grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-cyan-300/10 p-3 text-cyan-200"><Thermometer size={21}/></span>
          <div>
            <p className="text-[10px] font-semibold tracking-[.18em] text-cyan-200">LOCAL WEATHER CONTEXT</p>
            <h2 className="mt-1 text-sm font-semibold">Ambient temperature</h2>
            <p className="mt-1 text-xs muted">{weatherLocation} · Open-Meteo · refreshes every 10 minutes</p>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <div><p className="text-3xl font-semibold tabular-nums">{weather?.temperatureC !== null && weather?.temperatureC !== undefined ? weather.temperatureC.toFixed(1) + "°C" : "—"}</p><p className="mt-1 text-[10px] muted">Weather temperature · not tyre temperature</p></div>
          <div className="text-right text-xs muted"><p>Feels like {weather?.apparentTemperatureC !== null && weather?.apparentTemperatureC !== undefined ? weather.apparentTemperatureC.toFixed(1) + "°C" : "—"}</p><p className="mt-1">Humidity {weather?.relativeHumidity !== null && weather?.relativeHumidity !== undefined ? weather.relativeHumidity + "%" : "—"}</p></div>
        </div>
      </section>

      <section className={"mb-6 flex items-start gap-3 rounded-xl border p-4 " + (deviceOnline ? "border-emerald-300/20 bg-emerald-300/5" : "border-amber-300/20 bg-amber-300/5")}>
        {deviceOnline ? <Wifi size={18} className="mt-0.5 shrink-0 text-emerald-200"/> : <WifiOff size={18} className="mt-0.5 shrink-0 text-amber-200"/>}
        <div className="min-w-0">
          <p className={"text-sm font-semibold " + statusTone}>{deviceOnline ? "Live device telemetry is being received" : loading ? "Connecting to telemetry service" : snapshot?.configured === false ? "Telemetry storage is not configured" : telemetry ? "Last packet is stale — waiting for the device" : "No live device packet received"}</p>
          <p className="mt-1 text-xs muted">{telemetry ? "Device " + telemetry.deviceId + " · Last packet " + lastPacket + " · " + packetAge + " seconds ago" : "Power the ESP8266 and ensure it is connected to Wi-Fi and sending authenticated telemetry."}</p>
          {snapshot?.error && <p className="mt-1 text-xs text-amber-200">{snapshot.error}</p>}
        </div>
      </section>

      <section id="prs-alert-center" className={"mb-6 overflow-hidden rounded-2xl border " + (alertTone === "warning" ? "border-amber-300/35 bg-amber-300/[.07]" : alertTone === "system" ? "border-red-300/25 bg-red-300/[.05]" : "border-emerald-300/20 bg-emerald-300/[.035]")}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.08] px-5 py-4">
          <div className="flex items-center gap-3"><span className={"grid h-10 w-10 place-items-center rounded-xl " + (alertTone === "warning" ? "bg-amber-300/10 text-amber-200" : alertTone === "system" ? "bg-red-300/10 text-red-200" : "bg-emerald-300/10 text-emerald-200")}><BellRing size={20}/></span><div><p className="text-[10px] font-bold tracking-[.2em] muted">PRS ALERT CENTER</p><h2 className="mt-1 text-base font-semibold">Driver awareness & system notifications</h2></div></div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={toggleAlertSound} className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-200 hover:border-cyan-200/30">{soundEnabled ? <Volume2 size={14}/> : <VolumeX size={14}/>} {soundEnabled ? "Sound enabled" : "Enable sound"}</button>
            {liveEventActive && <button onClick={() => setAlertAcknowledged(true)} disabled={alertAcknowledged} className="rounded-lg border border-amber-200/20 bg-amber-200/10 px-3 py-2 text-xs text-amber-100 disabled:opacity-50">{alertAcknowledged ? "Acknowledged" : "Acknowledge alert"}</button>}
          </div>
        </div>
        <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
          <div><div className="flex flex-wrap items-center gap-2"><span className={"rounded-full px-3 py-1 text-[9px] font-bold tracking-[.16em] " + (alertTone === "warning" ? "bg-amber-300/15 text-amber-100" : alertTone === "system" ? "bg-red-300/10 text-red-100" : "bg-emerald-300/10 text-emerald-100")}>{alertTone === "warning" ? "WARNING · LIVE EVENT" : alertTone === "system" ? "SYSTEM · CONNECTION" : "NORMAL · MONITORING"}</span><span className="text-[10px] muted">{telemetry?.deviceId ?? "PRS device"}</span></div><h3 className="mt-3 text-lg font-semibold">{alertTitle}</h3><p className="mt-1 max-w-3xl text-xs leading-5 muted">{alertDescription}</p>{liveEventActive && <p className="mt-2 text-[10px] text-amber-100/80">{alertAcknowledged ? "Operator acknowledged this alert." : "Operator acknowledgement pending."} {soundEnabled ? "Audible browser alert is armed for new event starts." : "Enable sound to hear a browser alert when a new event starts."}</p>}</div>
          <div className="min-w-[150px] rounded-xl border border-white/10 bg-black/20 px-4 py-3"><p className="text-[9px] tracking-[.16em] muted">ALERT SOURCE</p><p className="mt-2 text-sm font-semibold">{liveEventActive ? "ESP8266 event flag" : deviceOnline ? "Live telemetry" : "Connection monitor"}</p><p className="mt-1 text-[10px] muted">{liveEventActive ? "Experimental vibration" : deviceOnline ? "3-second polling" : "15-second freshness limit"}</p></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[.08] px-5 py-3 text-[10px] muted"><span>Vibration alerts from device telemetry · pressure simulation separately identified · no puncture diagnosis</span><span className="flex items-center gap-1">{soundEnabled ? <Volume2 size={12}/> : <BellOff size={12}/>} {soundEnabled ? "Browser sound on" : "Sound muted"}</span></div>
      </section>

      <section className="panel mb-6 p-5 sm:p-6" id="device-health">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[11px] tracking-[.18em] text-cyan-200">DEVICE HEALTH / SELF-DIAGNOSTICS</p><h2 className="mt-1 text-lg font-semibold">PRS device health & readiness</h2><p className="mt-1 text-xs muted">Status is derived from the latest authenticated telemetry and server response. No missing sensor is assumed to be healthy.</p></div>
          <span className={"rounded-full px-3 py-1.5 text-[10px] font-semibold " + (deviceOnline ? "bg-emerald-300/10 text-emerald-100" : "bg-amber-300/10 text-amber-100")}>{deviceOnline ? "DEVICE RESPONDING" : "ATTENTION REQUIRED"}</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">ESP8266 / telemetry</span>{deviceOnline ? <CheckCircle2 size={17} className="text-emerald-200"/> : <CircleAlert size={17} className="text-amber-200"/>}</div><p className="mt-3 text-lg font-semibold">{deviceState}</p><p className="mt-1 text-[11px] muted">{packetAge !== null ? "Last packet " + packetAge + "s ago · refresh 3s" : "No telemetry packet received"}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">MPU accelerometer</span>{fresh && telemetry?.mpu.connected ? <CheckCircle2 size={17} className="text-emerald-200"/> : <CircleAlert size={17} className="text-amber-200"/>}</div><p className="mt-3 text-lg font-semibold">{fresh && telemetry?.mpu.connected ? "Responding" : "Unavailable"}</p><p className="mt-1 text-[11px] muted">Raw axes and vibration score from device</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">NEO-6M GPS</span>{fresh && telemetry?.gps.fix ? <CheckCircle2 size={17} className="text-emerald-200"/> : <CircleAlert size={17} className="text-amber-200"/>}</div><p className="mt-3 text-lg font-semibold">{fresh && telemetry?.gps.fix ? "Satellite fix" : "No current fix"}</p><p className="mt-1 text-[11px] muted">{fresh && telemetry ? telemetry.gps.satellites + " satellites · position validity only" : "Waiting for fresh GPS telemetry"}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">Pressure input</span><CircleAlert size={17} className="text-amber-200"/></div><p className="mt-3 text-lg font-semibold">{fresh && telemetry?.pressure.simulated ? (telemetry.pressure.psi?.toFixed(1) ?? "—") + " PSI · Simulated" : "Not connected"}</p><p className="mt-1 text-[11px] muted">Simulated reference only · no physical pressure sensor is installed.</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">DS18B20 temperature</span>{fresh && telemetry?.temperature.connected ? <CheckCircle2 size={17} className="text-emerald-200"/> : <CircleAlert size={17} className="text-amber-200"/>}</div><p className="mt-3 text-lg font-semibold">{fresh && telemetry?.temperature.connected && telemetry.temperature.celsius !== null ? telemetry.temperature.celsius.toFixed(1) + " °C" : "Not detected"}</p><p className="mt-1 text-[11px] muted">{fresh && telemetry?.temperature.connected ? "Live reading from the physical DS18B20 probe." : "Waiting for a valid reading from the physical DS18B20 probe."}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">Cloud incident records</span>{incidentError ? <CircleAlert size={17} className="text-amber-200"/> : <CheckCircle2 size={17} className="text-emerald-200"/>}</div><p className="mt-3 text-lg font-semibold">{incidentError ? "Unavailable" : "Service responding"}</p><p className="mt-1 text-[11px] muted">{incidentCounts.total} persisted records · {incidentCounts.active} active</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-xs muted">OLED display</span>{fresh && telemetry?.oled.connected ? <CheckCircle2 size={17} className="text-emerald-200"/> : <CircleAlert size={17} className="text-amber-200"/>}</div><p className="mt-3 text-lg font-semibold">{fresh && telemetry?.oled.connected ? "Connected" : "Not detected"}</p><p className="mt-1 text-[11px] muted">SSD1306 display status reported by the ESP8266.</p></div>
        </div>
        <div className="mt-4 grid gap-3 rounded-xl border border-white/8 bg-black/20 p-4 sm:grid-cols-3">
          <div><p className="text-[10px] uppercase tracking-wider muted">Device uptime</p><p className="mt-1 text-sm font-semibold tabular-nums">{fresh ? uptimeLabel : "—"}</p></div>
          <div><p className="text-[10px] uppercase tracking-wider muted">Last successful packet</p><p className="mt-1 text-sm font-semibold">{fresh ? lastPacket : "No fresh packet"}</p></div>
          <div><p className="text-[10px] uppercase tracking-wider muted">Calibration declaration</p><p className="mt-1 text-sm font-semibold text-amber-100">Formal calibration not recorded</p></div>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Device connection" value={deviceState} icon={deviceOnline ? Radio : WifiOff} foot={telemetry?.deviceId ?? "Awaiting authenticated packet"} alert={!deviceOnline}/>
        <Metric label="MPU / vibration" value={fresh && telemetry?.mpu.connected ? "CONNECTED" : "UNAVAILABLE"} icon={Activity} foot={fresh && telemetry ? "Latest measured score: " + Math.round(telemetry.mpu.vibrationScore) : "No current sensor reading"} alert={!fresh || !telemetry?.mpu.connected}/>
        <Metric label="GPS receiver" value={fresh && telemetry?.gps.fix ? "FIX AVAILABLE" : fresh ? "NO FIX" : "UNAVAILABLE"} icon={MapPin} foot={fresh && telemetry ? telemetry.gps.satellites + " satellites in latest packet" : "No current GPS status"} alert={!fresh || !telemetry?.gps.fix}/>
        <Metric label="Device uptime" value={fresh && telemetry ? String(Math.floor(telemetry.uptimeSeconds / 60)) : "—"} unit={fresh && telemetry ? "min" : undefined} icon={Gauge} foot={fresh && telemetry ? telemetry.uptimeSeconds + " seconds since boot" : "Uptime unavailable"} alert={!fresh}/>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <section className="panel grid-bg p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-[11px] tracking-[.18em] muted">MPU SENSOR · MEASURED TELEMETRY</p><h2 className="mt-1 text-lg font-semibold">Live vibration signal</h2><p className="mt-1 text-xs muted">Vibration score received directly from PRS-ESP8266.</p></div>
            <div className="flex gap-1 rounded-lg border border-white/10 p-1">{(["1m", "5m", "15m"] as const).map((item) => <button key={item} onClick={() => setRange(item)} className={"rounded-md px-3 py-1.5 text-xs " + (range === item ? "bg-cyan-300/15 text-cyan-100" : "text-slate-400 hover:text-white")}>{item}</button>)}</div>
          </div>
          <div className="mt-5 h-[280px] w-full">
            {chartData.length >= 2 ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}>
              <defs><linearGradient id="liveSignalFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#62d9ee" stopOpacity={.3}/><stop offset="100%" stopColor="#62d9ee" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid stroke="rgba(148,163,184,.12)" vertical={false}/>
              <XAxis dataKey="time" minTickGap={28} tick={{fill:"#8190a3",fontSize:10}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fill:"#8190a3",fontSize:10}} axisLine={false} tickLine={false} width={48}/>
              <Tooltip labelStyle={{color:"#e8eef5"}} contentStyle={{background:"#101720",border:"1px solid #263443",borderRadius:10,fontSize:12}} formatter={(value) => [String(Math.round(Number(value))), "Vibration score"]}/>
              <Area type="monotone" dataKey="vibrationScore" name="Vibration score" stroke="#62d9ee" strokeWidth={2} fill="url(#liveSignalFill)" isAnimationActive={false}/>
            </AreaChart></ResponsiveContainer> : <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/10 text-center">
              <Activity size={27} className="text-slate-500"/>
              <p className="mt-3 text-sm font-medium text-slate-300">{chartData.length === 1 ? "Collecting live samples…" : "Waiting for live sensor history"}</p>
              <p className="mt-1 max-w-sm text-xs muted">Only real ESP8266 packets appear here. Keep the device online; the chart builds as new readings arrive.</p>
            </div>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-white/8 bg-white/[.025] p-3"><p className="text-[10px] uppercase tracking-wider muted">Latest score</p><p className="mt-1 text-lg font-semibold">{fresh && telemetry ? Math.round(telemetry.mpu.vibrationScore) : "—"}</p></div>
            <div className="rounded-lg border border-white/8 bg-white/[.025] p-3"><p className="text-[10px] uppercase tracking-wider muted">Window average</p><p className="mt-1 text-lg font-semibold">{avgScore ?? "—"}</p></div>
            <div className="rounded-lg border border-white/8 bg-white/[.025] p-3"><p className="text-[10px] uppercase tracking-wider muted">Samples stored</p><p className="mt-1 text-lg font-semibold">{chartData.length}</p></div>
            <div className="rounded-lg border border-white/8 bg-white/[.025] p-3"><p className="text-[10px] uppercase tracking-wider muted">Window</p><p className="mt-1 text-lg font-semibold">{range}</p></div>
          </div>
          <p className="mt-3 text-[10px] muted">Graph points are device packets stored by the server. A missing point means no packet was received.</p>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><p className="text-[11px] tracking-[.18em] muted">CURRENT DEVICE STATE</p><h2 className="mt-1 text-lg font-semibold">Live sensor readings</h2></div><Radio size={19} className="text-cyan-200"/></div>
          <div className="mt-4 space-y-1">
            <StateLine label="ESP8266 Wi-Fi / API" value={deviceOnline ? "Online" : deviceState} good={deviceOnline}/>
            <StateLine label="MPU sensor" value={fresh && telemetry?.mpu.connected ? "Connected" : "Unavailable"} good={fresh && Boolean(telemetry?.mpu.connected)}/>
            <StateLine label="GPS receiver" value={fresh && telemetry?.gps.fix ? "Fix · " + telemetry.gps.satellites + " satellites" : "No fix / unavailable"} good={fresh && Boolean(telemetry?.gps.fix)}/>
            <StateLine label="Pressure input" value={fresh && telemetry?.pressure.simulated ? "Simulated · " + (telemetry.pressure.psi?.toFixed(1) ?? "—") + " PSI" : "Not connected"} warn/>
            <StateLine label="Temperature probe" value={fresh && telemetry?.temperature.connected && telemetry.temperature.celsius !== null ? "Connected · " + telemetry.temperature.celsius.toFixed(1) + " °C" : "Not detected / unavailable"} good={fresh && Boolean(telemetry?.temperature.connected && telemetry.temperature.celsius !== null)} warn={!fresh || !telemetry?.temperature.connected || telemetry.temperature.celsius === null}/>
            <StateLine label="OLED display" value={fresh && telemetry?.oled.connected ? "Connected · SSD1306" : "Not detected / unavailable"} good={fresh && Boolean(telemetry?.oled.connected)} warn={!fresh || !telemetry?.oled.connected}/>
          </div>
          <div className="mt-5 rounded-xl border border-white/8 bg-black/20 p-4">
            <p className="text-[10px] uppercase tracking-[.16em] muted">Raw accelerometer axes</p>
            <div className="mt-3 grid grid-cols-3 gap-2">{[
              ["X", telemetry?.mpu.ax], ["Y", telemetry?.mpu.ay], ["Z", telemetry?.mpu.az],
            ].map(([axis, value]) => <div key={String(axis)}><p className="text-xs muted">{String(axis)}</p><p className="mt-1 text-sm font-semibold tabular-nums">{fresh && typeof value === "number" ? Math.round(value) : "—"}</p></div>)}</div>
          </div>
        </section>
      </div>


      <section className="panel mb-5 p-5 sm:p-6" id="live-signal">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[11px] tracking-[.18em] text-cyan-200">TELEMETRY ANALYTICS</p><h2 className="mt-1 text-lg font-semibold">Vibration performance snapshot</h2><p className="mt-1 text-xs muted">Computed from real device history in the selected chart window ({range}). These are signal statistics, not puncture probabilities.</p></div><div className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[10px] muted">{chartData.length} stored samples</div></div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Average score</p><p className="mt-2 text-2xl font-semibold tabular-nums">{avgScore ?? "—"}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Peak score</p><p className="mt-2 text-2xl font-semibold tabular-nums">{maxScore ?? "—"}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Minimum score</p><p className="mt-2 text-2xl font-semibold tabular-nums">{minScore ?? "—"}</p></div>
          <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Event-active samples</p><p className="mt-2 text-2xl font-semibold tabular-nums">{chartData.length ? eventActiveSamples : "—"}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-black/20 px-4 py-3"><div className="flex items-center gap-2 text-xs"><Cpu size={15} className="text-cyan-200"/> <span className="muted">Data source</span><strong>ESP8266 stored telemetry</strong></div><span className="text-[10px] muted">{chartData.length ? "Window statistics update with live history" : "Waiting for real samples — no placeholder analytics"}</span></div>
      </section>

      <section className="panel mt-5 p-5 sm:p-6" id="gps-location">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[11px] tracking-[.18em] muted">NEO-6M GPS · LIVE RECEIVER DATA</p><h2 className="mt-1 text-lg font-semibold">GPS location & navigation</h2><p className="mt-1 text-xs muted">Coordinates are shown only when the latest device packet contains a valid satellite fix.</p></div>
          <span className={"rounded-full px-3 py-1.5 text-[10px] font-semibold " + (fresh && telemetry?.gps.fix && telemetry.gps.latitude !== null && telemetry.gps.longitude !== null ? "bg-emerald-300/10 text-emerald-200" : "bg-amber-300/10 text-amber-200")}>{fresh && telemetry?.gps.fix ? "SATELLITE FIX" : "NO CURRENT FIX"}</span>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-[.9fr_1.5fr]">
          <div className="grid grid-cols-2 gap-3 content-start">
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Latitude</p><p className="mt-2 break-all text-lg font-semibold tabular-nums">{fresh && telemetry?.gps.fix && telemetry.gps.latitude !== null ? telemetry.gps.latitude.toFixed(6) : "—"}</p></div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Longitude</p><p className="mt-2 break-all text-lg font-semibold tabular-nums">{fresh && telemetry?.gps.fix && telemetry.gps.longitude !== null ? telemetry.gps.longitude.toFixed(6) : "—"}</p></div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Satellites</p><p className="mt-2 text-lg font-semibold">{fresh && telemetry ? telemetry.gps.satellites : "—"}</p></div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">Fix status</p><p className="mt-2 text-lg font-semibold">{fresh && telemetry ? telemetry.gps.fix ? "Valid" : "No fix" : "—"}</p></div>
            <div className="col-span-2 rounded-xl border border-white/8 bg-black/20 p-4"><p className="text-[10px] uppercase tracking-wider muted">GPS data timestamp</p><p className="mt-2 text-sm font-medium">{fresh && telemetry ? new Date(telemetry.receivedAt).toLocaleString() : "Waiting for live GPS packet"}</p></div>
            {fresh && telemetry?.gps.fix && telemetry.gps.latitude !== null && telemetry.gps.longitude !== null && <a className="col-span-2 text-sm text-cyan-200 underline underline-offset-4" href={"https://www.google.com/maps?q=" + telemetry.gps.latitude + "," + telemetry.gps.longitude} target="_blank" rel="noreferrer">Open exact live coordinates in Google Maps ↗</a>}
          </div>
          <div className="min-h-[280px] overflow-hidden rounded-xl border border-white/10 bg-black/20">
            {fresh && telemetry?.gps.fix && telemetry.gps.latitude !== null && telemetry.gps.longitude !== null
              ? <iframe title="Live GPS map" className="h-[300px] w-full border-0" loading="lazy" src={"https://www.openstreetmap.org/export/embed.html?bbox=" + (telemetry.gps.longitude - 0.01) + "%2C" + (telemetry.gps.latitude - 0.01) + "%2C" + (telemetry.gps.longitude + 0.01) + "%2C" + (telemetry.gps.latitude + 0.01) + "&layer=mapnik&marker=" + telemetry.gps.latitude + "%2C" + telemetry.gps.longitude}/>
              : <div className="flex h-full min-h-[280px] flex-col items-center justify-center px-5 text-center"><MapPin size={28} className="text-slate-500"/><p className="mt-3 text-sm font-medium text-slate-300">Map will appear after a valid GPS fix</p><p className="mt-1 text-xs muted">Keep the NEO-6M antenna with a clear view of the sky.</p></div>}
          </div>
        </div>
        <p className="mt-3 text-[10px] muted">Location is sensitive. Exact coordinates are now visible on this dashboard; share the dashboard link carefully.</p>
      </section>


      <NearbyServices gpsLocation={fresh && telemetry?.gps.fix && telemetry.gps.latitude !== null && telemetry.gps.longitude !== null ? { latitude: telemetry.gps.latitude, longitude: telemetry.gps.longitude } : null} />

      <section className="panel mt-5 p-5 sm:p-6" id="incident-center">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><p className="text-[11px] tracking-[.18em] muted">PERSISTENT EVENT RECORDS</p><h2 className="mt-1 text-lg font-semibold">Incident Center</h2><p className="mt-1 text-xs muted">Start/end records are created from the firmware event flag. Locations are snapshots from the event packets.</p></div>
          <div className="flex items-center gap-2"><button onClick={exportIncidents} disabled={!incidents.length} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 disabled:opacity-40">Export CSV</button><span className="rounded-full bg-cyan-300/10 px-3 py-1.5 text-[10px] font-semibold text-cyan-100">LIVE INCIDENT LOG</span></div>
        </div>
        {eventNotice && <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3"><div className="flex gap-2 text-sm text-amber-100"><AlertTriangle size={17} className="mt-0.5 shrink-0"/>{eventNotice}</div><button onClick={() => setEventNotice("")} className="text-xs text-amber-100/70 hover:text-white">Dismiss</button></div>}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Total", incidentCounts.total], ["Active", incidentCounts.active],
            ["Resolved", incidentCounts.resolved], ["Interrupted", incidentCounts.interrupted],
          ].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-white/8 bg-black/20 p-3"><p className="text-[10px] uppercase tracking-wider muted">{String(label)}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p></div>)}
        </div>
        {incidentError && <p className="mt-3 text-xs text-amber-200">{incidentError}</p>}
        {incidents[0]?.startLocation && <div className="mt-4 overflow-hidden rounded-xl border border-white/10"><iframe title="Latest incident location" className="h-52 w-full border-0" loading="lazy" src={"https://www.openstreetmap.org/export/embed.html?bbox=" + (incidents[0].startLocation.longitude - 0.01) + "%2C" + (incidents[0].startLocation.latitude - 0.01) + "%2C" + (incidents[0].startLocation.longitude + 0.01) + "%2C" + (incidents[0].startLocation.latitude + 0.01) + "&layer=mapnik&marker=" + incidents[0].startLocation.latitude + "%2C" + incidents[0].startLocation.longitude}/></div>}\n        <div className="mt-4 space-y-3">
          {incidents.length ? incidents.map((incident) => <article key={incident.id} className="incident-record rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><p className="text-sm font-semibold">{incident.id}</p><p className="mt-1 text-xs muted">{incident.deviceId} · {new Date(incident.startedAt).toLocaleString()}</p></div>
              <span className={"rounded-full px-3 py-1 text-[10px] font-semibold " + (incident.status === "ACTIVE" ? "bg-amber-300/10 text-amber-100" : incident.status === "INTERRUPTED" ? "bg-red-300/10 text-red-100" : "bg-emerald-300/10 text-emerald-100")}>{incident.status}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div><p className="text-[10px] muted">Start score</p><p className="mt-1 text-sm font-semibold">{Math.round(incident.startVibration.score)}</p></div>
              <div><p className="text-[10px] muted">End score</p><p className="mt-1 text-sm font-semibold">{incident.endVibration ? Math.round(incident.endVibration.score) : "—"}</p></div>
              <div><p className="text-[10px] muted">Duration</p><p className="mt-1 text-sm font-semibold">{incident.durationSeconds !== null ? incident.durationSeconds + " sec" : incident.status === "ACTIVE" ? "In progress" : "Unknown"}</p></div>
              <div><p className="text-[10px] muted">GPS snapshot</p><p className="mt-1 text-sm font-semibold">{incident.startLocation ? "Available" : "Unavailable"}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              {incident.startLocation && <a className="text-cyan-200 underline underline-offset-4" href={"https://www.google.com/maps?q=" + incident.startLocation.latitude + "," + incident.startLocation.longitude} target="_blank" rel="noreferrer">Open start location ↗</a>}
              {incident.endLocation && <a className="text-cyan-200 underline underline-offset-4" href={"https://www.google.com/maps?q=" + incident.endLocation.latitude + "," + incident.endLocation.longitude} target="_blank" rel="noreferrer">Open end location ↗</a>}
              <span className="muted">{incident.endedAt ? "Ended " + new Date(incident.endedAt).toLocaleString() : incident.status === "INTERRUPTED" ? "Telemetry stopped during event" : "Waiting for event end"}</span>
            </div>
          </article>) : <div className="rounded-xl border border-dashed border-white/10 p-7 text-center"><Activity size={25} className="mx-auto text-slate-500"/><p className="mt-3 text-sm font-medium">No recorded incidents yet</p><p className="mt-1 text-xs muted">A record will appear when the ESP8266 reports eventActive = true. No sample incidents are inserted.</p></div>}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-2"><Zap size={18} className="text-cyan-200"/><h2 className="font-semibold">Vibration event monitor</h2></div>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-black/20 p-4">
            <div><p className="text-xs muted">Firmware-reported event state</p><p className="mt-2 text-lg font-semibold">{fresh && telemetry ? telemetry.mpu.eventActive ? "EVENT ACTIVE" : "NORMAL" : "NO LIVE STATE"}</p></div>
            <span className={"rounded-full px-3 py-1.5 text-[10px] font-semibold tracking-wider " + (fresh && telemetry?.mpu.eventActive ? "bg-amber-300/10 text-amber-200" : "bg-white/5 text-slate-300")}>{fresh && telemetry ? telemetry.mpu.eventActive ? "EXPERIMENTAL ALERT" : "NO ACTIVE EVENT" : "WAITING"}</span>
          </div>
          <p className="mt-3 text-xs muted">This is the firmware&apos;s experimental vibration flag. It is not a validated puncture detector and does not confirm tyre damage.</p>
        </section>

        <section className="panel p-5 sm:p-6" id="integration-status">
          <div className="flex items-center gap-2"><ShieldCheck size={18} className="text-cyan-200"/><h2 className="font-semibold">Sensor integration status</h2></div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><Gauge size={17} className="text-amber-200"/><p className="mt-3 text-sm font-semibold">Pressure</p><p className="mt-1 text-xs text-amber-200">{fresh && telemetry?.pressure.simulated ? "Simulated · " + (telemetry.pressure.psi?.toFixed(1) ?? "—") + " PSI" : "Not connected"}</p><p className="mt-2 text-[11px] muted">Simulated reference only. No physical pressure sensor measurement is claimed.</p></div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><Thermometer size={17} className="text-amber-200"/><p className="mt-3 text-sm font-semibold">Temperature</p><p className={"mt-1 text-xs " + (fresh && telemetry?.temperature.connected ? "text-emerald-200" : "text-amber-200")}>{fresh && telemetry?.temperature.connected && telemetry.temperature.celsius !== null ? telemetry.temperature.celsius.toFixed(1) + " °C · LIVE" : "Waiting for probe data"}</p><p className="mt-2 text-[11px] muted">Measured from the connected DS18B20 probe; stale or invalid readings are not displayed as live.</p></div>
            <div className="rounded-xl border border-white/8 bg-black/20 p-4"><Radio size={17} className="text-cyan-200"/><p className="mt-3 text-sm font-semibold">OLED display</p><p className={"mt-1 text-xs " + (fresh && telemetry?.oled.connected ? "text-emerald-200" : "text-amber-200")}>{fresh && telemetry?.oled.connected ? "Connected · SSD1306" : "Waiting for device status"}</p><p className="mt-2 text-[11px] muted">Local status display, independently verified by the ESP8266.</p></div>
          </div>
        </section>
      </div>

      <footer className="flex flex-col justify-between gap-2 py-7 text-[11px] muted sm:flex-row"><span>PRS · Puncture Rescue System / Engineering prototype</span><span>LIVE DEVICE DATA ONLY · NOT CERTIFIED FOR ROAD-SAFETY DECISIONS</span></footer>
    </div>
  </main>;
}
