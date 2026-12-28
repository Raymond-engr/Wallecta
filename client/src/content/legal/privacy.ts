import { legalEntity as e } from "./entity";
import { p, table, ul, type LegalDoc } from "./types";

export const privacy: LegalDoc = {
  slug: "privacy",
  title: "Privacy Policy",
  summary: "What personal data Wallecta collects, why, who sees it, how long we keep it and the rights you have under Nigerian data protection law.",
  updated: "2026-12-24",
  sections: [
    {
      id: "who",
      title: "1. Who we are",
      blocks: [
        p(`${e.companyName} ("${e.brand}", "we") is the controller of your personal data. Registered office: ${e.registeredAddress}. Data protection contact: ${e.privacyEmail}. This policy follows the Nigeria Data Protection Act 2023 and the rules of the Nigeria Data Protection Commission (NDPC).`),
      ],
    },
    {
      id: "collect",
      title: "2. What we collect",
      blocks: [
        table(
          ["Kind", "Examples", "Where it comes from"],
          [
            ["Account", "Name, username, email, phone number, date of birth, password (stored only as a one-way hash), transaction PIN (also hashed)", "You"],
            ["Identity checks", "NIN or BVN, government ID details and image, selfie, results from our identity partner", "You and our identity partner"],
            ["Transactions", "Wallet balance and history, amounts, fees, recipients, bank account details you pay to, gift card codes, meter and smartcard numbers, eSIM orders, flight bookings and passenger details (including passport details for international travel), virtual card activity, crypto wallet addresses", "You, our payment and service partners"],
            ["Device and usage", "A device identifier, IP address, browser or app version, sign-in times, pages used, security events", "Your device"],
            ["Communications", "Messages to support, support ticket history, email and push notification delivery", "You and us"],
            ["Referrals", "The referral code you used or share, and rewards earned", "You"],
          ],
        ),
        p("We do not need, and you should not send us, your passwords, PIN, one-time codes or card PINs."),
      ],
    },
    {
      id: "why",
      title: "3. Why we use it, and our legal basis",
      blocks: [
        table(
          ["Purpose", "Basis"],
          [
            ["Create and run your account, wallet and orders", "Contract"],
            ["Verify identity, meet anti-money-laundering rules, respond to regulators and law enforcement, keep records", "Legal obligation"],
            ["Prevent fraud, secure accounts, detect abuse, fix problems, improve the Service", "Legitimate interests"],
            ["Send security codes and service messages (receipts, order updates, policy changes)", "Contract and legitimate interests"],
            ["Send offers and news", "Your consent, which you can withdraw at any time"],
            ["Biometric or document checks where the law treats the data as sensitive", "Your consent or a legal obligation"],
          ],
        ),
      ],
    },
    {
      id: "share",
      title: "4. Who we share it with",
      blocks: [
        p("We share only what each party needs, under contracts that require them to protect it:"),
        ul(
          "payment partners that process card, bank transfer and bank payout transactions;",
          "identity-verification partners;",
          "service providers that deliver what you buy: airtime, data and bill payments, gift cards, eSIMs, flights, virtual cards and crypto;",
          "email, notification, hosting and security providers that help us run the Service;",
          "regulators, courts, law enforcement and financial-intelligence agencies when the law requires or allows it, sometimes without telling you;",
          "professional advisers and, if the business is sold or reorganised, the new owner under the same protections.",
        ),
        p("We do not sell your personal data. [COUNSEL TO COMPLETE: current list of named providers once contracts are signed.]"),
      ],
    },
    {
      id: "transfers",
      title: "5. Sending data outside Nigeria",
      blocks: [
        p("Some partners and servers are outside Nigeria. When we transfer data abroad we do so only as the Nigeria Data Protection Act allows, for example to a country or provider with adequate protection or under contract terms that protect your data."),
      ],
    },
    {
      id: "security",
      title: "6. How we protect it",
      blocks: [
        ul(
          "Connections are encrypted. Passwords and PINs are stored as one-way hashes.",
          "Sensitive identifiers (such as ID numbers) and identity documents are encrypted before they are stored.",
          "Access is limited to staff who need it, and views of identity documents are recorded.",
          "We keep backups and monitor for misuse. No system is perfectly secure; if a breach affects you we will tell you and the NDPC as the law requires.",
        ),
      ],
    },
    {
      id: "retention",
      title: "7. How long we keep it",
      blocks: [
        p("We keep data only as long as we need it for the purposes above. Financial and identity-check records are kept for the period the law requires after you close your account (commonly five years or more) [COUNSEL TO CONFIRM PERIOD]. When we no longer need data we delete or anonymise it."),
        p("When you delete your account we remove or anonymise your profile details and sign you out everywhere. We must keep transaction and verification records that the law requires, and we keep them securely and use them only for that purpose."),
      ],
    },
    {
      id: "rights",
      title: "8. Your rights",
      blocks: [
        ul(
          "see the data we hold about you and get a copy;",
          "correct data that is wrong;",
          "ask us to delete data, where we have no legal reason to keep it;",
          "object to or restrict some uses, including marketing;",
          "withdraw consent you gave;",
          "move your data to another provider where the law allows;",
          "complain to the Nigeria Data Protection Commission.",
        ),
        p(`To use a right, write to ${e.privacyEmail}. We may need to check it is you. We answer within the time the law sets.`),
      ],
    },
    {
      id: "deletion",
      title: "9. Deleting your account",
      blocks: [
        p("Signed in, go to Settings and choose Delete account, enter your PIN and type DELETE. If you cannot sign in, ask for a deletion link on the account deletion page; we email a link that works for 30 minutes. Your wallet must be empty."),
      ],
    },
    {
      id: "cookies",
      title: "10. Cookies and similar storage",
      blocks: [
        ul(
          "Essential: we keep you signed in with a secure cookie and store a device identifier to protect your account.",
          "Preferences: we remember your light or dark theme.",
          "Analytics: [COUNSEL TO COMPLETE if analytics or advertising tools are added: what they are and how to opt out].",
        ),
      ],
    },
    {
      id: "children",
      title: "11. Children",
      blocks: [p("The Service is for people aged 18 and over. We do not knowingly collect data from children. If you think a child has given us data, contact us and we will delete it.")],
    },
    {
      id: "changes",
      title: "12. Changes and contact",
      blocks: [p(`We will post updates here and tell you about important ones. Questions: ${e.privacyEmail}.`)],
    },
  ],
};
