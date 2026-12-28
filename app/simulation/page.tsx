"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowLeft, RotateCcw, Gauge, Thermometer, Waves, ShieldAlert,
  CheckCircle2, AlertTriangle, Info, Radio, SlidersHorizontal, GitBranch,
  BellRing, ArrowRight, ClipboardList
} from "lucide-react";

type Scenario = "nominal" | "pressure" | "thermal" | "vibration" | "combined" | "custom";
type Inputs = { pressure: number; temperature: number; vibration: number };
const presets: Record<Exclude<Scenario, "custom">, { title: string; subtitle: string; values: Inputs }> = {
  nominal: { title: "Nominal operating range", subtitle: "All selected signals remain inside the configured example thresholds.", values: { pressure: 32, temperature: 30, vibration: 120 } },
  pressure: { title: "Pressure loss", subtitle: "Pressure input falls below the configured lower threshold.", values: { pressure: 22, temperature: 32, vibration: 180 } },
  thermal: { title: "Temperature rise", subtitle: "Temperature input exceeds the configured alert threshold.", values: { pressure: 32, temperature: 51, vibration: 190 } },
  vibration: { title: "Vibration anomaly", subtitle: "Vibration index exceeds the configured event threshold.", values: { pressure: 31, temperature: 34, vibration: 430 } },
  combined: { title: "Combined signal deviation", subtitle: "Multiple inputs cross their configured thresholds simultaneously.", values: { pressure: 21, temperature: 52, vibration: 440 } },
};
const fmt = (n: number) => n.toLocaleString("en-IN");
const threshold = { pressureLow: 26, pressureHigh: 38, temperature: 45, vibration: 300 };

function SignalCard({ title, value, unit, min, max, step, detail, flagged, icon: Icon, onChange }: {
  title: string; value: number; unit: string; min: number; max: number; step: number; detail: string;
  flagged: boolean; icon: typeof Gauge; onChange: (value: number) => void;
}) {
  const percentage = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return <div className="rounded-xl border border-white/[.08] bg-[#0a111b] p-4 sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3"><span className="rounded-lg bg-cyan-300/10 p-2.5 text-cyan-200"><Icon size={18}/></span><div><p className="text-xs font-semibold tracking-wide">{title}</p><p className="mt-1 text-[10px] text-slate-500">{detail}</p></div></div>
      <span className={"rounded-full px-2.5 py-1 text-[9px] font-bold tracking-wider " + (flagged ? "bg-amber-300/10 text-amber-200" : "bg-emerald-300/10 text-emerald-200")}>{flagged ? "THRESHOLD CROSSED" : "IN RANGE"}</span>
    </div>
    <div className="mt-5 flex items-baseline gap-2"><strong className="text-3xl font-semibold tabular-nums">{fmt(value)}</strong><span className="text-xs text-slate-500">{unit}</span></div>
    <input aria-label={title} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="mt-4 w-full cursor-pointer accent-cyan-300"/>
    <div className="mt-1 flex justify-between text-[9px] text-slate-600"><span>{min} {unit}</span><span>{max} {unit}</span></div>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className={"h-full rounded-full transition-all " + (flagged ? "bg-amber-300" : "bg-cyan-300")} style={{ width: percentage + "%" }}/></div>
  </div>;
}

