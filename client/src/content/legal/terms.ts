import { legalEntity as e } from "./entity";
import { p, table, ul, type LegalDoc } from "./types";

export const terms: LegalDoc = {
  slug: "terms",
  title: "Terms of Service",
  summary: `The rules for using ${e.brand}: your account, your wallet, what we sell, what we charge and what happens when something goes wrong.`,
  updated: "2026-12-24",
  sections: [
    {
      id: "about",
      title: "1. About these terms",
      blocks: [
        p(`${e.brand} is operated by ${e.companyName}, registered in Nigeria (CAC number ${e.cacNumber}), with its registered office at ${e.registeredAddress} ("${e.brand}", "we", "us"). These terms are an agreement between you and us. They apply to ${e.website}, ${e.companionSite} and any ${e.brand} mobile app (together, the "Service").`),
        p("By creating an account or using the Service you accept these terms, our Privacy Policy, our AML and KYC Policy and our Refund Policy. If you do not accept them, do not use the Service."),
      ],
    },
    {
      id: "eligibility",
      title: "2. Who can use the Service",
      blocks: [
        ul(
          "You must be at least 18 years old and able to enter a binding contract.",
          "You must give true, complete and current information, and keep it up to date.",
          "You may hold one account. Accounts are personal and cannot be sold, shared or transferred.",
          "The Service is built for people in Nigeria. We may restrict or refuse access from other places.",
        ),
      ],
    },
    {
      id: "account",
      title: "3. Your account and security",
      blocks: [
        p("You verify your email address with a one-time code. You then set a 4-digit transaction PIN that is needed to move money or buy services. You must keep your password, PIN and one-time codes private."),
        ul(
          `${e.brand} staff will never ask you for your password, PIN or a one-time code. Anyone who does is a fraudster.`,
          "After five wrong PIN attempts the PIN is locked for 30 minutes.",
          "Signing in from a new device needs a code we send to your email.",
          "Tell us at once if you think someone else has access to your account. You are responsible for activity done with your credentials until you tell us.",
        ),
      ],
    },
    {
      id: "services",
      title: "4. What the Service offers",
      blocks: [
        p("Depending on what is switched on for your account and your verification level, the Service lets you:"),
        ul(
          "hold and spend a Naira wallet balance;",
          "buy airtime and data, pay electricity, TV subscriptions and betting top-ups, and buy exam pins;",
          "buy gift cards, and sell eligible gift card e-codes;",
          "buy travel eSIMs and book flights;",
          "create and fund virtual cards;",
          "buy and sell cryptocurrency on the main website only, where that feature is available.",
        ),
        p("Some features are added in stages and may not be available to everyone. We may add, change or remove features, and we may limit them by verification level."),
      ],
    },
    {
      id: "partners",
      title: "5. We use partners to deliver services",
      blocks: [
        p("Most services are delivered by third-party providers (for example payment, bills, eSIM, flight, card, identity-check and crypto providers). We act as an intermediary. A provider's own terms, such as an airline's fare rules, may apply to what you buy. Delivery depends on the provider, and we are not responsible for a provider's failure except as stated in these terms and the Refund Policy."),
      ],
    },
    {
      id: "wallet",
      title: "6. Your wallet",
      blocks: [
        p(`Your wallet shows a Naira balance that you can spend on the Service. It is not a bank account and does not earn interest. ${e.customerFundsStatement}`),
        table(
          ["Balance", "What it is", "What you can do with it"],
          [
            ["Wallet balance", "Money you added by bank transfer, a dedicated account, USSD, a gift card or crypto sale, or a refund of those.", "Spend on any service, send to other users, withdraw to a Nigerian bank account."],
            ["Card-funded money", "Money you added with a debit or credit card.", "Spend on bill payments, eSIMs and flights. It cannot be withdrawn, sent to other users, or used to buy gift cards or crypto or to fund virtual cards."],
            ["Bonus (utilities only)", "Referral rewards and promotions.", "Spend on airtime, data, electricity and TV subscriptions only. It cannot be withdrawn or transferred."],
          ],
        ),
        ul(
          "Funding fees from our payment partner are passed on to you and shown before you pay.",
          "Withdrawals go only to Nigerian bank accounts you are allowed to pay, and carry a flat fee shown before you confirm.",
          "Transfers between users are free, instant and cannot be reversed by us once completed.",
          "Daily and per-transaction limits depend on your verification level and are shown in your account. We may change limits.",
          "A withdrawal above the amount shown in the app may be held for manual review before it is paid.",
        ),
      ],
    },
    {
      id: "prices",
      title: "7. Prices, fees and exchange rates",
      blocks: [
        p("We show the full price, including our fee, before you confirm. Quotes for exchange-rate products (gift cards, crypto, USD cards, international airtime and flights) are valid only for the time shown and then expire. If a price changes before we complete your order, we will show you the new price and will not charge you until you agree."),
      ],
    },
    {
      id: "orders",
      title: "8. Orders and processing",
      blocks: [
        p("When you confirm a purchase, we reserve the amount in your wallet and send the order to the provider. If the provider has not yet confirmed the result, the order shows as Processing. While an order is Processing, your money stays reserved: we do not refund it and we do not charge it twice, because the provider may still deliver. We check the provider until the result is known. If a provider confirms the order failed, the reserved money is released back to the balance it came from."),
        p("If an order stays Processing for an unusually long time, our team reviews it. You can contact support at any time."),
      ],
    },
    {
      id: "giftcards",
      title: "9. Gift cards",
      blocks: [
        ul(
          "You may only sell e-codes that you own and are allowed to sell. Physical gift cards are not accepted at this time.",
          "A code can be sold once. We reject a code that has already been submitted, and we may refuse any card without giving a reason.",
          "The rate you are shown for a sale is the rate you receive if the code is valid and the amount is as stated. Selling a used, invalid or stolen code may lead to account closure and a report to the authorities.",
          "Gift cards you buy are delivered as a code. Keep it private. Once a code is delivered we cannot cancel it.",
        ),
      ],
    },
    {
      id: "crypto",
      title: "10. Cryptocurrency (main website only)",
      blocks: [
        p(`Crypto buy and sell is offered only on ${e.website}, only to verified customers, and only while the feature is available. It is not available on ${e.companionSite} or in the mobile app.`),
        ul(
          `${e.brand} is non-custodial: we do not hold your crypto. A purchase is sent to the wallet address you give us, and a sale is paid to you in Naira.`,
          "Blockchain transfers cannot be reversed. If you give a wrong address or network, the crypto may be lost and we cannot recover it.",
          "A sale quote is locked for a short time. If you send a different amount, or after the quote expires, the amount you receive may change or the trade may need manual review.",
          "Crypto prices move quickly and you can lose money. Nothing on the Service is investment advice.",
        ),
      ],
    },
    {
      id: "cards",
      title: "11. Virtual cards",
      blocks: [
        ul(
          "Virtual cards need the highest verification level. An issuance fee and an exchange-rate margin apply and are shown before you confirm.",
          "Card number, expiry and CVV are shown to you only when you ask for them and enter your PIN. Do not share them.",
          "We may freeze a card after repeated declined payments, or when we suspect misuse. Merchants and card networks may decline a payment for reasons outside our control.",
        ),
      ],
    },
    {
      id: "travel",
      title: "12. Flights and eSIMs",
      blocks: [
        ul(
          "Flight passenger names must match the passport or ID exactly. You are responsible for visas, travel documents and check-in times.",
          "Airline fare rules decide whether a ticket can be changed or cancelled. Change and cancellation requests are handled through a support ticket; refunds are not automatic.",
          "An eSIM works only on an eSIM-compatible, carrier-unlocked phone. Check this before paying. An eSIM cannot be refunded after it has been issued.",
        ),
      ],
    },
    {
      id: "referrals",
      title: "13. Referrals and bonuses",
      blocks: [
        p("Referral rewards are credited to your Bonus balance. They can be spent only on the services listed in section 6. We may change, pause or end any referral or bonus programme, and we may cancel or reverse rewards that came from abuse, fake accounts, self-referral, or purchases that were later refunded."),
      ],
    },
    {
      id: "prohibited",
      title: "14. What you must not do",
      blocks: [
        ul(
          "Use the Service for fraud, money laundering, terrorist financing or any unlawful purpose.",
          "Fund your wallet with a card, bank account or gift card that is not yours, or that was obtained unlawfully.",
          "Use more than one account, borrow someone else's identity, or give false verification documents.",
          "Try to avoid limits, fees or checks, or exploit mistakes in prices or balances. If you are credited by mistake, you must tell us and we may reverse it.",
          "Attack, probe, overload or reverse-engineer the Service, or use it to send spam.",
        ),
        p("We may refuse, delay, reverse or report any transaction, and suspend or close an account, if we suspect a breach of these terms or of the law."),
      ],
    },
    {
      id: "verification",
      title: "15. Identity checks",
      blocks: [
        p("We must verify your identity before we give you more access. What we check, how long we keep it and your limits are in the AML and KYC Policy and the Privacy Policy. We may ask for more information at any time and may restrict your account until we receive it."),
      ],
    },
    {
      id: "availability",
      title: "16. Availability and changes to the Service",
      blocks: [
        p("We work to keep the Service running, but we do not promise it will always be available or error free. Maintenance, provider outages and events outside our control can interrupt it."),
      ],
    },
    {
      id: "liability",
      title: "17. Our responsibility",
      blocks: [
        p("Nothing in these terms limits liability that cannot be limited by Nigerian law. Subject to that, we are not liable for losses that were not reasonably foreseeable, for loss of profit, or for losses caused by a provider, a network, your device, or by you sharing your credentials. Where we are liable to you, our liability for one transaction is limited to the amount of that transaction and the fees you paid on it."),
        p("You agree to repay us for losses we suffer because you broke these terms or the law."),
      ],
    },
    {
      id: "closing",
      title: "18. Closing your account",
      blocks: [
        p("You can delete your account in the app (Settings), or by requesting an emailed link if you cannot sign in. Your wallet must be empty first. We keep the records the law requires, as explained in the Privacy Policy. We may suspend or close an account for the reasons in section 14, with notice where the law and safety allow."),
      ],
    },
    {
      id: "changes",
      title: "19. Changes to these terms",
      blocks: [
        p("We may update these terms. If a change is important, we will tell you in the app or by email before it takes effect. If you keep using the Service after that date, you accept the new terms. The date at the top shows the latest version."),
      ],
    },
    {
      id: "law",
      title: "20. Governing law and disputes",
      blocks: [
        p(`These terms are governed by the laws of the Federal Republic of Nigeria. Please contact us first at ${e.supportEmail} so we can try to settle a complaint. If we cannot, the courts of ${e.courtsLocation} have jurisdiction, unless the law gives you another right. [COUNSEL TO CONFIRM: courts or arbitration.]`),
      ],
    },
    {
      id: "contact",
      title: "21. Contact us",
      blocks: [p(`${e.companyName}, ${e.registeredAddress}. Support: ${e.supportEmail}.`)],
    },
  ],
};
