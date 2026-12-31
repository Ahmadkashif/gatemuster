"use client";
import { useState } from "react";
import type { Demo } from "@/product/demo";
import { clock } from "@/engine/clock";
import { Ground } from "./ground";
/** A school sports night that a visitor can move: more people, another hour. */
export function Hero({ demo: d }: { demo: Demo }) {
  const [c, setC] = useState(5), [k, setK] = useState(5), p = d.plans[c], f = p.frames[k], time = clock(d.from + k), crowd = d.crowds[c].toLocaleString("en-US");
  return (
    <div className="hero-live">
      <div className="map-box"><Ground venue={d.venue} scene={f.scene} label={`A school sports field from above at ${time}, planned for ${crowd} people. ${f.scene.inside.toLocaleString("en-US")} are inside, ${f.lines} lines are open at the gates and ${f.on} guards and supervisors are on duty.`} /><p className="map-time">{time}</p></div>
      <div className="hero-hands">
        <label><span>Crowd <b>{crowd}</b></span><input className="slide" type="range" min={0} max={d.crowds.length - 1} value={c} onChange={(e) => setC(Number(e.target.value))} aria-valuetext={`${crowd} people`} /></label>
        <label><span>Time <b>{time}</b></span><input className="slide" type="range" min={0} max={p.frames.length - 1} value={k} onChange={(e) => setK(Number(e.target.value))} aria-valuetext={time} /></label>
        <p className="hero-says"><span><b>{f.on}</b> on duty</span><span><b>{f.lines}</b> lines open</span><span><b>{f.wait}</b> min wait</span><span><b>{p.shifts}</b> shifts to fill</span></p>
      </div>
    </div>
  );
}
