import type { Metadata } from "next";
import { FlightBooking } from "@/components/flights/flight-booking";

export const metadata: Metadata = { title: "Flights" };

export default function FlightsPage() {
  return <FlightBooking />;
}
