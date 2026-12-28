import { legalEntity as e } from "./entity";
import { p, table, ul, type LegalDoc } from "./types";

export const refundPolicy: LegalDoc = {
  slug: "refund-policy",
  title: "Refund Policy",
  summary: "When Wallecta returns your money, when it cannot, and how to ask.",
  updated: "2026-12-24",
  sections: [
    {
      id: "principle",
      title: "1. The basic rule",
      blocks: [
        p("If you paid and the thing you bought was not delivered, we return the money. If it was delivered, it is final. Most orders are completed within seconds. A few wait for a partner to confirm; the section on Processing orders explains what happens then."),
      ],
    },
    {
      id: "processing",
      title: "2. Orders that show Processing",
      blocks: [
        ul(
          "While an order is Processing your money stays reserved. It is not charged twice and it is not returned yet, because the partner may still deliver.",
          "We keep checking the partner. When the partner confirms the order failed, the reserved money goes back to the balance it came from, usually within minutes.",
          "If the partner confirms it was delivered, the order completes and the receipt appears in your history.",
          "If a Processing order is unusually slow, our team reviews it. You do not need to buy again.",
        ),
      ],
    },
    {
      id: "failed",
      title: "3. Failed orders",
      blocks: [
        p("A failed order is returned automatically to your wallet balance, in the same balances it was taken from (for example, bonus money returns to the Bonus balance). Fees charged only for that order are returned with it."),
      ],
    },
    {
      id: "products",
      title: "4. By product",
      blocks: [
        table(
          ["Product", "Policy"],
          [
            ["Airtime, data, betting top-ups", "Final once delivered. We cannot recover a top-up sent to a wrong number or betting ID that you entered. Check the details before you confirm."],
            ["Electricity and TV subscriptions", "Final once the token or subscription is delivered. If a token did not arrive, contact support with your reference and we will retrieve it from the provider."],
            ["Exam pins", "Final once delivered. A pin that the provider says is invalid is investigated and replaced or refunded."],
            ["Gift cards you buy", "Final once the code is delivered. A code that the provider confirms is invalid is replaced or refunded."],
            ["Gift cards you sell", "Final once the payout is credited. A code that proves invalid or already used after payment may be reversed, and the account may be closed."],
            ["eSIMs", "Not refundable once the eSIM has been issued, including when your phone is not compatible. If issue failed, you are refunded."],
            ["Flights", "Airline fare rules apply. Ask for a change or cancellation through a support ticket. Any refund the airline allows is returned to your wallet after the airline pays it. Our service fee is not refundable once the ticket is issued."],
            ["Virtual cards", "Card issuance and funding fees are not refundable. The unspent balance can be returned to your wallet when the card is closed, less any fees shown at the time. [COUNSEL TO CONFIRM]"],
            ["Crypto (main website only)", "Blockchain transfers cannot be reversed. If we have not sent the crypto, you are refunded. After it is sent, it is final, including to a wrong address you gave."],
            ["Wallet funding fees", "Payment-partner fees on funding are not refundable, except when the payment itself failed."],
            ["Withdrawals and transfers", "A withdrawal the bank rejects, or that is reversed, returns to your wallet. A transfer to another Wallecta user is final once completed."],
          ],
        ),
      ],
    },
    {
      id: "ask",
      title: "5. How to ask",
      blocks: [
        ul(
          `Open a support ticket from the Support page, or write to ${e.supportEmail}.`,
          "Include the transaction reference from your history. Do it within [NUMBER] days of the order.",
          "We will reply within [SERVICE TIME]. We may ask for proof, such as a screenshot or the receipt from the partner.",
        ),
      ],
    },
    {
      id: "card-disputes",
      title: "6. Card payments and chargebacks",
      blocks: [p("If something is wrong with a card payment you made to fund your wallet, please contact us first. A chargeback filed for a payment we delivered may lead to your account being restricted while the dispute is decided.")],
    },
    {
      id: "law",
      title: "7. Your legal rights",
      blocks: [p("This policy does not remove any right you have under Nigerian consumer law.")],
    },
  ],
};
