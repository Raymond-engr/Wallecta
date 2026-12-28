/**
 * Facts about the company, used in every legal text. Replace each [BRACKETED] value in this one
 * file when the company details exist. Search the content folder for "[" before launch: nothing
 * in square brackets may remain on a live page.
 */
export const legalEntity = {
  brand: "Wallecta",
  companyName: "[COMPANY LEGAL NAME]",
  cacNumber: "[CAC REGISTRATION NUMBER]",
  registeredAddress: "[REGISTERED ADDRESS, NIGERIA]",
  website: "wallecta.com",
  companionSite: "app.wallecta.com",
  supportEmail: "[SUPPORT EMAIL]",
  privacyEmail: "[DATA PROTECTION OFFICER EMAIL]",
  complianceEmail: "[COMPLIANCE OFFICER EMAIL]",
  courtsLocation: "[CITY / STATE, NIGERIA]",
  /** How customer money is held and protected. Fill in after the licensing route is chosen (backend decision L-01). */
  customerFundsStatement:
    "[COUNSEL TO COMPLETE: how customer funds are held, with whom, and the regulatory status of that arrangement]",
} as const;

/** The pages show a visible "draft" notice until this is switched on after a lawyer has approved the text. */
export const legalReviewed = process.env.NEXT_PUBLIC_LEGAL_REVIEWED === "true";
