import type { Metadata } from "next";
import Link from "next/link";
import { StudyChart } from "@/client/study-chart";
import { FIGURES, PLACES, SEARCH } from "@/engine";
import { study } from "@/engine/study";
export const metadata: Metadata = { title: "The numbers", description: "The official texts we count from, our own planning figures, and how we tested the gate plans." };
const SIZES = [600, 1500, 3000];
export default function Page() {
  const w = study.ways, f = FIGURES;
  return (
    <article className="numbers">
      <header><h1>Where every number comes from</h1><p>There are two kinds. A rule comes from an official text that we opened and link to. A planning figure is ours, and you can change it.</p></header>
      <section aria-labelledby="rules"><h2 id="rules">Rules we have read</h2>
        <div className="places">{Object.values(PLACES).map((p) => <section key={p.id}><h3>{p.name}</h3><ul>{p.says.map((s) => <li key={s}>{s}</li>)}<li>{p.ask}</li></ul><p className="place-count">{SIZES.map((n) => { const t = p.trained(n, false, false), g = p.guards(n, true, 1); return <span key={n}><b>{g ?? t}</b> for {n.toLocaleString("en-US")}</span>; })}</p><p><small>{p.guards(600, true, 1) ? "Guards, with alcohol, on one level." : "Trained crowd managers, outdoors."} <a href={p.url}>{p.source}</a>, {p.version}, read on {p.read}.</small></p></section>)}</div>
        <p>These are our own words, not the text itself. Codes change and officials can ask for more or less, so confirm the number with the fire official for each event. For any other place we show no rule.</p></section>
      <section aria-labelledby="figures"><h2 id="figures">Our planning figures</h2>
        <table><thead><tr><th scope="col">What</th><th scope="col">We start with</th></tr></thead><tbody>
          {(Object.keys(SEARCH) as (keyof typeof SEARCH)[]).map((s) => <tr key={s}><th scope="row">{SEARCH[s]}</th><td>{f.seconds[s]} seconds a person, {f.perLane[s] === 1 ? "one guard" : `${f.perLane[s]} guards`} in each line</td></tr>)}
          <tr><th scope="row">Walking among the crowd</th><td>One guard for {f.roam} people inside, or {f.roamAlcohol} when alcohol is served</td></tr><tr><th scope="row">Exits</th><td>{f.exit} at each while people are inside, {f.exitEnd} when they leave</td></tr><tr><th scope="row">Bars</th><td>{f.bar} at each until 15 minutes after the last drink</td></tr><tr><th scope="row">Platform front</th><td>One guard for each {f.stage} feet</td></tr><tr><th scope="row">Supervisors</th><td>One for {f.perSupervisor} guards on duty, and one on the radio</td></tr><tr><th scope="row">Shifts</th><td>{f.shortest / 4} to {f.longest / 4} hours, with a {f.breakSlots * 15} minute break when longer than {f.breakAfter / 4} hours</td></tr>
        </tbody></table>
        <p>No line takes more than 11 people a minute. The UK&apos;s Sports Grounds Safety Authority uses <a href="https://sgsa.org.uk/physical-factors/circulation/ingress/">660 an hour for each entry point</a> as its upper limit.</p></section>
      <section aria-labelledby="gates"><h2 id="gates">How we tested the gates</h2>
        <StudyChart />
        <div className="cols"><p>Researchers counted the arrivals at four soccer matches in Bilbao in 2025, about 194,600 people. We read the share of each minute from their chart. We planned the gates from three matches and ran the fourth, unseen, through the plan. We did this for {study.cases} gate evenings with different crowds and checks. The limit was {study.limit} minutes.</p>
          <p>With one average rate, half of the evenings had a longest wait over {Math.round(w.average.median)} minutes. With our plans half stayed under {w.ours.median} minutes, and the worst was {w.ours.worst}. Opening every line all evening never failed, but took {(w.peak.hours / w.ours.hours).toFixed(1)} times the lane-hours.</p>
          <p>The gates are one part. For {study.events.count} made-up events we also compared all paid hours. Keeping the highest number of the evening on duty from start to finish took {study.events.peak.toLocaleString("en-US")} hours. Our shifts, with breaks covered and nobody paid for less than 4 hours, took {study.events.ours.toLocaleString("en-US")}. That is {Math.round((1 - study.events.ours / study.events.peak) * 100)}% fewer, and between {Math.round(study.events.least * 100)}% and {Math.round(study.events.most * 100)}% for a single event.</p>
          <p>What this does not show: matches in one city are not every crowd. People may come earlier to a street fair, and rain, buses or a late start change everything. Watch your own gates, and set the figures from what you see.</p>
          <p><small>Data: García and others, <a href="https://bird.bcamath.org/handle/20.500.11824/2169">Simulation Modelling Practice and Theory 149 (2026) 103279</a>, CC BY 4.0. We read the shares off figure 4(a) and rounded them.</small></p></div></section>
      <section aria-labelledby="not"><h2 id="not">What we don&apos;t do</h2><p>We don&apos;t tell you that an event is safe. The plan does not cover bad weather, traffic, medical help or how fast a site can empty. Those need people who know the site, and the officials in charge. <Link href="/contact">Tell us which place you need next</Link>.</p></section>
    </article>
  );
}
