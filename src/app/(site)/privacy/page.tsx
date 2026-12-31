// DRAFT. A lawyer must review this page before launch, and the owner must add the company's name and address.
import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Privacy", description: "What we store, why, and how to delete it." };
export default function Page() {
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <h2>What we store</h2>
      <p><strong>About you:</strong> your name, email address, a scrambled form of your password, and the address your device connects from, which we use to stop misuse.</p>
      <p><strong>About your company:</strong> events, drawings, rates and bids, and the names, phone numbers, email addresses and license dates of the guards you enter. Also your plans, who approved them, what guards answered, and the log of each event day.</p>
      <p><strong>On your device:</strong> a sign-in cookie, and nothing else.</p>
      <h2>What we don&apos;t do</h2>
      <p>We don&apos;t sell data, show advertising or use tracking cookies. We don&apos;t follow where guards are: their page asks for no location.</p>
      <h2>Who else handles it</h2>
      <p>The companies that send our email and, once they are switched on, take our payments. They get only what they need for that.</p>
      <h2>Guards</h2>
      <p>The security company decides whom to enter. If you work there and want your details changed or deleted, ask your manager, or <Link href="/contact">write to us</Link>.</p>
      <h2>How long we keep it</h2>
      <p>Until you delete it. Deleting a person, a workspace or your account deletes its data at once from the live system. Backups are overwritten later. Rosters that were sent keep the names on them until the event or the workspace is deleted. Sample companies are deleted after about 24 hours.</p>
      <h2>Your rights</h2>
      <p>You can download or delete your data yourself, under Workspace and Account. For anything else, <Link href="/contact">write to us</Link>.</p>
    </article>
  );
}
