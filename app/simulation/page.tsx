"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Activity, ArrowLeft, Gauge, RotateCcw, Thermometer, TriangleAlert, CheckCircle2, Info, Play } from "lucide-react";

type Scenario = "normal" | "low-pressure" | "high-temperature" | "combined" | "custom";
const presets: Record<Exclude<Scenario, "custom">, { label: string; pressure: number; temperature: number; vibration: number; description: string }> = {
  normal: { label: "Normal condition", pressure: 32, temperature: 30, vibration: 120, description: "All simulated values are within the example operating bands." },
  "low-pressure": { label: "Low pressure", pressure: 22, temperature: 32, vibration: 180, description: "Pressure is below the illustrative 26 PSI warning threshold." },
  "high-temperature": { label: "High temperature", pressure: 32, temperature:  fifty(), vibration: 190, description: "Temperature is above the illustrative 45 °C warning threshold." },
  combined: { label: "Combined abnormal", pressure: 21, temperature: 52, vibration: 420, description: "Low pressure and high temperature are shown together for a combined alert." },
};
function fifty() { return 50; }

export default function SimulationLab() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [pressure, setPressure] = useState(32);
  const [temperature, setTemperature] = useState(30);
  const [vibration, setVibration] = useState(120);
  const [running, setRunning] = useState(true);

  const pressureLow = pressure < 26;
  const pressureHigh = pressure > 38;
  const temperatureHigh = temperature > 45;
  const vibrationHigh = vibration > 300;
  const alerts = [pressureLow && "Low tyre pressure", pressureHigh && "High tyre pressure", temperatureHigh && "High temperature", vibrationHigh && "Elevated vibration"].filter(Boolean) as string[];
  const state = alerts.length ? "ABNORMAL CONDITION" : "NORMAL CONDITION";
  const statusColor = alerts.length ? "text-amber-200" : "text-emerald-200";
  const choose = (key: Exclude<Scenario, "custom">) => {
    const item = presets[key];
    setScenario(key); setPressure(item.pressure); setTemperature(item.temperature); setVibration(item.vibration); setRunning(true);
  };
  const update = (kind: "pressure" | "temperature" | "vibration", value: number) => {
    setScenario("custom"); setRunning(true);
    if (kind === "pressure") setPressure(value);
    if (kind === "temperature") setTemperature(value);
    if (kind === "vibration") setVibration(value);
  };
  const description = useMemo(() => scenario === "custom" ? "Custom values selected with the controls." : presets[scenario].description, [scenario]);

  return <main className="min-h-screen">
    <header className="border-b border-white/10 bg-[#090e15]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-7">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200"><Activity size={21}/></div><div><p className="text-sm font-semibold tracking-[.14em]">PRS <span className="text-cyan-200">SIMULATION LAB</span></p><p className="text-[10px] tracking-[.18em] muted">CONTROLLED SCENARIO DEMONSTRATOR</p></div></div>
        <Link href="/" className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-cyan-200/30 hover:text-white"><ArrowLeft size={14}/> Live dashboard</Link>
      </div>
    </header>

    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-7">
      <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="text-xs font-semibold tracking-[.22em] text-cyan-200">DEMONSTRATION ENVIRONMENT</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Tyre condition simulator<span className="text-cyan-200">.</span></h1><p className="mt-2 max-w-2xl text-sm muted">Explore how the proposed PRS logic responds to different tyre-condition scenarios without changing or writing to live device telemetry.</p></div><span className="w-fit rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-2 text-[10px] font-bold tracking-[.15em] text-amber-100">SIMULATION ONLY</span></div>

      <section className="mb-5 rounded-xl border border-amber-300/20 bg-amber-300/[.06] p-4"><div className="flex gap-3"><Info size={18} className="mt-0.5 shrink-0 text-amber-200"/><div><p className="text-sm font-semibold text-amber-100">These are illustrative values, not sensor measurements</p><p className="mt-1 text-xs leading-5 text-slate-300">This page runs locally in your browser. It does not send simulated pressure, temperature or vibration to the live API, incident history, or research dataset. Thresholds are demonstration settings, not validated tyre-safety limits.</p></div></div></section>

      <section className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[11px] tracking-[.18em] muted">SCENARIO PRESETS</p><h2 className="mt-1 text-lg font-semibold">Choose a demonstration</h2></div><button onClick={() => { choose("normal"); }} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:text-white"><RotateCcw size={14}/> Reset</button></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(presets) as Array<Exclude<Scenario, "custom">>).map((key) => <button key={key} onClick={() => choose(key)} className={"rounded-xl border p-4 text-left transition " + (scenario === key ? "border-cyan-200/50 bg-cyan-300/10" : "border-white/10 bg-black/15 hover:border-white/25")}><p className="text-sm font-semibold">{presets[key].label}</p><p className="mt-2 text-xs leading-5 muted">{presets[key].description}</p><span className="mt-4 inline-flex items-center gap-1 text-[10px] font-semibold tracking-wider text-cyan-200"><Play size={11}/> LOAD SCENARIO</span></button>)}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="panel p-5 sm:p-6">
          <div><p className="text-[11px] tracking-[.18em] muted">SIMULATED SENSOR INPUTS</p><h2 className="mt-1 text-lg font-semibold">Adjust values manually</h2><p className="mt-1 text-xs muted">Changing any slider switches the scenario to Custom.</p></div>
          <div className="mt-6 space-y-7">
            <div><div className="mb-3 flex items-center justify-between"><label className="flex items-center gap-2 text-sm font-medium"><Gauge size={16} className="text-cyan-200"/> Tyre pressure</label><strong className="text-xl tabular-nums">{pressure} <span className="text-xs font-normal muted">PSI</span></strong></div><input aria-label="Simulated tyre pressure" type="range" min="15" max="45" step="1" value={pressure} onChange={e => update("pressure", Number(e.target.value))} className="w-full accent-cyan-300"/><div className="mt-2 flex justify-between text-[10px] muted"><span>15 PSI</span><span>45 PSI</span></div><p className="mt-2 text-xs muted">Illustrative warning band: below 26 PSI or above 38 PSI.</p></div>
            <div><div className="mb-3 flex items-center justify-between"><label className="flex items-center gap-2 text-sm font-medium"><Thermometer size={16} className="text-cyan-200"/> Temperature</label><strong className="text-xl tabular-nums">{temperature} <span className="text-xs font-normal muted">°C</span></strong></div><input aria-label="Simulated temperature" type="range" min="15" max="80" step="1" value={temperature} onChange={e => update("temperature", Number(e.target.value))} className="w-full accent-cyan-300"/><div className="mt-2 flex justify-between text-[10px] muted"><span>15 °C</span><span>80 °C</span></div><p className="mt-2 text-xs muted">Illustrative high-temperature alert: above 45 °C.</p></div>
            <div><div className="mb-3 flex items-center justify-between"><label className="flex items-center gap-2 text-sm font-medium"><Activity size={16} className="text-cyan-200"/> Vibration score</label><strong className="text-xl tabular-nums">{vibration}</strong></div><input aria-label="Simulated vibration score" type="range" min="0" max="600" step="10" value={vibration} onChange={e => update("vibration", Number(e.target.value))} className="w-full accent-cyan-300"/><div className="mt-2 flex justify-between text-[10px] muted"><span>0</span><span>600</span></div><p className="mt-2 text-xs muted">Illustrative elevated-vibration flag: above 300. Not a puncture diagnosis.</p></div>
          </div>
        </section>

        <section className="panel grid-bg p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><p className="text-[11px] tracking-[.18em] muted">SIMULATED SYSTEM OUTPUT</p><h2 className="mt-1 text-lg font-semibold">Condition assessment</h2></div><span className={"rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-wider " + (alerts.length ? "border-amber-300/25 bg-amber-300/10 text-amber-100" : "border-emerald-300/25 bg-emerald-300/10 text-emerald-100")}>{alerts.length ? "ALERT" : "NORMAL"}</span></div>
          <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4"><p className="text-[10px] tracking-[.16em] muted">OVERALL CONDITION</p><p className={"mt-2 text-2xl font-semibold " + statusColor}>{state}</p><p className="mt-2 text-xs leading-5 muted">{description}</p></div>
          <div className="mt-4 space-y-3">
            {[{label:"Pressure status",value:pressureLow?"LOW":pressureHigh?"HIGH":"NORMAL",bad:pressureLow||pressureHigh},{label:"Temperature status",value:temperatureHigh?"HIGH":"NORMAL",bad:temperatureHigh},{label:"Vibration status",value:vibrationHigh?"ELEVATED":"NORMAL",bad:vibrationHigh}].map(row => <div key={row.label} className="flex items-center justify-between rounded-lg border border-white/8 bg-black/15 px-3 py-3"><span className="text-xs muted">{row.label}</span><span className={"text-xs font-semibold " + (row.bad?"text-amber-200":"text-emerald-200")}>{row.value}</span></div>)}
          </div>
          <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center gap-2">{alerts.length ? <TriangleAlert size={16} className="text-amber-200"/> : <CheckCircle2 size={16} className="text-emerald-200"/>}<p className="text-sm font-semibold">System response</p></div>{alerts.length ? <ul className="mt-3 space-y-2">{alerts.map(alert => <li key={alert} className="flex gap-2 text-xs text-amber-100"><span>•</span>{alert}</li>)}</ul> : <p className="mt-3 text-xs text-emerald-100">No simulated warning conditions detected.</p>}<p className="mt-3 text-[10px] muted">Rule-based demonstration output only. No real-time alert is sent.</p></div>
          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4"><span className="text-xs muted">Scenario status</span><span className="text-xs font-semibold text-cyan-200">{scenario === "custom" ? "CUSTOM" : presets[scenario].label.toUpperCase()}</span></div>
        </section>
      </div>

      <section className="panel mt-5 p-5 sm:p-6"><div className="flex items-center gap-2"><Info size={17} className="text-cyan-200"/><h2 className="text-sm font-semibold">How to explain this during the presentation</h2></div><ol className="mt-4 grid gap-3 text-xs leading-5 muted sm:grid-cols-3"><li className="rounded-lg border border-white/8 bg-black/15 p-3"><strong className="text-slate-200">1. Live prototype</strong><p className="mt-1">Show actual ESP8266 vibration, GPS and cloud telemetry on the Live Dashboard.</p></li><li className="rounded-lg border border-white/8 bg-black/15 p-3"><strong className="text-slate-200">2. Sensor integration status</strong><p className="mt-1">Explain that pressure sensor integration is pending and temperature communication is under validation.</p></li><li className="rounded-lg border border-white/8 bg-black/15 p-3"><strong className="text-slate-200">3. Proposed response logic</strong><p className="mt-1">Use this isolated simulator to illustrate how future pressure and temperature inputs could trigger warnings.</p></li></ol></section>
      <footer className="flex flex-col justify-between gap-2 py-7 text-[11px] muted sm:flex-row"><span>PRS · Puncture Rescue System / Simulation Lab</span><span>SIMULATED VALUES ONLY · NOT FOR SAFETY DECISIONS</span></footer>
    </div>
  </main>;
}