export default function SimulationLab() {
  const [scenario, setScenario] = useState<Scenario>("nominal");
  const [values, setValues] = useState<Inputs>(presets.nominal.values);
  const [showRules, setShowRules] = useState(false);
  const flags = useMemo(() => ({
    lowPressure: values.pressure < threshold.pressureLow,
    highPressure: values.pressure > threshold.pressureHigh,
    temperature: values.temperature > threshold.temperature,
    vibration: values.vibration > threshold.vibration,
  }), [values]);
  const checks = [
    { key: "pressure", title: "Pressure envelope", detail: "26–38 PSI", crossed: flags.lowPressure || flags.highPressure, reading: values.pressure + " PSI" },
    { key: "temperature", title: "Thermal threshold", detail: "Alert above 45 °C", crossed: flags.temperature, reading: values.temperature + " °C" },
    { key: "vibration", title: "Vibration threshold", detail: "Flag above score 300", crossed: flags.vibration, reading: fmt(values.vibration) + " score" },
  ];
  const crossed = checks.filter(item => item.crossed).length;
  const status = crossed === 0 ? "WITHIN CONFIGURED RANGE" : crossed === 1 ? "ATTENTION REQUIRED" : "MULTIPLE SIGNAL ALERT";
  const choose = (key: Exclude<Scenario, "custom">) => { setScenario(key); setValues(presets[key].values); };
  const update = (key: keyof Inputs, value: number) => { setScenario("custom"); setValues(current => ({ ...current, [key]: value })); };
  const description = scenario === "custom" ? "Manually adjusted inputs are being evaluated against the same local rule set." : presets[scenario].subtitle;

  return <main className="min-h-screen bg-[#080c12] text-slate-100">
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080d14]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-3 px-4 py-3 sm:px-7">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200"><Activity size={20}/></div><div><p className="text-sm font-bold tracking-[.15em]">PRS <span className="text-cyan-200">ENGINEERING</span></p><p className="text-[9px] tracking-[.18em] text-slate-500">PUNCTURE RESCUE SYSTEM</p></div></div>
        <div className="flex items-center gap-2"><span className="hidden rounded-full border border-amber-300/20 bg-amber-300/[.07] px-3 py-2 text-[9px] font-bold tracking-wider text-amber-200 sm:inline-flex">ISOLATED SIMULATION</span><Link href="/" className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-cyan-200/40 hover:text-white"><ArrowLeft size={14}/> Live system</Link></div>
      </div>
    </header>

    <div className="mx-auto max-w-[1480px] px-4 py-7 sm:px-7">
      <section className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div><p className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[.22em] text-cyan-200"><span className="h-1.5 w-1.5 rounded-full bg-cyan-300"/> ENGINEERING / SCENARIO ANALYSIS</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Simulation <span className="text-cyan-200">Lab.</span></h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Explore how PRS evaluates sensor inputs, applies configurable example thresholds and generates a local system assessment. This workspace is isolated from live device telemetry and incident records.</p></div>
        <button onClick={() => choose("nominal")} className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[.03] px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-200/30"><RotateCcw size={14}/> Reset values</button>
      </section>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#101925] p-4"><p className="text-[9px] font-bold tracking-[.17em] text-slate-500">ACTIVE SCENARIO</p><p className="mt-3 text-base font-semibold">{scenario === "custom" ? "Custom inputs" : presets[scenario].title}</p><p className="mt-1 text-[10px] text-slate-500">Local signal configuration</p></div>
        <div className="rounded-xl border border-white/10 bg-[#101925] p-4"><p className="text-[9px] font-bold tracking-[.17em] text-slate-500">THRESHOLDS CROSSED</p><p className="mt-3 text-2xl font-semibold tabular-nums">{crossed}<span className="ml-2 text-xs font-normal text-slate-500">/ 3 signal groups</span></p><p className="mt-1 text-[10px] text-slate-500">Calculated from current inputs</p></div>
        <div className={"rounded-xl border p-4 " + (crossed ? "border-amber-300/20 bg-amber-300/[.05]" : "border-emerald-300/20 bg-emerald-300/[.04]")}><p className="text-[9px] font-bold tracking-[.17em] text-slate-500">RULE ENGINE STATUS</p><p className={"mt-3 text-base font-bold " + (crossed ? "text-amber-200" : "text-emerald-200")}>{status}</p><p className="mt-1 text-[10px] text-slate-500">Illustrative rules · not a safety decision</p></div>
        <div className="rounded-xl border border-white/10 bg-[#101925] p-4"><p className="text-[9px] font-bold tracking-[.17em] text-slate-500">EXECUTION SCOPE</p><p className="mt-3 text-base font-semibold text-cyan-100">Browser only</p><p className="mt-1 text-[10px] text-slate-500">No live device or cloud writes</p></div>
      </section>

      <section className="mb-5 rounded-2xl border border-white/10 bg-[#0e1621] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.18em] text-slate-500">01 / SCENARIO LIBRARY</p><h2 className="mt-1 text-base font-semibold">Choose an operating condition</h2></div><p className="text-[10px] text-slate-500">Selecting a scenario updates all signal controls</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {(Object.keys(presets) as Array<Exclude<Scenario, "custom">>).map((key, index) => <button key={key} onClick={() => choose(key)} aria-pressed={scenario === key} className={"rounded-xl border p-4 text-left transition-all focus:outline-none focus:ring-2 focus:ring-cyan-300/50 " + (scenario === key ? "border-cyan-300/50 bg-cyan-300/[.08]" : "border-white/[.08] bg-[#090f18] hover:border-white/20")}>
            <div className="flex items-center justify-between"><span className="text-[9px] font-bold tracking-widest text-slate-500">SCENARIO 0{index + 1}</span><span className={"h-2 w-2 rounded-full " + (scenario === key ? "bg-cyan-200 shadow-[0_0_10px_rgba(103,232,249,.8)]" : "bg-slate-700")}/></div>
            <p className="mt-4 text-sm font-semibold">{presets[key].title}</p><p className="mt-2 min-h-10 text-[10px] leading-5 text-slate-500">{presets[key].subtitle}</p><span className="mt-3 inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-cyan-200">APPLY SCENARIO <ArrowRight size={11}/></span>
          </button>)}
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1621]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.08] px-5 py-4"><div><p className="text-[10px] font-bold tracking-[.18em] text-slate-500">02 / SENSOR INPUTS</p><h2 className="mt-1 text-base font-semibold">Signal control panel</h2></div><span className="flex items-center gap-1.5 rounded-full border border-cyan-300/20 bg-cyan-300/[.06] px-3 py-1.5 text-[9px] font-bold tracking-wider text-cyan-200"><SlidersHorizontal size={12}/> MANUAL ADJUSTMENT</span></div>
          <div className="space-y-3 p-4 sm:p-5">
            <SignalCard title="Tyre pressure" value={values.pressure} unit="PSI" min={15} max={45} step={1} detail="Example operating band: 26–38 PSI" flagged={flags.lowPressure || flags.highPressure} icon={Gauge} onChange={value => update("pressure", value)}/>
            <SignalCard title="Temperature" value={values.temperature} unit="°C" min={15} max={80} step={1} detail="Example alert threshold: above 45 °C" flagged={flags.temperature} icon={Thermometer} onChange={value => update("temperature", value)}/>
            <SignalCard title="Vibration index" value={values.vibration} unit="score" min={0} max={600} step={5} detail="Example event threshold: above 300" flagged={flags.vibration} icon={Waves} onChange={value => update("vibration", value)}/>
          </div>
          <div className="flex items-start gap-2 border-t border-white/[.08] bg-black/10 px-5 py-4 text-[10px] leading-5 text-slate-500"><Info size={14} className="mt-0.5 shrink-0 text-cyan-200"/> These values are generated locally for scenario analysis. They do not represent measurements from the connected ESP8266, DS18B20 or a physical pressure sensor.</div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1621]">
          <div className="border-b border-white/[.08] px-5 py-4"><p className="text-[10px] font-bold tracking-[.18em] text-slate-500">03 / EVALUATION</p><h2 className="mt-1 text-base font-semibold">Rule engine assessment</h2></div>
          <div className="p-5">
            <div className={"rounded-xl border p-4 " + (crossed ? "border-amber-300/25 bg-amber-300/[.06]" : "border-emerald-300/20 bg-emerald-300/[.04]")}><div className="flex items-center gap-2">{crossed ? <AlertTriangle size={17} className="text-amber-200"/> : <CheckCircle2 size={17} className="text-emerald-200"/>}<span className="text-[9px] font-bold tracking-[.18em] text-slate-500">CURRENT ASSESSMENT</span></div><p className={"mt-3 text-xl font-bold " + (crossed ? "text-amber-200" : "text-emerald-200")}>{status}</p><p className="mt-2 text-xs leading-5 text-slate-400">{description}</p></div>
            <div className="mt-4 space-y-2">{checks.map(item => <div key={item.key} className="flex items-center justify-between gap-3 rounded-lg border border-white/[.07] bg-[#090f18] px-3 py-3"><div className="min-w-0"><p className="text-xs font-semibold">{item.title}</p><p className="mt-1 text-[10px] text-slate-500">{item.detail} · Current: {item.reading}</p></div><span className={"shrink-0 text-[9px] font-bold tracking-wider " + (item.crossed ? "text-amber-200" : "text-emerald-200")}>{item.crossed ? "CROSSED" : "CLEAR"}</span></div>)}</div>
            <div className="mt-4 rounded-xl border border-white/[.08] bg-[#090f18] p-4"><div className="flex items-center gap-2"><BellRing size={15} className={crossed ? "text-amber-200" : "text-slate-500"}/><p className="text-xs font-semibold">Generated local response</p></div>{crossed ? <ul className="mt-3 space-y-2">{checks.filter(item => item.crossed).map(item => <li key={item.key} className="flex items-center gap-2 text-[11px] text-amber-100"><span className="h-1.5 w-1.5 rounded-full bg-amber-300"/>{item.title}: configured threshold crossed</li>)}</ul> : <p className="mt-3 text-[11px] text-emerald-200">No configured warning condition is active.</p>}<p className="mt-3 text-[10px] leading-5 text-slate-500">The local assessment does not create an incident, send a notification or confirm a puncture.</p></div>
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-white/10 bg-[#0e1621] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.18em] text-slate-500">04 / PROCESS FLOW</p><h2 className="mt-1 text-base font-semibold">How PRS evaluates a signal</h2></div><button onClick={() => setShowRules(value => !value)} className="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-cyan-100 hover:border-cyan-200/30">{showRules ? "Hide" : "View"} threshold details</button></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{n:"01",title:"Signal input",desc:"Sensor values enter the evaluation layer.",icon:Radio},{n:"02",title:"Threshold check",desc:"Each input is compared with its configured range.",icon:SlidersHorizontal},{n:"03",title:"Condition assessment",desc:"Crossed conditions are grouped into a status.",icon:GitBranch},{n:"04",title:"System response",desc:"A local assessment is presented to the operator.",icon:BellRing}].map((item,index) => <div key={item.n} className="relative rounded-xl border border-white/[.08] bg-[#090f18] p-4"><div className="flex items-center justify-between"><span className="text-[9px] font-bold tracking-widest text-cyan-200">{item.n}</span><item.icon size={17} className="text-slate-400"/></div><p className="mt-3 text-sm font-semibold">{item.title}</p><p className="mt-1 text-[10px] leading-5 text-slate-500">{item.desc}</p>{index < 3 && <ArrowRight size={13} className="absolute -right-2 top-1/2 hidden -translate-y-1/2 text-cyan-200 lg:block"/>}</div>)}</div>
        {showRules && <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[{label:"Low pressure",value:"Below 26 PSI"},{label:"High pressure",value:"Above 38 PSI"},{label:"Temperature",value:"Above 45 °C"},{label:"Vibration",value:"Above 300 score"}].map(rule => <div key={rule.label} className="rounded-lg border border-white/[.08] bg-black/20 p-3"><p className="text-[9px] uppercase tracking-wider text-slate-500">{rule.label}</p><p className="mt-2 text-sm font-semibold">{rule.value}</p></div>)}</div>}
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#0e1621] p-5"><div className="flex items-center gap-2"><ClipboardList size={17} className="text-cyan-200"/><h2 className="text-sm font-semibold">Simulation workspace boundaries</h2></div><ul className="mt-4 space-y-3 text-[11px] leading-5 text-slate-400"><li>• All controls on this page are isolated local inputs.</li><li>• No values are written to the live telemetry store or incident history.</li><li>• Pressure remains simulated until a physical pressure sensor interface is integrated.</li><li>• Temperature and vibration values here are scenario inputs, not live sensor readings.</li></ul></div>
        <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[.035] p-5"><div className="flex items-center gap-2"><ShieldAlert size={17} className="text-amber-200"/><h2 className="text-sm font-semibold">Engineering note</h2></div><p className="mt-3 text-[11px] leading-6 text-slate-400">Thresholds are example configuration values and have not been established through formal tyre testing. Vibration anomalies are not puncture confirmation. PRS is an academic prototype and is not certified for road-safety decisions.</p></div>
      </section>
      <footer className="flex flex-col justify-between gap-2 py-7 text-[9px] tracking-wider text-slate-600 sm:flex-row"><span>PRS · PUNCTURE RESCUE SYSTEM / ENGINEERING CONSOLE</span><span>LOCAL SCENARIO INPUTS · LIVE DEVICE DATA REMAINS SEPARATE</span></footer>
    </div>
  </main>;
}
