import type { Metadata } from "next";
import { VirtualCards } from "@/components/cards/virtual-cards";

export const metadata: Metadata = { title: "Virtual Cards" };

export default function CardsPage() {
  return <VirtualCards />;
}
