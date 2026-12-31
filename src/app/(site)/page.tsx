import Link from "next/link";
import { Hero } from "@/client/hero";
import { OpenSample } from "@/client/sample";
import { StudyChart } from "@/client/study-chart";
import { PLACES } from "@/engine/rules";
import { study } from "@/engine/study";
import { demo } from "@/product/demo";

export default function Page() {
  const { ours, average } = study.ways;
  return (
    <>
      <section className="hero">
        <div className="hero-words"><h1>Every post, every hour, from one drawing of the site</h1><p>Gatemuster is for event security companies. Set the crowd and the times. It counts the guards at each gate, exit and block, and turns them into shifts, a bid and a roster.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your next event</Link><OpenSample /></div></div>
        <Hero demo={demo()} />
      </section>

      <section className="stamps" aria-labelledby="stamps">
        <h2 id="stamps">You can tell a rule from a guess</h2>
        <div className="stamp-rule"><p className="stamp">Rule</p><p className="stamp-number">12</p><p>trained crowd managers for 3,000 people outdoors in New York State. The number is counted from the fire code, with a link to the text we read.</p></div>
        <div className="stamp-figure"><p className="stamp">Planning figure</p><p className="stamp-number">1 to 250</p><p>One guard walking for every 250 people inside. That is our starting point, not a law. Set it to what you know from your own events.</p></div>
        <p className="stamps-foot">Going below either one takes a name and a reason, and both stay in the record. Rules are in for {Object.values(PLACES).length} places so far: {Object.values(PLACES).map((p) => p.name.replace(/ \(.*/, "")).join("; ")}. Everywhere else we say that we don&apos;t know the rule, and you add the number your fire official gives you.</p>
      </section>

      <section className="lines" aria-labelledby="lines">
        <div><h2 id="lines">Lines open when people come, not all evening</h2><p>Most people come in the last half hour. So we planned gates from three soccer matches with counted turnstiles, and tested each plan on a fourth match it had not seen.</p><p>Staffing for the average rate let the line pass 10 minutes in <strong>{average.over} of {study.cases}</strong> evenings. Our plans did in <strong>{ours.over}</strong>, with about the same staff hours. That is better, and still not never: a crowd can always surprise you.</p><p><Link href="/method">How we measured it</Link></p></div>
        <StudyChart />
      </section>

      <section className="papers" aria-labelledby="papers">
        <div className="papers-words"><h2 id="papers">The client sees reasons. You see the margin.</h2><p>The proposal is a PDF with the drawing, every post, its hours and why it is there. Your pay rates, cost and margin stay on your side of the desk.</p></div>
        <img src="/shots/proposal.webp" alt="First page of a proposal: the site from above, the number of people and hours, and the price" width="800" height="1035" loading="lazy" className="papers-pdf" />
        <img src="/shots/bid.webp" alt="The bid screen: the client's price on the left, cost and margin on the right" width="1400" height="875" loading="lazy" className="papers-bid" />
      </section>

      <section className="gate-day" aria-labelledby="day">
        <img src="/shots/night.webp" alt="The event day screen: the site at this moment, the log and the crew with buttons to check them in" width="1400" height="875" loading="lazy" />
        <img src="/shots/guard.webp" alt="A guard's page on a phone: shift, address, a yes button and their own post on the drawing" width="780" height="1520" loading="lazy" className="phone" />
        <div><h2 id="day">On the day, you know who is where</h2><p>Each guard gets a page on their phone with their post on the drawing, their orders and their break. They say yes or no with one tap, without an account.</p><p>At the gate you check people in, move them, and write down what happens. Every line has a name and a time. A line can be struck out, but never erased.</p></div>
      </section>

      <section className="last"><h2>Try it on an event you already ran</h2><p>Then you see at once where our count and your judgment differ.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your next event</Link><Link href="/pricing">See the prices</Link></div></section>
    </>
  );
}
