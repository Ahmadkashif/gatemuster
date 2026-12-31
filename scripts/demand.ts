/** Draws docs/demand.svg from our own estimates. None of these shares was measured. */
import { writeFileSync } from "node:fs";
const REACH = 3000, COST = 3.6, CHOSEN = 79;
const points = [[39, 0.05], [79, 0.035], [149, 0.017], [249, 0.007], [399, 0.002]].map(([price, share]) => ({ price, buyers: Math.round(REACH * share), income: Math.round(REACH * share) * price, left: Math.round(Math.round(REACH * share) * (price - COST)) }));
console.table(points);
const X = (n: number) => 70 + (n / 200) * 520, Y = (p: number) => 330 - (p / 420) * 280;
writeFileSync(new URL("../docs/demand.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" font-family="Arial, sans-serif" font-size="13" fill="#2B1B3D" role="img" aria-label="Estimated buyers at five monthly prices, with the cost to serve one company">
<rect width="640" height="400" fill="#fff"/><text x="70" y="26" font-size="16" font-weight="700">Our estimate: companies that buy at five monthly prices (not measured)</text>
${[0, 100, 200, 300, 400].map((p) => `<path d="M70 ${Y(p)}H590" stroke="#C6BFD6"/><text x="60" y="${Y(p) + 4}" text-anchor="end">$${p}</text>`).join("")}
${[0, 50, 100, 150, 200].map((n) => `<text x="${X(n)}" y="350" text-anchor="middle">${n}</text>`).join("")}
<text x="330" y="376" text-anchor="middle">Paying companies</text>
<path d="M70 ${Y(COST)}H590" stroke="#1C6A48" stroke-width="3"/><text x="590" y="${Y(COST) - 7}" text-anchor="end" fill="#1C6A48">Cost to serve one company, about $${COST.toFixed(2)}</text>
<polyline points="${points.map((p) => `${X(p.buyers)},${Y(p.price)}`).join(" ")}" fill="none" stroke="#5B2A86" stroke-width="3"/>
${points.map((p) => `<circle cx="${X(p.buyers)}" cy="${Y(p.price)}" r="${p.price === CHOSEN ? 8 : 5}" fill="${p.price === CHOSEN ? "#B01638" : "#5B2A86"}"/><text x="${X(p.buyers) + 12}" y="${Y(p.price) - 9}">$${p.price}: ${p.buyers}</text>`).join("")}
</svg>
`);
