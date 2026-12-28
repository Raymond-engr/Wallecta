import { legalEntity as e } from "./entity";
import { p, table, ul, type LegalDoc } from "./types";

export const amlKyc: LegalDoc = {
  slug: "aml-kyc",
  title: "AML and KYC Policy",
  summary: "How Wallecta verifies who you are, watches for financial crime and what that means for your limits.",
  updated: "2026-12-24",
  sections: [
    {
      id: "purpose",
      title: "1. Purpose",
      blocks: [
        p(`${e.brand} is committed to preventing money laundering, terrorist financing, fraud and sanctions evasion. This policy explains the checks we run and why. It applies to every customer and to every product. We follow the applicable Nigerian laws on money laundering and terrorist financing, including the Money Laundering (Prevention and Prohibition) Act 2022 and the Terrorism (Prevention and Prohibition) Act 2022. [COUNSEL TO CONFIRM: applicable laws, regulators and thresholds once the licensing route is chosen.]`),
      ],
    },
    {
      id: "tiers",
      title: "2. Verification levels",
      blocks: [
        p("What you can do depends on how far you have been verified. Your exact limits are always shown in your account."),
        table(
          ["Level", "What we check", "What it unlocks"],
          [
            ["Tier 0", "Verified email address and phone number", "Fund a small amount and buy airtime and data, within a low daily limit."],
            ["Tier 1", "National Identification Number (NIN) or Bank Verification Number (BVN), matched to your name and date of birth", "All bill payments, eSIMs, gift cards, flights, transfers to other users, withdrawals, and a dedicated funding account where offered, within higher daily limits."],
            ["Tier 2", "Government ID and a live selfie", "Virtual cards, cryptocurrency (main website only) and the highest limits."],
          ],
        ),
        p("Limits and the products open at each level may change. We may ask you to move up a level, or to give more information, before a large or unusual transaction."),
      ],
    },
    {
      id: "how",
      title: "3. How verification works",
      blocks: [
        ul(
          "We check your details with an identity-verification partner and the official databases it uses.",
          "One person may hold one account. An ID that is already linked to a verified account cannot be used to verify another.",
          "Your ID numbers and documents are stored encrypted, used only for verification and compliance, and kept as described in the Privacy Policy.",
          "If a check fails or cannot be completed, a member of our compliance team may review it. We tell you if we need more.",
        ),
      ],
    },
    {
      id: "funds",
      title: "4. Where your money comes from and goes",
      blocks: [
        ul(
          "Fund your wallet only from cards and bank accounts that are in your own name.",
          "Money added by card has restrictions on what it can be used for (see the Terms of Service). This protects you and us from stolen-card fraud.",
          "We may ask where your money came from, especially for large amounts, repeated high-value activity, or activity that does not fit what we know about you.",
          "Withdrawals go only to Nigerian bank accounts. We may hold, review or refuse a payout.",
        ),
      ],
    },
    {
      id: "monitoring",
      title: "5. Monitoring",
      blocks: [
        p("We watch transactions for patterns that suggest fraud or financial crime, for example many small transfers that add up, quick in-and-out movement of money, use of several accounts, or repeated failed verification. We screen customers against sanctions and politically-exposed-person lists where required [COUNSEL TO CONFIRM scope]. We may delay, block or reverse a transaction while we investigate."),
      ],
    },
    {
      id: "reporting",
      title: "6. Reporting",
      blocks: [
        p("If we suspect money laundering, terrorist financing or another crime, the law may require us to report it to the Nigerian Financial Intelligence Unit or another authority. We may not be allowed to tell you that we made a report or why we restricted your account. We cooperate with lawful requests from courts, regulators and law enforcement."),
      ],
    },
    {
      id: "records",
      title: "7. Records",
      blocks: [p("We keep identity records and transaction records for the period the law requires after an account is closed or a transaction is completed [COUNSEL TO CONFIRM PERIOD]. Deleting your account does not delete records we must keep.")],
    },
    {
      id: "prohibited",
      title: "8. What we do not allow",
      blocks: [
        ul(
          "Using another person's identity, card, bank account or gift card.",
          "Selling stolen or illegitimate gift cards, or moving money you know came from crime.",
          "Structuring transactions to avoid limits or checks.",
          "Using the Service for anything connected to sanctioned persons or places, or to terrorism.",
        ),
        p("We close accounts that break these rules and may report them."),
      ],
    },
    {
      id: "governance",
      title: "9. Who is responsible",
      blocks: [p(`Our board approves this policy. A named compliance officer ([COMPLIANCE OFFICER NAME]) is responsible for it, reachable at ${e.complianceEmail}. Staff in roles that touch customer money or data receive financial-crime training.`)],
    },
    {
      id: "contact",
      title: "10. Questions",
      blocks: [p(`If we restrict your account, or you cannot complete a verification step, contact ${e.supportEmail}. Compliance matters: ${e.complianceEmail}.`)],
    },
  ],
};
