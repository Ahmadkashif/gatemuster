import { type Browser, expect, type Page, test } from "@playwright/test";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
let n = 0;
test.beforeEach(async ({ context }, info) => { await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${info.project.name === "phone" ? 2 : 1}.${info.workerIndex % 250}.${++n}` }); });

/** A zone where it is noon now, so that an event of today can be checked in at any hour. */
const NOON = (() => { const h = new Date().getUTCHours(), by = 12 - h; return by === 0 ? "Etc/GMT" : `Etc/GMT${by > 0 ? "-" : "+"}${Math.abs(by)}`; })();
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: NOON }).format();
const post = (page: Page, name: string) => page.locator(".posts .post", { hasText: name });
const dialog = (page: Page) => page.getByRole("dialog");
const tab = (page: Page, name: string) => page.locator(".tabs").getByRole("link", { name }).click();

async function go(page: Page, name: string) { await openMenu(page); await page.locator("header").getByRole("link", { name, exact: true }).click(); }
async function addGuards(page: Page, count: number) {
  await go(page, "Guards");
  await page.getByRole("button", { name: "Paste a list" }).click();
  const names = "Ada Bell,Ben Cole,Cara Dunn,Dov Ellis,Eve Ford,Finn Gray,Gia Hart,Hal Irwin,Ivy Jones,Jon Kerr,Kim Lowe,Lou Marsh,Mia Nash,Ned Orr,Oda Pike,Pia Quill,Quinn Reed,Ron Shaw,Sue Tate,Tom Ude,Uma Vale,Vic West,Wes Young,Xena Zane".split(",");
  await dialog(page).getByLabel("One person on each line").fill(`${names.slice(0, count).map((x, i) => `${x}, 555-01${10 + i}, ${x.split(" ")[0].toLowerCase()}-${Date.now()}@example.com${i < 5 ? ", supervisor" : ""}`).join("\n")}\nsomebody 4471`);
  await expect(dialog(page).getByText(/this line, so it stays in the box: somebody 4471/)).toBeVisible();
  await checkPage(page);
  await dialog(page).getByRole("button", { name: `Add ${count} guards` }).click();
  await expect(dialog(page).getByLabel("One person on each line")).toHaveValue("somebody 4471");
  await dialog(page).getByRole("button", { name: "Close" }).click();
  await expect(page.locator(".guards > li")).toHaveCount(count);
}
async function newEvent(page: Page, name: string, crowd: number, place: string | null = "New York State") {
  await go(page, "Events");
  await page.getByRole("link", { name: /Plan (an|your first) event/ }).first().click();
  await page.waitForURL("**/events/new");
  await page.getByLabel("Event", { exact: true }).fill(name);
  await page.getByLabel("Date", { exact: true }).fill(TODAY);
  await page.getByLabel(/^Client/).fill("Elm Street Merchants");
  await page.getByLabel("People expected").fill(String(crowd));
  await page.getByRole("combobox", { name: "Doors open" }).selectOption({ label: "1:00 PM" });
  await page.getByRole("combobox", { name: "Event ends" }).selectOption({ label: "6:00 PM" });
  if (place) { const s = page.getByRole("combobox", { name: "Where the rules come from" }), v = await s.locator("option", { hasText: place }).getAttribute("value"); await s.selectOption(v!); }
  await checkPage(page);
  await page.getByRole("button", { name: "Make the plan" }).click();
  await page.waitForURL(/\/app\/events\/(?!new)[^/]+$/);
}
const stranger = async (browser: Browser) => { const c = await browser.newContext({ viewport: { width: 360, height: 740 } }); return { c, page: await c.newPage() }; };

test.describe("one event from the call to the log", () => {
  test.use({ timezoneId: NOON });
  test("plan, bid, approve, send, answer, check in and keep the log", async ({ page, browser }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await signUp(page, "Owner", "Harbor Guards"); await checkPage(page);
    await addGuards(page, 24); await checkPage(page);
    await newEvent(page, "Elm Street fair", 1200);
    await expect(page.getByText("5 trained crowd managers for this event")).toBeVisible();
    await checkPage(page);

    // Move the clock, open a post, go below the figure, and undo it.
    await page.getByRole("slider", { name: "Time of the event" }).press("Home");
    await post(page, "Main Street gate").click(); await checkPage(page);
    await dialog(page).getByLabel("Guards", { exact: true }).fill("0");
    await dialog(page).getByRole("button", { name: "Change the whole event" }).click();
    await expect(dialog(page).getByText("Your change")).toBeVisible();
    await dialog(page).getByLabel("Orders for this post").fill("Keep the fire lane free.");
    await dialog(page).getByRole("button", { name: "Save orders" }).click();
    await expect(dialog(page).getByText("Saved.")).toBeVisible();
    await dialog(page).getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.locator(".findings li").first()).toBeVisible();
    await page.getByRole("button", { name: /^Undo/ }).click(); await page.getByRole("button", { name: /^Undo/ }).click();
    await expect(page.locator(".findings li")).toHaveCount(0);

    // A post of their own, and a change in the drawing.
    await page.getByRole("button", { name: "Add a post" }).click(); await checkPage(page);
    await dialog(page).getByLabel("Name of the post").fill("First aid tent");
    await dialog(page).getByRole("button", { name: "Add this post" }).click();
    await expect(post(page, "First aid tent")).toBeVisible();
    await tab(page, "Drawing");
    await page.getByRole("button", { name: "Alley gate", exact: true }).click();
    await page.getByLabel("Name", { exact: true }).fill("Mill Lane gate"); await checkPage(page);
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByRole("button", { name: "Drawing is saved" })).toBeVisible();

    await tab(page, "Bid");
    await page.getByLabel("You bill, each guard hour").fill("36");
    await page.getByRole("button", { name: "Save rates" }).click();
    await expect(page.getByRole("link", { name: /Open the proposal/ })).toBeVisible(); await checkPage(page);
    const pdf = await page.request.get((await page.getByRole("link", { name: /Open the proposal/ }).getAttribute("href"))!);
    expect([pdf.status(), (await pdf.body()).subarray(0, 5).toString()]).toEqual([200, "%PDF-"]);

    // The roster can't go out before somebody approves the plan and the job is won.
    await tab(page, "People");
    await page.getByRole("button", { name: "Suggest people for open shifts" }).click();
    await expect(page.locator(".shift.open")).not.toHaveCount(await page.locator(".shift").count());
    await expect(page.getByText("First somebody approves the plan.")).toBeVisible(); await checkPage(page);
    await page.getByRole("link", { name: "Go to the plan" }).click();
    await page.getByRole("button", { name: "Approve plan 1" }).click();
    await expect(page.getByText(/^Plan 1, approved by Owner on \w+day, \w+ \d+, \d{4}\./)).toBeVisible();
    await page.getByRole("combobox", { name: "This job is" }).selectOption({ label: "Won" });
    await tab(page, "People");
    const why = page.getByLabel(/^Why you send it/);
    await expect(page.getByRole("button", { name: "Send roster 1" })).toBeVisible();
    if (await why.isVisible()) await why.fill("The rest comes from a partner company");
    await page.getByRole("button", { name: "Send roster 1" }).click();
    await expect(page.getByRole("heading", { name: "The guards have this roster" })).toBeVisible(); await checkPage(page);

    // One guard opens the page from the email, sees only their own shift, and says no.
    const name = await page.locator(".shift select").first().evaluate((s: HTMLSelectElement) => s.selectedOptions[0].text.split(",")[0]);
    await go(page, "Guards");
    await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
    const mail = await dialog(page).getByLabel("Email").inputValue(), link = linkIn(lastMail(mail)), other = await stranger(browser);
    await other.page.goto(link); await quietLink(other.page.request, link);
    await expect(other.page.getByRole("heading", { name })).toBeVisible(); await expect(other.page.getByText("Elm Street fair")).toBeVisible();
    await checkPage(other.page);
    await other.page.getByRole("button", { name: "I can't come" }).click();
    await expect(other.page.getByText("You said you can't come.")).toBeVisible();
    await dialog(page).getByRole("button", { name: "Close", exact: true }).click();
    await go(page, "Events"); await page.getByRole("link", { name: "Elm Street fair", exact: true }).click(); await tab(page, "People");
    await expect(page.getByText("Said no")).toHaveCount(1);

    // The day: check in, move, write down, strike out.
    await tab(page, "On the day");
    await expect(page.getByRole("heading", { name: /^0 here/ })).toBeVisible(); await checkPage(page);
    const crew = page.locator(".crew li").first(), who = await crew.locator("strong").innerText(), row = page.locator(".crew li", { hasText: who });
    await row.getByRole("button", { name: /^Here/ }).click();
    await expect(page.getByRole("heading", { name: /^1 here/ })).toBeVisible();
    await row.getByRole("button", { name: /^Move/ }).click(); await checkPage(page);
    await dialog(page).getByRole("combobox", { name: "To this post" }).selectOption({ label: "First aid tent" });
    await dialog(page).getByRole("button", { name: "Move and write it down" }).click();
    await expect(page.locator(".log li", { hasText: `${who} moved to First aid tent.` })).toBeVisible();
    await page.getByLabel("What happened").fill("Found a child, back with a parent.");
    await page.getByRole("button", { name: "Write it down" }).click();
    const note = page.locator(".log li", { hasText: "Found a child" });
    await note.getByRole("button", { name: /^Strike out/ }).click();
    await expect(note).toHaveClass("undone"); await checkPage(page);

    // Switching off the link closes the guard's page.
    await go(page, "Guards"); await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
    await dialog(page).getByRole("button", { name: "Switch off" }).click();
    await expect(dialog(page).getByRole("button", { name: "Make a link" })).toBeVisible();
    expect((await other.page.goto(link))!.status()).toBe(404); await other.c.close();
    await dialog(page).getByRole("button", { name: "Close", exact: true }).click();
    await go(page, "History"); await expect(page.getByText(/Approved Elm Street fair, plan 1/)).toBeVisible(); await checkPage(page);
    expect(errors).toEqual([]);
  });

  test("going below a rule takes a reason, and an unknown place gets no rule", async ({ page }) => {
    await signUp(page);
    await newEvent(page, "School sports day", 1500);
    await post(page, "Walking crowd managers").click();
    await dialog(page).getByLabel("Guards", { exact: true }).fill("0");
    await dialog(page).getByRole("button", { name: "Change the whole event" }).click();
    await expect(dialog(page).getByText("Your change")).toBeVisible();
    await dialog(page).getByRole("button", { name: "Close", exact: true }).click();
    await expect(page.locator(".findings .rule")).toHaveCount(1); await checkPage(page);
    await page.getByRole("button", { name: "Approve plan 1" }).click();
    await expect(page.getByText("Nobody has approved this plan yet.")).toBeVisible();
    await page.getByLabel(/^Why you approve it/).fill("The fire marshal agreed on the phone");
    await page.getByRole("button", { name: "Approve plan 1" }).click();
    await expect(page.getByText(/Reason: The fire marshal agreed/)).toBeVisible();
    await newEvent(page, "Town parade", 1500, null);
    await expect(page.getByText("No rule is counted.")).toBeVisible();
    await expect(page.locator(".mark-rule")).toHaveCount(0);
    await tab(page, "People"); await expect(page.getByRole("heading", { name: "Your list of guards is empty" })).toBeVisible(); await checkPage(page);
    await tab(page, "On the day"); await expect(page.getByRole("heading", { name: "The day starts with a roster" })).toBeVisible(); await checkPage(page);
  });
});

test.describe("a browser in another time zone", () => {
  test.use({ timezoneId: "Asia/Tokyo" });
  test("the changes to an event show the company's time", async ({ page }) => {
    await signUp(page, "Owner", "Zone Guards"); await newEvent(page, "Night market", 900);
    expect(await page.evaluate(async () => {
      const { company } = await (await fetch("/api/company")).json();
      return (await fetch("/api/company", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...company, tz: "America/Denver" }) })).status;
    })).toBe(200);
    await page.reload(); await page.getByLabel("This job is").selectOption("won"); await expect(page.getByRole("button", { name: /^Undo/ })).toBeEnabled();
    await page.getByRole("button", { name: "Changes", exact: true }).click();
    const { view } = await page.evaluate((id) => fetch(`/api/events/${id}`).then((r) => r.json()), page.url().split("/").pop()!);
    const there = new Date(view.steps[0].at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Denver" });
    await expect(dialog(page).locator(".log li").first().locator("small")).toHaveText(`Owner, ${there}`);
  });
});

test("invite a colleague, reset the password, export and delete", async ({ page, browser }) => {
  const email = await signUp(page), guest = newEmail("guest");
  await newEvent(page, "Town parade", 1500, null);
  await page.getByRole("button", { name: "Approve plan 1" }).click();
  await expect(page.getByRole("button", { name: "Approve plan 1" })).toHaveCount(0);
  await page.goto("/app/settings");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest))); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app");
  await theirs.getByRole("button", { name: "More for Town parade" }).click();
  await expect(dialog(theirs).getByText(/This event had an approved plan\. Only an owner can remove it\. Ask /)).toBeVisible();
  await expect(dialog(theirs).getByRole("button", { name: "Remove this event" })).toHaveCount(0); await checkPage(theirs);
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await other.close();
  await page.goto("/app"); await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/:\d+\/$/);
  await page.goto("/forgot"); await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
});

test("move the crowd on the home page, then open the sample", async ({ page }) => {
  await page.goto("/");
  const crowd = page.getByRole("slider", { name: /Crowd/ }), shifts = page.locator(".hero-says b").last(), before = await shifts.innerText();
  await crowd.press("End");
  await expect(crowd).toHaveAttribute("aria-valuetext", "4,500 people");
  expect(Number(await shifts.innerText())).toBeGreaterThan(Number(before));
  await checkPage(page);
  await page.getByRole("button", { name: "Open the sample company" }).first().click();
  await page.waitForURL("**/app");
  await expect(page.getByText("This is a made-up company.")).toBeVisible();
  for (const path of ["/app", "/app/guards", "/app/venues", "/app/company", "/app/history"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/app"); await page.getByRole("link", { name: "Westfield High graduation", exact: true }).click(); await page.waitForURL(/events\/[^/]+$/);
  for (const name of ["Drawing", "Bid", "People", "On the day"]) { await tab(page, name); await expect(page.locator(".tabs [aria-current]")).toHaveText(name); await checkPage(page); }
  await expect(page.getByRole("heading", { name: "This event is over" })).toBeVisible();
  expect(await page.locator(".log li").count()).toBeGreaterThan(5);
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com"); await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page", "/s/AAAAAAAAAAAAAAAAAAAAAA"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Visitor"); await page.getByLabel("Email").fill("visitor@example.com"); await page.getByLabel("Message").fill("A question");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/Your message/).first()).toBeVisible();
  await signUp(page);
  for (const path of ["/app/company", "/app/venues", "/app/guards", "/app/events/new", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});

test("every gate name on the map can be read on a phone, for each example site", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 }); await signUp(page);
  for (const shape of ["Street fair", "School sports field", "Hall"]) {
    await page.goto("/app/events/new"); await page.getByText(shape, { exact: true }).click();
    await page.getByLabel("Event", { exact: true }).fill(shape); await page.getByLabel("Date", { exact: true }).fill(TODAY); await page.getByRole("button", { name: "Make the plan" }).click(); await page.waitForURL(/\/app\/events\/(?!new)[^/]+$/);
    const found = await page.evaluate(async () => {
      await document.fonts.ready; const svg = document.querySelector(".map-box .ground")!, edge = svg.getBoundingClientRect();
      const names = [...svg.querySelectorAll(".g-door-name")].filter((t) => getComputedStyle(t).display !== "none").map((t) => ({ text: t.textContent!, box: t.getBoundingClientRect() })), faults: string[] = [];
      names.forEach((a, i) => { if (a.box.left < edge.left || a.box.right > edge.right || a.box.top < edge.top || a.box.bottom > edge.bottom) faults.push(`${a.text} is cut off`); for (const b of names.slice(0, i)) if (a.box.left < b.box.right && b.box.left < a.box.right && a.box.top < b.box.bottom && b.box.top < a.box.bottom) faults.push(`${a.text} lies on ${b.text}`); });
      return { names: names.length, faults };
    });
    expect(found, shape).toEqual({ names: shape === "Street fair" ? 5 : 3, faults: [] });
  }
});
