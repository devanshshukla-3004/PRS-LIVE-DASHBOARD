"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowLeft, ArrowRight, BatteryCharging, BellRing, CheckCircle2,
  CircleDot, Cloud, Gauge, MapPin, Radio, RotateCcw, ShieldAlert,
  Thermometer, TriangleAlert, Waves, Wifi, Zap, Cpu, GaugeCircle, Info
} from "lucide-react";

type Scenario = "normal" | "low-pressure" | "high-temperature" | "high-vibration" | "combined" | "custom";
type Values = { pressure: number; temperature: number; vibration: number };

const presets: Record<Exclude<Scenario, "custom">, { label: string; short: string; description: string; values: Values }> = {
  normal: { label: "Nominal operation", short: "NORMAL", description: "All illustrative inputs remain inside the configured demonstration bands.", values: { pressure: 32, temperature: 30, vibration: 120 } },
  "low-pressure": { label: "Pressure drop", short: "PRESSURE", description: "The simulated tyre pressure has crossed the low-pressure warning threshold.", values: { pressure: 22, temperature: 32, vibration: 180 } },
  "high-temperature": { label: "Thermal rise", short: "THERMAL", description: "The simulated temperature input has crossed the high-temperature alert threshold.", values: { pressure: 32, temperature: 51, vibration: 190 } },
  "high-vibration": { label: "Vibration anomaly", short: "VIBRATION", description: "The simulated vibration score is elevated. This is an anomaly flag, not a puncture diagnosis.", values: { pressure: 31, temperature: 34, vibration: 430 } },
  combined: { label: "Multi-signal anomaly", short: "COMBINED", description: "Multiple illustrative inputs are outside their example operating bands at the same time.", values: { pressure: 21, temperature: 52, vibration: 440 } },
};

const fmt = (n: number) => n.toLocaleString("en-IN");

