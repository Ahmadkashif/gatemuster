import type { Metadata } from "next";
import Link from "next/link";
import { OpenSample } from "@/client/sample";
export const metadata: Metadata = { title: "How it works", description: "From the client's request to the log after the event, with one street fair as the example." };
const S = ({ n, w = 1400, h = 875, alt }: { n: string; w?: number; h?: number; alt: string }) => <img src={`/shots/${n}.webp`} width={w} height={h} alt={alt} loading="lazy" />;
export default function Page() {
  return (
    <div className="how">
      <header><h1>One event, from the first call to the last note</h1><p>Your client runs a street fair and asks for a price. Here is what you do, and when.</p></header>
      <ol>
        <li><p className="when">The day they call</p><div><h2>Draw the site</h2><p>Start from a street, a field or a hall. Drag the gates, exits and blocks to where they are, or put a map underneath. Then type the crowd, the times and what is checked at the gates.</p></div><S n="venue" alt="The drawing of a street with gates, exits and blocks that can be moved" /></li>
        <li><p className="when">An hour later</p><div><h2>Go through the posts</h2><p>Move the clock and watch the lines. Choose a post to read why it is there, change its number or add your own. If you go below a rule or a figure, you see it in red before you approve.</p></div><S n="plan" alt="The plan: the site at one moment, the clock and the list of posts" /></li>
        <li><p className="when">The same afternoon</p><div><h2>Send the proposal</h2><p>Your rates turn the shifts into a price. Breaks are covered in the hours, so the price does not grow later. Download the PDF and send it from your own mailbox.</p></div><S n="bid" alt="The bid with the client's price, and cost and margin beside it" /></li>
        <li><p className="when">A week before</p><div><h2>Fill the roster</h2><p>We suggest people who are free, whose license is valid, and trained crowd managers where the rule needs them. You choose. Everyone gets their own page by email or text.</p></div><S n="people" alt="The roster with one line for each shift and a name beside it" /></li>
        <li><p className="when">On the day</p><div><h2>Check in, move, write down</h2><p>The supervisor sees who is here and who is missing, moves people when a line grows, and keeps the log. It works on a phone.</p></div><S n="night" alt="The event day screen with the site, the log and the crew" /></li>
        <li><p className="when">The day after</p><div><h2>Keep the record</h2><p>The approved plan, the roster you sent and the log stay together. Copy the event for next year and start from there.</p><div className="buttons"><Link className="button big" href="/sign-up">Plan your next event</Link><OpenSample /></div></div></li>
      </ol>
    </div>
  );
}
