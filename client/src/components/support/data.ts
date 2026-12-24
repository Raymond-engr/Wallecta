/** Contact details from the design (Figma 75:1296, 75:1307). Confirm the real ones before launch. */
export const supportEmail = "support@wallecta.com";
export const supportPhone = "+2347084028447";

/** Same support line, opened in WhatsApp. Confirm the number is WhatsApp-enabled before launch. */
export const supportWhatsAppLink = `https://wa.me/${supportPhone.replace(/\D/g, "")}`;

export type Faq = { question: string; answer: string };

// Answers are drawn from the product rules in FRONTEND_FIGMA_RECONCILIATION.md.
// Product should still sign off on the final copy before launch.
export const faqs: Faq[] = [
  {
    question: "How do I fund my wallet?",
    answer:
      "Open Wallet and tap Fund. You can transfer into your dedicated virtual account or pay with Paystack Checkout. The review screen shows the exact fee before you confirm, and your balance updates after payment.",
  },
  {
    question: "How do I refer a friend?",
    answer:
      "Open Refer & Earn and share your referral link. When your friend signs up and completes an eligible bill, eSIM, gift card or flight, you earn 0.5% of the platform margin as a spend-only bonus. Your friend also gets a ₦200 welcome bonus when they join.",
  },
  {
    question: "What are the fees for transactions?",
    answer:
      "Fees depend on the service and are always shown before you confirm. Wallet funding is 1.5% through Paystack Checkout, capped at ₦2,000, or a flat ₦50 for dedicated virtual account transfers. Withdrawals cost ₦50 and P2P transfers are free.",
  },
  {
    question: "How do I get my gift card?",
    answer:
      "Gift cards are delivered as digital e-codes. After payment, open the receipt to reveal the code and PIN. Physical gift cards are not available in this phase.",
  },
  {
    question: "Is my account secure?",
    answer:
      "Yes. Sessions use short-lived access tokens and a secure refresh cookie. Withdrawals, P2P transfers and other sensitive actions require your 4-digit transaction PIN. Never share your PIN or password with anyone.",
  },
  {
    question: "Are rates displayed on the site?",
    answer:
      "Yes. Gift card and crypto rates appear before you confirm a trade, and crypto sell quotes are locked for 20 minutes. The final NGN amount is shown on the review screen.",
  },
];
