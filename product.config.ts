/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Gatemuster",
  /** Short, lower case. Used for cookies and file names. */
  slug: "gatemuster",
  port: 5232,
  trialDays: 14,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 100, events: 10, guards: 60 } } as Plan,
  plans: [
    { id: "crew", name: "Crew", monthly: 79, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CREW", limits: { members: 3, storageMb: 500, events: 6, guards: 40 } },
    { id: "company", name: "Company", monthly: 149, currency: "USD", stripePriceEnv: "STRIPE_PRICE_COMPANY", limits: { members: 15, storageMb: 2000, events: 40, guards: 150 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
