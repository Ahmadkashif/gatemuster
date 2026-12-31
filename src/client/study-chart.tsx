import { study } from "@/engine/study";
/** Six ways to staff the same gates: how many lane-hours they take, and how often the line grew too long. */
export function StudyChart() {
  const W = 640, H = 380, x = (h: number) => 60 + ((h - 3000) / 8500) * (W - 90), y = (n: number) => 24 + (1 - n / 200) * (H - 84);
  const all: [keyof typeof study.ways, string, "start" | "end", number, number][] = [["average", "One average rate for the whole evening", "start", 14, -10], ["same", "Our hours, spread evenly", "start", 14, 14], ["one", "Planned for one average day", "start", 14, 5], ["three", "Planned for three days", "start", 14, 5], ["peak", "Every line open all evening", "end", 0, -16], ["ours", "Gatemuster", "start", 18, 6]];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="study" role="img" aria-label={`Of ${study.cases} gate evenings, the line passed 10 minutes in ${study.ways.average.over} with one average rate, ${study.ways.same.over} with our hours spread evenly, ${study.ways.one.over} planned for one average day, ${study.ways.three.over} planned for three days, ${study.ways.ours.over} with Gatemuster and ${study.ways.peak.over} with every line open all evening. Lane-hours: ${study.ways.average.hours}, ${study.ways.same.hours}, ${study.ways.one.hours}, ${study.ways.three.hours}, ${study.ways.ours.hours} and ${study.ways.peak.hours}.`}>
      {[0, 50, 100, 150, 200].map((n) => <g key={n}><path d={`M60 ${y(n)}H${W - 20}`} className="grid-line" /><text x="50" y={y(n) + 5} textAnchor="end">{n}</text></g>)}
      {[4000, 6000, 8000, 10000].map((h) => <text key={h} x={x(h)} y={H - 38} textAnchor="middle">{h.toLocaleString("en-US")}</text>)}
      <text x={W - 20} y={H - 12} textAnchor="end">Lane-hours staffed over 200 evenings</text>
      {all.map(([id, name, anchor, dx, dy]) => { const w = study.ways[id], me = id === "ours"; return <g key={id}><circle cx={x(w.hours)} cy={y(w.over)} r={me ? 12 : 7} className={me ? "dot-ours" : "dot"} /><text x={x(w.hours) + dx} y={y(w.over) + dy} textAnchor={anchor} className={me ? "is-ours" : "is-way"}>{name}, {w.over}</text></g>; })}
    </svg>
  );
}
