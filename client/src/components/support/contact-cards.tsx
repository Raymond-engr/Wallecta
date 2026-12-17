import Link from "next/link";
import { ArrowRight, Headset, Mail, MessageCircle, MessagesSquare, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContactCard } from "./contact-card";
import { supportEmail, supportPhone, supportWhatsAppLink } from "./data";
import { StartChatButton } from "./start-chat-button";

const arrow = <ArrowRight className="size-[18px]" aria-hidden />;

/**
 * Figma 75:1275, 75:1289, 75:1300, 75:1312, plus WhatsApp.
 * The column count follows the width of the content area, not the screen, so the cards never get squeezed.
 */
export function ContactCards() {
  return (
    <section aria-label="Ways to contact support" className="@container">
      <ul className="grid grid-cols-1 gap-4 @min-[560px]:grid-cols-2 @min-[560px]:gap-5 @min-[900px]:grid-cols-6 @min-[1080px]:grid-cols-5">
        <li className="@min-[900px]:col-span-2 @min-[1080px]:col-span-1">
          <ContactCard icon={MessagesSquare} title="Live Chat" description="Chat with our support team (available 24/7)">
            <StartChatButton />
          </ContactCard>
        </li>
        <li className="@min-[900px]:col-span-2 @min-[1080px]:col-span-1">
          <ContactCard
            icon={Mail}
            title="Email Us"
            description="Send us an email and we will get back to you soon."
            detail={<a href={`mailto:${supportEmail}`} className="hover:underline">{supportEmail}</a>}
          >
            <Button asChild variant="soft" size="compact" className="w-full gap-1">
              <a href={`mailto:${supportEmail}`}>Send Email {arrow}</a>
            </Button>
          </ContactCard>
        </li>
        <li className="@min-[900px]:col-span-2 @min-[1080px]:col-span-1">
          <ContactCard
            icon={MessageCircle}
            title="WhatsApp"
            description="Chat with us on WhatsApp for quick help."
            detail={
              <a href={supportWhatsAppLink} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {supportPhone}
              </a>
            }
          >
            <Button asChild variant="soft" size="compact" className="w-full gap-1">
              <a href={supportWhatsAppLink} target="_blank" rel="noopener noreferrer">
                Message Us {arrow}
              </a>
            </Button>
          </ContactCard>
        </li>
        <li className="@min-[900px]:col-span-2 @min-[1080px]:col-span-1 @min-[900px]:col-start-2 @min-[1080px]:col-start-auto">
          <ContactCard
            icon={PhoneCall}
            title="Call Us"
            description="Speak with our call support agent directly."
            detail={<a href={`tel:${supportPhone}`} className="hover:underline">{supportPhone}</a>}
          >
            <Button asChild variant="soft" size="compact" className="w-full gap-1">
              <a href={`tel:${supportPhone}`}>Call Now {arrow}</a>
            </Button>
          </ContactCard>
        </li>
        <li className="@min-[900px]:col-span-2 @min-[1080px]:col-span-1">
          <ContactCard icon={Headset} title="Help Center" description="Find answers to common questions">
            <Button asChild variant="soft" size="compact" className="w-full gap-1">
              <Link href="#faq">Browse FAQs {arrow}</Link>
            </Button>
          </ContactCard>
        </li>
      </ul>
    </section>
  );
}
