import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Drawings, posts, rules, bids, rosters, guard pages and the event day." };
const QA: [string, [string, string][]][] = [
  ["Planning", [
    ["My place is not on the list of rules. Can I use it?", "Yes. The plan then uses planning figures only, and says so. Ask the fire official for their number and add it with \"Add a post\"."],
    ["Why are there so many guards at a gate for only half an hour?", "Because that is when people come. Open the gate's post to see the hours. Fewer lines mean a longer wait, and the plan shows how long."],
    ["The plan says the wait is longer than I asked for.", "The gate has too few lines for that crowd. Add lines or another gate in the drawing, open the doors earlier, or choose a faster check."],
    ["Can I overrule the count?", "Yes, at every post and for any hours. If you go below a rule or a figure, you write down why when you approve."],
    ["Can a trained crowd manager also hold a post?", "We count people on posts that watch the crowd: walking, exits, the platform front and supervisors. People at the gates and in parking don't count. Ask your fire official if they see it the same way."],
    ["Does it plan several days?", "Make one event for each day. Copy the first one, and only change what is different."]]],
  ["Bids and rosters", [
    ["What does the client see?", "The proposal has the drawing, the posts with hours and reasons, your bill rates and the price. Pay, cost and margin are never in it."],
    ["Why can't I send the roster?", "Somebody has to approve the plan first, and the job must be marked as won. If you change the plan after that, approve it again."],
    ["Who gets an email when I send it?", "Everyone whose shift is new or different. For people without an email address, copy the message under \"Messages to copy\" and text it."],
    ["What can a guard see?", "Their own shifts, posts, breaks and orders. No other names, no pay and no price. You can replace or switch off the link under Guards."],
    ["How do I bring in my list of guards?", "Copy it from your spreadsheet and use \"Paste a list\". Name, phone, email and the license date can be in any order."]]],
  ["The event day", [
    ["When does check-in open?", "Six hours before the first shift, and it stays open for a day after the last one."],
    ["I pressed the wrong button.", "Strike the line out in the log. It stays readable with a line through it, and the person goes back to how they were before."],
    ["Does it work without internet?", "No. Print the crew sheet before you leave. It has the drawing, the shifts and the orders."],
    ["Will it tell me if the event is safe?", "No. It counts posts and hours from what you enter. The decision belongs to you, your client and the officials."]]],
];
export default function Page() {
  return (
    <div className="help"><h1>Help</h1>
      {QA.map(([part, all]) => <section key={part} aria-labelledby={part.slice(0, 3)}><h2 id={part.slice(0, 3)}>{part}</h2><div>{all.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>)}
      <p>Something else? <Link href="/contact">Write to us</Link>.</p></div>
  );
}
