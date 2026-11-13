// Public-site identity. The legal entity and support contact must be real before
// launch, so they come from the environment instead of hard-coded placeholders.
export const BRAND = "Zcron";

export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "";
export const LEGAL_ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY ?? BRAND;

export const LEGAL_UPDATED = "2026-11-13";

/** Mirrors TIER_PRICE_USD / TIER_MEMBER_CAP in backend/app/core/constants.py. */
export const TIERS = [
  {
    id: "starter",
    name: "Starter",
    price: 29,
    memberCap: 25,
    blurb: "For a new or small gym getting its operations off paper.",
  },
  {
    id: "pro",
    name: "Pro",
    price: 79,
    memberCap: 100,
    blurb: "For an established gym with a full team and a busy front desk.",
  },
] as const;
