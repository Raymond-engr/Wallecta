/** Contact details from the design (Figma 75:1296, 75:1307). Confirm the real ones before launch. */
export const supportEmail = "support@wallecta.com";
export const supportPhone = "+2347084028447";

export type Faq = { question: string; answer: string };

// The design shows the questions only. Replace the answers with real copy.
const pendingAnswer = "Our team is still writing this answer. In the meantime, contact support using the options above.";

// Fixed from the design: "is my account secure?" and "Are rates display on the site?".
export const faqs: Faq[] = [
  { question: "How do I fund my wallet?", answer: pendingAnswer },
  { question: "How do I refer a friend?", answer: pendingAnswer },
  { question: "What are the fees for transactions?", answer: pendingAnswer },
  { question: "How do I get my gift card?", answer: pendingAnswer },
  { question: "Is my account secure?", answer: pendingAnswer },
  { question: "Are rates displayed on the site?", answer: pendingAnswer },
];
