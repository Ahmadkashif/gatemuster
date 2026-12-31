// DRAFT. A lawyer must review this page before launch, and the owner must add the company's name, address and governing law.
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", description: "The rules for using Gatemuster." };
export default function Page() {
  return (
    <article className="prose">
      <h1>Terms</h1>
      <h2>What you get</h2>
      <p>The use of Gatemuster to plan guard posts, bids and rosters for events, for as long as your trial or plan runs.</p>
      <h2>What stays with you</h2>
      <p>Your drawings, plans, prices and guard details are yours. You can download them at any time.</p>
      <h2>What you are responsible for</h2>
      <p>The event, your guards and the decisions. Gatemuster counts from what you enter and suggests a plan. It does not say that an event is safe. A person at your company approves each plan. Confirm the rules with the fire or police official, check licenses yourself, and follow labor law even where Gatemuster does not cover it. Enter only guards who expect to hear from you.</p>
      <h2>What is not allowed</h2>
      <p>Sending messages that people did not ask for, trying to reach other people&apos;s data, or disturbing the service.</p>
      <h2>Paying and stopping</h2>
      <p>Plans are paid by the month and can be ended at any time. They then run to the end of the month that was paid.</p>
      <h2>If something goes wrong</h2>
      <p>We fix faults as fast as we can. We can&apos;t promise that the service never stops, so take the printed crew sheet with you.</p>
    </article>
  );
}