export default function SimulationLab() {
  const [scenario, setScenario] = useState<Scenario>("normal");
  const [values, setValues] = useState<Values>(presets.normal.values);
  const [showLogic, setShowLogic] = useState(true);

  const flags = useMemo(() => ({
    low: values.pressure < 26,
    high: values.pressure > 38,
    thermal: values.temperature > 45,
    vibration: values.vibration > 300,
  }), [values]);
  const activeFlags = Object.values(flags).filter(Boolean).length;
  const overall = activeFlags === 0 ? "NOMINAL" : activeFlags > 1 ? "MULTI-SIGNAL ALERT" : "WARNING";
  const severity = activeFlags === 0 ? "nominal" : activeFlags > 1 ? "critical" : "warning";
  const choose = (key: Exclude<Scenario, "custom">) => { setScenario(key); setValues(presets[key].values); };
  const update = (key: keyof Values, value: number) => { setScenario("custom"); setValues(v => ({ ...v, [key]: value })); };
  const explanation = scenario === "custom" ? "Custom demonstration inputs are being assessed by the illustrative rule set." : presets[scenario].description;
  const alerts = [
    flags.low && "Low pressure threshold crossed",
    flags.high && "High pressure threshold crossed",
    flags.thermal && "High temperature threshold crossed",
    flags.vibration && "Elevated vibration score",
  ].filter(Boolean) as string[];

  const metrics = [
    { label: "TYRE PRESSURE", value: values.pressure, unit: "PSI", icon: Gauge, flag: flags.low || flags.high, detail: "Example band 26–38 PSI" },
    { label: "TEMPERATURE", value: values.temperature, unit: "°C", icon: Thermometer, flag: flags.thermal, detail: "Example alert above 45 °C" },
    { label: "VIBRATION INDEX", value: values.vibration, unit: "SCORE", icon: Waves, flag: flags.vibration, detail: "Example flag above 300" },
  ];

  return <main className="min-h-screen bg-[#070b11] text-slate-100">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#080d14]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-7">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-300/10 text-cyan-200"><Activity size={21}/></div>
          <div><p className="text-sm font-bold tracking-[.16em]">PRS <span className="text-cyan-200">ENGINEERING CONSOLE</span></p><p className="text-[9px] tracking-[.2em] text-slate-500">PUNCTURE RESCUE SYSTEM · SCENARIO SIMULATOR</p></div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-amber-300/20 bg-amber-300/[.07] px-3 py-1.5 text-[9px] font-bold tracking-[.15em] text-amber-200 sm:inline-flex">OFFLINE SIMULATION</span>
          <Link href="/" className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-cyan-200/40 hover:text-white"><ArrowLeft size={14}/> Live system</Link>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-7">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-cyan-200"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300"/> CONTROLLED DEMONSTRATION ENVIRONMENT</div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tyre intelligence <span className="text-cyan-200">test bench.</span></h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Explore the proposed PRS monitoring logic, inspect signal states and demonstrate how abnormal inputs could move through the system.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2"><p className="text-[9px] tracking-widest text-slate-500">MODE</p><p className="mt-1 text-xs font-semibold text-amber-200">SIMULATION ONLY</p></div>
          <div className="rounded-lg border border-white/10 bg-white/[.03] px-3 py-2"><p className="text-[9px] tracking-widest text-slate-500">RULE ENGINE</p><p className="mt-1 text-xs font-semibold text-cyan-200">LOCAL / CLIENT-SIDE</p></div>
        </div>
      </div>

      <section className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#101925] p-4"><div className="flex items-center justify-between"><span className="text-[10px] tracking-[.16em] text-slate-500">CURRENT SCENARIO</span><CircleDot size={16} className="text-cyan-200"/></div><p className="mt-3 text-lg font-semibold">{scenario === "custom" ? "Custom test" : presets[scenario].label}</p><p className="mt-1 text-xs text-slate-500">Selectable test condition</p></div>
        <div className="rounded-xl border border-white/10 bg-[#101925] p-4"><div className="flex items-center justify-between"><span className="text-[10px] tracking-[.16em] text-slate-500">SIGNALS OUT OF BAND</span><Activity size={16} className="text-cyan-200"/></div><p className="mt-3 text-2xl font-semibold tabular-nums">{activeFlags}<span className="ml-2 text-xs font-normal text-slate-500">/ 4 checks</span></p><p className="mt-1 text-xs text-slate-500">Calculated from current simulated inputs</p></div>
        <div className={"rounded-xl border p-4 " + (severity === "nominal" ? "border-emerald-300/20 bg-emerald-300/[.05]" : "border-amber-300/20 bg-amber-300/[.05]")}><div className="flex items-center justify-between"><span className="text-[10px] tracking-[.16em] text-slate-500">RULE ENGINE ASSESSMENT</span>{severity === "nominal" ? <CheckCircle2 size={16} className="text-emerald-200"/> : <ShieldAlert size={16} className="text-amber-200"/>}</div><p className={"mt-3 text-lg font-bold " + (severity === "nominal" ? "text-emerald-200" : "text-amber-200")}>{overall}</p><p className="mt-1 text-xs text-slate-500">Illustrative logic · not a safety decision</p></div>
      </section>

      <section className="mb-5 rounded-2xl border border-white/10 bg-[#0e1621] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] tracking-[.18em] text-slate-500">01 / SCENARIO LIBRARY</p><h2 className="mt-1 text-base font-semibold">Select a test sequence</h2></div><button onClick={() => choose("normal")} className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-cyan-200/30"><RotateCcw size={13}/> Reset bench</button></div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {(Object.keys(presets) as Array<Exclude<Scenario, "custom">>).map((key, i) => <button key={key} onClick={() => choose(key)} className={"group rounded-xl border p-3 text-left transition-all " + (scenario === key ? "border-cyan-300/50 bg-cyan-300/[.09] shadow-[inset_0_0_24px_rgba(34,211,238,.05)]" : "border-white/[.08] bg-[#080e16] hover:border-white/20")}>
            <div className="flex items-center justify-between"><span className="text-[9px] font-bold tracking-widest text-slate-500">TEST 0{i+1}</span><span className={"h-2 w-2 rounded-full " + (scenario === key ? "bg-cyan-200 shadow-[0_0_10px_rgba(103,232,249,.8)]" : "bg-slate-700")}/></div>
            <p className="mt-3 text-sm font-semibold">{presets[key].label}</p><p className="mt-1 min-h-9 text-[11px] leading-4 text-slate-500">{presets[key].description}</p>
            <div className="mt-3 flex items-center gap-1 text-[9px] font-bold tracking-wider text-cyan-200">LOAD TEST <ArrowRight size={11}/></div>
          </button>)}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(390px,.95fr)]">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1621]">
          <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] tracking-[.18em] text-slate-500">02 / INPUT STIMULUS</p><h2 className="mt-1 text-base font-semibold">Sensor signal workbench</h2></div><span className="rounded-md border border-cyan-300/20 bg-cyan-300/[.06] px-2 py-1 text-[9px] font-semibold tracking-wider text-cyan-200">MANUAL CONTROL</span></div>
          <div className="grid gap-4 p-5 lg:grid-cols-[190px_minmax(0,1fr)]">
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/[.07] bg-[#080e16] p-4">
              <div className={"relative grid h-36 w-36 place-items-center rounded-full border-[13px] " + (activeFlags ? "border-amber-300/50" : "border-cyan-300/35")} style={{boxShadow: activeFlags ? "0 0 35px rgba(251,191,36,.10), inset 0 0 25px rgba(251,191,36,.06)" : "0 0 35px rgba(34,211,238,.10), inset 0 0 25px rgba(34,211,238,.06)"}}>
                <div className="absolute inset-2 rounded-full border border-dashed border-white/15"/>
                <div className="text-center"><Gauge size={25} className="mx-auto text-cyan-200"/><p className="mt-2 text-[9px] tracking-widest text-slate-500">TYRE MODEL</p><p className="mt-1 text-lg font-bold">{values.pressure}<span className="ml-1 text-[9px] font-normal text-slate-500">PSI</span></p></div>
              </div>
              <p className="mt-4 text-[9px] font-bold tracking-[.15em] text-slate-500">VIRTUAL SENSOR FEED</p><p className="mt-1 text-center text-[10px] text-slate-600">Illustrative visualisation</p>
            </div>
            <div className="space-y-5">
              {metrics.map(({label,value,unit,icon:Icon,flag,detail}) => <div key={label}>
                <div className="mb-2 flex items-center justify-between gap-3"><label className="flex items-center gap-2 text-xs font-semibold tracking-wide"><Icon size={15} className="text-cyan-200"/>{label}</label><div className="flex items-baseline gap-1"><strong className="text-xl tabular-nums">{fmt(value)}</strong><span className="text-[10px] text-slate-500">{unit}</span><span className={"ml-2 rounded px-2 py-1 text-[8px] font-bold tracking-wider " + (flag ? "bg-amber-300/10 text-amber-200" : "bg-emerald-300/10 text-emerald-200")}>{flag ? "OUT OF BAND" : "IN BAND"}</span></div></div>
                <input aria-label={label} type="range" min={label === "TYRE PRESSURE" ? 15 : label === "TEMPERATURE" ? 15 : 0} max={label === "TYRE PRESSURE" ? 45 : label === "TEMPERATURE" ? 80 : 600} step={label === "VIBRATION INDEX" ? 10 : 1} value={value} onChange={e => update(label === "TYRE PRESSURE" ? "pressure" : label === "TEMPERATURE" ? "temperature" : "vibration", Number(e.target.value))} className="w-full accent-cyan-300"/>
                <div className="mt-1 flex justify-between text-[9px] text-slate-600"><span>{label === "TYRE PRESSURE" ? "15 PSI" : label === "TEMPERATURE" ? "15 °C" : "0"}</span><span>{detail}</span><span>{label === "TYRE PRESSURE" ? "45 PSI" : label === "TEMPERATURE" ? "80 °C" : "600"}</span></div>
              </div>)}
            </div>
          </div>
          <div className="border-t border-white/[.08] bg-black/10 px-5 py-3 text-[10px] leading-5 text-slate-500"><Info size={12} className="mr-1 inline text-cyan-200"/> Adjusting any control changes the test to CUSTOM. All inputs on this page are generated locally and are not readings from connected hardware.</div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1621]">
          <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] tracking-[.18em] text-slate-500">03 / DECISION OUTPUT</p><h2 className="mt-1 text-base font-semibold">System response analysis</h2></div><span className={"rounded-full border px-3 py-1.5 text-[9px] font-bold tracking-widest " + (activeFlags ? "border-amber-300/25 bg-amber-300/10 text-amber-200" : "border-emerald-300/25 bg-emerald-300/10 text-emerald-200")}>{activeFlags ? "ATTENTION" : "NOMINAL"}</span></div>
          <div className="p-5">
            <div className={"rounded-xl border p-4 " + (activeFlags ? "border-amber-300/20 bg-amber-300/[.05]" : "border-emerald-300/20 bg-emerald-300/[.04]")}><div className="flex items-center gap-2">{activeFlags ? <TriangleAlert size={17} className="text-amber-200"/> : <CheckCircle2 size={17} className="text-emerald-200"/>}<span className="text-[9px] font-bold tracking-[.18em] text-slate-500">OVERALL ASSESSMENT</span></div><p className={"mt-3 text-2xl font-bold tracking-tight " + (activeFlags ? "text-amber-200" : "text-emerald-200")}>{overall}</p><p className="mt-2 text-xs leading-5 text-slate-400">{explanation}</p></div>
            <div className="mt-4 space-y-2">
              {[{name:"Pressure envelope",detail:"Below 26 / above 38 PSI",bad:flags.low||flags.high},{name:"Thermal threshold",detail:"Above 45 °C",bad:flags.thermal},{name:"Vibration threshold",detail:"Above score 300",bad:flags.vibration}].map(item => <div key={item.name} className="flex items-center justify-between rounded-lg border border-white/[.07] bg-[#080e16] px-3 py-3"><div><p className="text-xs font-medium">{item.name}</p><p className="mt-1 text-[9px] text-slate-600">{item.detail}</p></div><span className={"text-[9px] font-bold tracking-wider " + (item.bad ? "text-amber-200" : "text-emerald-200")}>{item.bad ? "THRESHOLD CROSSED" : "WITHIN BAND"}</span></div>)}
            </div>
            <div className="mt-4 rounded-xl border border-white/[.08] bg-[#080e16] p-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><BellRing size={15} className={activeFlags ? "text-amber-200" : "text-slate-500"}/><p className="text-xs font-semibold">Generated response</p></div><span className="text-[8px] tracking-widest text-slate-600">LOCAL ONLY</span></div>
              {alerts.length ? <ul className="mt-3 space-y-2">{alerts.map(a => <li key={a} className="flex items-center gap-2 text-[11px] text-amber-100"><span className="h-1.5 w-1.5 rounded-full bg-amber-300"/>{a}</li>)}</ul> : <p className="mt-3 text-[11px] text-emerald-200">No illustrative warning conditions generated.</p>}
              <p className="mt-3 text-[9px] leading-4 text-slate-600">This is a rule-based concept demonstration. It does not send a driver notification, create a real incident or diagnose a puncture.</p>
            </div>
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-white/10 bg-[#0e1621] p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] tracking-[.18em] text-slate-500">04 / PROPOSED SYSTEM ARCHITECTURE</p><h2 className="mt-1 text-base font-semibold">From sensor input to driver awareness</h2></div><span className="text-[9px] tracking-widest text-slate-600">CONCEPTUAL DATA FLOW</span></div>
        <div className="grid gap-2 md:grid-cols-5">
          {[{n:"01",title:"Sensing layer",desc:"MPU vibration · GPS · DS18B20 · OLED",icon:Radio,state:"Live hardware inputs; pressure simulated"},{n:"02",title:"ESP8266 node",desc:"Read signals and package telemetry",icon:Cpu,state:"Live prototype node"},{n:"03",title:"Cloud gateway",desc:"Authenticated telemetry endpoint",icon:Cloud,state:"Live data path"},{n:"04",title:"Assessment logic",desc:"Evaluate configured conditions",icon:Zap,state:"Concept under test"},{n:"05",title:"Driver awareness",desc:"Dashboard and alert presentation",icon:BellRing,state:"Dashboard available"}].map((item,i) => <div key={item.n} className="relative rounded-xl border border-white/[.08] bg-[#080e16] p-3"><div className="flex items-center justify-between"><span className="text-[9px] font-bold tracking-widest text-cyan-200">{item.n}</span><item.icon size={16} className="text-slate-400"/></div><p className="mt-3 text-xs font-semibold">{item.title}</p><p className="mt-1 min-h-8 text-[10px] leading-4 text-slate-500">{item.desc}</p><p className="mt-3 border-t border-white/[.07] pt-2 text-[9px] text-slate-600">{item.state}</p>{i < 4 && <ArrowRight size={13} className="absolute -right-[10px] top-1/2 z-10 hidden -translate-y-1/2 text-cyan-200 md:block"/>}</div>)}
        </div>
        <p className="mt-3 text-[10px] leading-5 text-slate-600">Architecture view distinguishes current prototype capabilities from planned or unvalidated stages. The simulator does not imply that every sensing input or automated response is already implemented.</p>
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-[#0e1621] p-5"><div className="flex items-center gap-2"><MapPin size={16} className="text-cyan-200"/><h2 className="text-sm font-semibold">Live prototype vs. simulation</h2></div><div className="mt-4 space-y-3"><div className="flex items-start gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-emerald-300"/><div><p className="text-xs font-semibold">Live device path</p><p className="mt-1 text-[10px] leading-5 text-slate-500">ESP8266 vibration telemetry, GPS fix and cloud dashboard are demonstrated separately on the Live System page.</p></div></div><div className="flex items-start gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-amber-300"/><div><p className="text-xs font-semibold">Hardware integration status</p><p className="mt-1 text-[10px] leading-5 text-slate-500">DS18B20 temperature probe and SSD1306 OLED are integrated into the live device firmware. Tyre pressure remains simulated because a physical pressure sensor interface is not installed.</p></div></div><div className="flex items-start gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-cyan-300"/><div><p className="text-xs font-semibold">Isolated scenario testing</p><p className="mt-1 text-[10px] leading-5 text-slate-500">This page demonstrates how example inputs could be evaluated without writing to live telemetry or incident history.</p></div></div></div></div>
        <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.035] p-5"><div className="flex items-center gap-2"><ShieldAlert size={16} className="text-amber-200"/><h2 className="text-sm font-semibold">Engineering & safety note</h2></div><p className="mt-3 text-[11px] leading-6 text-slate-400">All displayed pressure, temperature and vibration values are illustrative software inputs. Thresholds are example settings only, not experimentally validated tyre limits. Vibration alerts are not puncture confirmation. This academic prototype is not certified for road-safety decisions.</p><button onClick={() => setShowLogic(v => !v)} className="mt-3 text-[10px] font-semibold tracking-wider text-cyan-200 hover:text-white">{showLogic ? "HIDE" : "VIEW"} RULE SET DETAILS</button>{showLogic && <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div className="rounded-lg bg-black/20 p-2"><span className="text-slate-500">LOW PRESSURE</span><p className="mt-1 font-semibold">Below 26 PSI</p></div><div className="rounded-lg bg-black/20 p-2"><span className="text-slate-500">HIGH PRESSURE</span><p className="mt-1 font-semibold">Above 38 PSI</p></div><div className="rounded-lg bg-black/20 p-2"><span className="text-slate-500">HIGH TEMP</span><p className="mt-1 font-semibold">Above 45 °C</p></div><div className="rounded-lg bg-black/20 p-2"><span className="text-slate-500">VIBRATION</span><p className="mt-1 font-semibold">Above score 300</p></div></div>}</div>
      </section>

      <footer className="flex flex-col justify-between gap-2 py-7 text-[9px] tracking-wider text-slate-600 sm:flex-row"><span>PRS · PUNCTURE RESCUE SYSTEM / ENGINEERING CONSOLE</span><span>ISOLATED TEST INPUTS ONLY · NOT FOR SAFETY DECISIONS</span></footer>
    </div>
  </main>;
}
